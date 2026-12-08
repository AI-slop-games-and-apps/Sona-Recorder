#include "WhisperTranscriber.h"

#include <QDir>
#include <QFile>
#include <QMutexLocker>
#include <QNetworkReply>
#include <QNetworkRequest>
#include <QRegularExpression>
#include <QSettings>
#include <QStandardPaths>
#include <QStringList>
#include <QTextStream>
#include <QThread>
#include <QUrl>
#include <QtEndian>
#include <algorithm>
#include <cmath>
#include <vector>

#ifdef SONA_HAS_WHISPER
#include "whisper.h"
#endif

namespace {

bool decodeWavTo16kMonoFloat(const QString &wavPath, std::vector<float> &outPcm)
{
    QFile f(wavPath);
    if (!f.open(QIODevice::ReadOnly))
        return false;
    const QByteArray data = f.readAll();
    if (data.size() < 44 || data.mid(0, 4) != "RIFF" || data.mid(8, 4) != "WAVE")
        return false;

    const quint16 channels = qMax<quint16>(1, qFromLittleEndian<quint16>(reinterpret_cast<const uchar *>(data.constData() + 22)));
    const quint32 sampleRate = qFromLittleEndian<quint32>(reinterpret_cast<const uchar *>(data.constData() + 24));
    const quint16 bitsPerSample = qFromLittleEndian<quint16>(reinterpret_cast<const uchar *>(data.constData() + 34));
    if (bitsPerSample != 16 || sampleRate < 8000)
        return false;

    int pos = 12;
    int dataOffset = -1;
    int dataSize = 0;
    while (pos + 8 <= data.size()) {
        const QByteArray id = data.mid(pos, 4);
        const quint32 sz = qFromLittleEndian<quint32>(reinterpret_cast<const uchar *>(data.constData() + pos + 4));
        if (id == "data") {
            dataOffset = pos + 8;
            dataSize = qMin<int>(static_cast<int>(sz), data.size() - dataOffset);
            break;
        }
        pos += 8 + static_cast<int>(sz);
    }
    if (dataOffset < 0 || dataSize < 2)
        return false;

    const int frameBytes = channels * 2;
    const int numFrames = dataSize / frameBytes;
    std::vector<float> mono(static_cast<size_t>(numFrames));
    for (int i = 0; i < numFrames; ++i) {
        float sum = 0.0f;
        for (int c = 0; c < channels; ++c) {
            const int idx = dataOffset + i * frameBytes + c * 2;
            const qint16 s = qFromLittleEndian<qint16>(reinterpret_cast<const uchar *>(data.constData() + idx));
            sum += static_cast<float>(s) / 32768.0f;
        }
        mono[static_cast<size_t>(i)] = sum / static_cast<float>(channels);
    }

    if (sampleRate == 16000) {
        outPcm = std::move(mono);
        return true;
    }

    const double ratio = static_cast<double>(sampleRate) / 16000.0;
    const int outCount = qMax(1, static_cast<int>(static_cast<double>(numFrames) / ratio));
    outPcm.resize(static_cast<size_t>(outCount));
    for (int i = 0; i < outCount; ++i) {
        const double srcIdx = static_cast<double>(i) * ratio;
        const int i0 = qBound(0, static_cast<int>(srcIdx), numFrames - 1);
        const int i1 = qBound(0, i0 + 1, numFrames - 1);
        const float frac = static_cast<float>(srcIdx - i0);
        outPcm[static_cast<size_t>(i)] = mono[static_cast<size_t>(i0)] * (1.0f - frac) + mono[static_cast<size_t>(i1)] * frac;
    }
    return true;
}

QString normalizeWordForOverlap(const QString &word)
{
    QString out = word.toLower();
    static const QRegularExpression edgePunct(QStringLiteral("^[^a-z0-9]+|[^a-z0-9]+$"));
    out.remove(edgePunct);
    return out;
}

} // namespace

WhisperTranscriber::WhisperTranscriber(QObject *parent)
    : QObject(parent)
{
    QDir().mkpath(modelsDirectory());
    QSettings settings;
    m_activeModelId = settings.value(QStringLiteral("whisper/activeModel"), m_activeModelId).toString();
    m_liveEnabled = hasInstalledModel() && settings.value(QStringLiteral("whisper/liveEnabled"), false).toBool();

    m_liveTimer.setInterval(2500);
    connect(&m_liveTimer, &QTimer::timeout, this, &WhisperTranscriber::triggerLiveWindowPass);
}

WhisperTranscriber::~WhisperTranscriber()
{
    stopLiveSession();
    releaseLiveContext();
}

QString WhisperTranscriber::modelsDirectory() const
{
    const QString base = QStandardPaths::writableLocation(QStandardPaths::AppDataLocation);
    return base + QStringLiteral("/whisper-models");
}

QString WhisperTranscriber::sidecarPath(const QString &audioFilePath)
{
    return audioFilePath + QStringLiteral(".sona-transcript.txt");
}

QString WhisperTranscriber::modelPath(const QString &modelId) const
{
    return modelsDirectory() + QStringLiteral("/ggml-") + modelId + QStringLiteral(".bin");
}

bool WhisperTranscriber::isModelInstalled(const QString &modelId) const
{
    return QFile::exists(modelPath(modelId));
}

bool WhisperTranscriber::hasInstalledModel() const
{
    return isModelInstalled(QStringLiteral("tiny"))
        || isModelInstalled(QStringLiteral("base"))
        || isModelInstalled(QStringLiteral("small"));
}

void WhisperTranscriber::setActiveModelId(const QString &modelId)
{
    if (m_activeModelId == modelId) return;
    m_activeModelId = modelId;
    QSettings().setValue(QStringLiteral("whisper/activeModel"), m_activeModelId);
    emit activeModelIdChanged();
}

void WhisperTranscriber::setLiveEnabled(bool enabled)
{
    const bool next = enabled && hasInstalledModel();
    if (m_liveEnabled == next) return;
    m_liveEnabled = next;
    QSettings().setValue(QStringLiteral("whisper/liveEnabled"), m_liveEnabled);
    emit liveEnabledChanged();
}

QString WhisperTranscriber::cleanLiveText(const QString &rawText)
{
    QString text = rawText;
    static const QRegularExpression bracketNoise(
        QStringLiteral("\\[(?:BLANK_AUDIO|NO_SPEECH|MUSIC|SILENCE|APPLAUSE|INAUDIBLE)\\]"),
        QRegularExpression::CaseInsensitiveOption
    );
    static const QRegularExpression parenNoise(
        QStringLiteral("\\((?:silence|music|blank audio|inaudible|background noise)\\)"),
        QRegularExpression::CaseInsensitiveOption
    );
    static const QRegularExpression multiSpace(QStringLiteral("\\s+"));
    text.remove(bracketNoise);
    text.remove(parenNoise);
    text.replace(multiSpace, QStringLiteral(" "));
    return text.trimmed();
}

QString WhisperTranscriber::mergeLiveWindowText(const QString &previousText, const QString &windowText)
{
    const QString prev = previousText.trimmed();
    const QString next = cleanLiveText(windowText);
    if (next.isEmpty()) return prev;
    if (prev.isEmpty()) return next;

    if (prev.endsWith(next, Qt::CaseInsensitive))
        return prev;
    if (next.startsWith(prev, Qt::CaseInsensitive))
        return next;

    const QStringList prevWords = prev.split(QLatin1Char(' '), Qt::SkipEmptyParts);
    const QStringList nextWords = next.split(QLatin1Char(' '), Qt::SkipEmptyParts);
    const int maxOverlap = qMin(16, qMin(prevWords.size(), nextWords.size()));

    for (int overlap = maxOverlap; overlap >= 1; --overlap) {
        bool matches = true;
        for (int i = 0; i < overlap; ++i) {
            const QString a = normalizeWordForOverlap(prevWords.at(prevWords.size() - overlap + i));
            const QString b = normalizeWordForOverlap(nextWords.at(i));
            if (a.isEmpty() || b.isEmpty() || a != b) {
                matches = false;
                break;
            }
        }
        if (matches) {
            const QStringList tail = nextWords.mid(overlap);
            if (tail.isEmpty())
                return prev;
            return (prev + QLatin1Char(' ') + tail.join(QLatin1Char(' '))).trimmed();
        }
    }

    return (prev + QLatin1Char(' ') + next).trimmed();
}

void WhisperTranscriber::startLiveSession(const QString &modelId)
{
    const QString chosenModel = !modelId.isEmpty() && isModelInstalled(modelId)
                                    ? modelId
                                    : (isModelInstalled(m_activeModelId)
                                           ? m_activeModelId
                                           : (isModelInstalled(QStringLiteral("tiny"))
                                                  ? QStringLiteral("tiny")
                                                  : (isModelInstalled(QStringLiteral("base"))
                                                         ? QStringLiteral("base")
                                                         : QStringLiteral("small"))));
    m_liveSessionId.fetch_add(1);
    {
        QMutexLocker lock(&m_liveBufferMutex);
        m_livePcm16k.clear();
        m_liveTotalSamplesFed = 0;
        m_liveLastProcessedSamples = 0;
    }

    m_liveModelId = chosenModel;
    m_liveActive = true;
    m_livePaused = false;
    m_liveUpdating = false;
    m_liveTranscript.clear();
    m_liveStatus = QStringLiteral("Listening locally…");
    emit liveTranscriptChanged();
    emit liveStateChanged();

    m_liveTimer.start();
}

void WhisperTranscriber::stopLiveSession()
{
    m_liveTimer.stop();
    m_liveSessionId.fetch_add(1);
    {
        QMutexLocker lock(&m_liveBufferMutex);
        m_livePcm16k.clear();
        m_liveTotalSamplesFed = 0;
        m_liveLastProcessedSamples = 0;
    }

    m_liveActive = false;
    m_livePaused = false;
    m_liveUpdating = false;
    m_liveTranscript.clear();
    m_liveStatus.clear();
    emit liveTranscriptChanged();
    emit liveStateChanged();
}

void WhisperTranscriber::setLivePaused(bool paused)
{
    if (!m_liveActive || m_livePaused == paused)
        return;
    m_livePaused = paused;
    m_liveStatus = paused ? QStringLiteral("Paused") : QStringLiteral("Listening locally…");
    emit liveStateChanged();
}

void WhisperTranscriber::feedLivePcm(const float *samples, int count, int sampleRate)
{
    if (!m_liveActive || m_livePaused || !samples || count <= 0 || sampleRate <= 0)
        return;

    QMutexLocker lock(&m_liveBufferMutex);
    if (sampleRate == 16000) {
        m_livePcm16k.insert(m_livePcm16k.end(), samples, samples + count);
        m_liveTotalSamplesFed += count;
    } else {
        const double ratio = static_cast<double>(sampleRate) / 16000.0;
        const int outCount = qMax(1, static_cast<int>(static_cast<double>(count) / ratio));
        const size_t oldSize = m_livePcm16k.size();
        m_livePcm16k.resize(oldSize + static_cast<size_t>(outCount));
        for (int i = 0; i < outCount; ++i) {
            const double srcIdx = static_cast<double>(i) * ratio;
            const int i0 = qBound(0, static_cast<int>(srcIdx), count - 1);
            const int i1 = qBound(0, i0 + 1, count - 1);
            const float frac = static_cast<float>(srcIdx - i0);
            m_livePcm16k[oldSize + static_cast<size_t>(i)] = samples[i0] * (1.0f - frac) + samples[i1] * frac;
        }
        m_liveTotalSamplesFed += outCount;
    }

    // Keep trailing 12 seconds of 16 kHz PCM in ring buffer
    constexpr size_t kMaxWindowSamples = 16000 * 12;
    if (m_livePcm16k.size() > kMaxWindowSamples) {
        const size_t excess = m_livePcm16k.size() - kMaxWindowSamples;
        m_livePcm16k.erase(m_livePcm16k.begin(), m_livePcm16k.begin() + static_cast<std::ptrdiff_t>(excess));
    }
}

void WhisperTranscriber::triggerLiveWindowPass()
{
    if (!m_liveActive || m_livePaused || m_liveWorkerRunning.load())
        return;

    std::vector<float> windowCopy;
    qint64 currentTotal = 0;
    {
        QMutexLocker lock(&m_liveBufferMutex);
        if (m_livePcm16k.size() < 16000) // need >= 1s audio
            return;
        if (m_liveTotalSamplesFed - m_liveLastProcessedSamples < 24000) // >= 1.5s new speech
            return;
        windowCopy = m_livePcm16k;
        currentTotal = m_liveTotalSamplesFed;
        m_liveLastProcessedSamples = currentTotal;
    }

    // Lightweight VAD energy gate
    double sumSq = 0.0;
    for (float s : windowCopy) {
        sumSq += static_cast<double>(s) * static_cast<double>(s);
    }
    const double rms = std::sqrt(sumSq / static_cast<double>(windowCopy.size()));
    const double db = (rms <= 1e-5) ? -60.0 : 20.0 * std::log10(rms);
    if (db < -50.0)
        return;

    const QString modelFile = modelPath(m_liveModelId);
    if (!QFile::exists(modelFile))
        return;

    const int sessionId = m_liveSessionId.load();
    m_liveWorkerRunning.store(true);
    m_liveUpdating = true;
    m_liveStatus = QStringLiteral("Updating…");
    emit liveStateChanged();

    QThread *worker = QThread::create([this, windowCopy = std::move(windowCopy), modelFile, sessionId]() {
        QString chunkText;
#ifdef SONA_HAS_WHISPER
        QMutexLocker ctxLock(&m_liveCtxMutex);
        if (!m_liveCtx || m_liveCtxModelPath != modelFile) {
            if (m_liveCtx) {
                whisper_free(m_liveCtx);
                m_liveCtx = nullptr;
            }
            whisper_context_params cparams = whisper_context_default_params();
            m_liveCtx = whisper_init_from_file_with_params(modelFile.toUtf8().constData(), cparams);
            m_liveCtxModelPath = m_liveCtx ? modelFile : QString();
        }
        if (m_liveCtx && m_liveSessionId.load() == sessionId) {
            whisper_full_params params = whisper_full_default_params(WHISPER_SAMPLING_GREEDY);
            params.language = "auto";
            params.print_progress = false;
            params.print_realtime = false;
            params.print_timestamps = false;
            params.single_segment = false;
            params.no_context = true;
            params.n_threads = qMax(1, qMin(4, QThread::idealThreadCount()));

            if (whisper_full(m_liveCtx, params, windowCopy.data(), static_cast<int>(windowCopy.size())) == 0) {
                const int nSegments = whisper_full_n_segments(m_liveCtx);
                QStringList parts;
                for (int i = 0; i < nSegments; ++i) {
                    const char *seg = whisper_full_get_segment_text(m_liveCtx, i);
                    const QString cleaned = cleanLiveText(QString::fromUtf8(seg ? seg : ""));
                    if (!cleaned.isEmpty())
                        parts.append(cleaned);
                }
                chunkText = parts.join(QLatin1Char(' '));
            }
        }
#else
        Q_UNUSED(windowCopy);
        Q_UNUSED(modelFile);
#endif
        QMetaObject::invokeMethod(this, [this, chunkText, sessionId]() {
            m_liveWorkerRunning.store(false);
            if (m_liveSessionId.load() != sessionId || !m_liveActive)
                return;
            if (!chunkText.isEmpty()) {
                m_liveTranscript = mergeLiveWindowText(m_liveTranscript, chunkText);
                emit liveTranscriptChanged();
            }
            m_liveUpdating = false;
            m_liveStatus = m_livePaused ? QStringLiteral("Paused") : QStringLiteral("Listening locally…");
            emit liveStateChanged();
        }, Qt::QueuedConnection);
    });
    connect(worker, &QThread::finished, worker, &QObject::deleteLater);
    worker->start();
}

void WhisperTranscriber::releaseLiveContext()
{
#ifdef SONA_HAS_WHISPER
    QMutexLocker ctxLock(&m_liveCtxMutex);
    if (m_liveCtx) {
        whisper_free(m_liveCtx);
        m_liveCtx = nullptr;
    }
    m_liveCtxModelPath.clear();
#endif
}

void WhisperTranscriber::saveDraftTranscript(const QString &audioFilePath, const QString &draftText, const QString &modelId)
{
    const QString cleaned = cleanLiveText(draftText);
    if (audioFilePath.isEmpty() || cleaned.isEmpty())
        return;

    m_transcripts.insert(audioFilePath, cleaned);
    m_transcriptModels.insert(audioFilePath, modelId);
    m_transcriptRevision++;
    emit transcriptsChanged();
}

QString WhisperTranscriber::transcriptFor(const QString &audioFilePath) const
{
    if (audioFilePath.isEmpty())
        return {};
    if (m_transcripts.contains(audioFilePath))
        return m_transcripts.value(audioFilePath);

    QFile sidecar(sidecarPath(audioFilePath));
    if (sidecar.open(QIODevice::ReadOnly | QIODevice::Text)) {
        QTextStream in(&sidecar);
        const QString first = in.readLine();
        if (first.startsWith(QStringLiteral("model:"))) {
            m_transcriptModels.insert(audioFilePath, first.mid(6).trimmed());
            const QString body = in.readAll().trimmed();
            m_transcripts.insert(audioFilePath, body);
            return body;
        }
        sidecar.seek(0);
        const QString body = QString::fromUtf8(sidecar.readAll()).trimmed();
        m_transcripts.insert(audioFilePath, body);
        return body;
    }
    return {};
}

QString WhisperTranscriber::transcriptModelFor(const QString &audioFilePath) const
{
    if (!m_transcriptModels.contains(audioFilePath)) {
        transcriptFor(audioFilePath);
    }
    return m_transcriptModels.value(audioFilePath, m_activeModelId);
}

void WhisperTranscriber::downloadAndTranscribe(const QString &modelId, const QString &audioFilePath)
{
    setActiveModelId(modelId);
    const bool enableLiveAfter = (audioFilePath == QStringLiteral("__live__"));
    if (isModelInstalled(modelId)) {
        if (enableLiveAfter) {
            setLiveEnabled(true);
        } else if (!audioFilePath.isEmpty()) {
            transcribeFile(audioFilePath, modelId);
        }
        return;
    }

    const QUrl url(QStringLiteral("https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-")
                   + modelId + QStringLiteral(".bin"));
    QNetworkRequest req(url);
    req.setAttribute(QNetworkRequest::RedirectPolicyAttribute, QNetworkRequest::NoLessSafeRedirectPolicy);
    QNetworkReply *reply = m_nam.get(req);

    m_busy = true;
    m_downloading = true;
    m_downloadProgress = 0;
    m_transcribingPath = enableLiveAfter ? QString() : audioFilePath;
    m_statusMessage = QStringLiteral("Downloading ggml-%1.bin...").arg(modelId);
    emit busyChanged();
    emit downloadProgressChanged();
    emit statusMessageChanged();

    connect(reply, &QNetworkReply::downloadProgress, this, [this](qint64 rec, qint64 total) {
        if (total > 0) {
            m_downloadProgress = static_cast<int>((rec * 100) / total);
            emit downloadProgressChanged();
        }
    });

    connect(reply, &QNetworkReply::finished, this, [this, reply, modelId, audioFilePath, enableLiveAfter]() {
        reply->deleteLater();
        m_downloading = false;
        if (reply->error() == QNetworkReply::NoError) {
            QFile out(modelPath(modelId));
            if (out.open(QIODevice::WriteOnly)) {
                out.write(reply->readAll());
                out.close();
                m_downloadProgress = 100;
                emit downloadProgressChanged();
                emit installedModelsChanged();
                if (enableLiveAfter) {
                    setLiveEnabled(true);
                } else if (!audioFilePath.isEmpty()) {
                    transcribeFile(audioFilePath, modelId);
                    return;
                }
            }
        } else {
            m_statusMessage = QStringLiteral("Download failed: %1").arg(reply->errorString());
            emit statusMessageChanged();
        }
        m_busy = false;
        m_transcribingPath.clear();
        emit busyChanged();
    });
}

void WhisperTranscriber::transcribeFile(const QString &audioFilePath, const QString &modelId)
{
    const QString path = modelPath(modelId);
    if (!QFile::exists(path) || audioFilePath.isEmpty())
        return;

    m_busy = true;
    m_downloading = false;
    m_transcribingPath = audioFilePath;
    m_statusMessage = QStringLiteral("Transcribing locally with Whisper (%1)...").arg(modelId);
    emit busyChanged();
    emit statusMessageChanged();

    QThread *worker = QThread::create([this, audioFilePath, path, modelId]() {
        runWhisperInference(audioFilePath, path, modelId);
    });
    connect(worker, &QThread::finished, worker, &QObject::deleteLater);
    worker->start();
}

void WhisperTranscriber::runWhisperInference(const QString &audioFilePath, const QString &modelFilePath, const QString &modelId)
{
    QString resultText;
#ifdef SONA_HAS_WHISPER
    std::vector<float> pcmf32;
    if (decodeWavTo16kMonoFloat(audioFilePath, pcmf32)) {
        whisper_context_params cparams = whisper_context_default_params();
        whisper_context *ctx = whisper_init_from_file_with_params(modelFilePath.toUtf8().constData(), cparams);
        if (ctx) {
            whisper_full_params params = whisper_full_default_params(WHISPER_SAMPLING_GREEDY);
            params.language = "auto";
            params.print_progress = false;
            params.print_realtime = false;
            params.print_timestamps = false;
            params.n_threads = qMax(1, qMin(4, QThread::idealThreadCount()));

            if (whisper_full(ctx, params, pcmf32.data(), static_cast<int>(pcmf32.size())) == 0) {
                const int nSegments = whisper_full_n_segments(ctx);
                QStringList lines;
                for (int i = 0; i < nSegments; ++i) {
                    const char *segText = whisper_full_get_segment_text(ctx, i);
                    const int64_t t0Ms = whisper_full_get_segment_t0(ctx, i) * 10;
                    const int totalSec = static_cast<int>(t0Ms / 1000);
                    const QString stamp = QStringLiteral("[%1:%2] ")
                        .arg(totalSec / 60, 2, 10, QLatin1Char('0'))
                        .arg(totalSec % 60, 2, 10, QLatin1Char('0'));
                    const QString cleaned = QString::fromUtf8(segText ? segText : "").trimmed();
                    if (!cleaned.isEmpty())
                        lines.append(stamp + cleaned);
                }
                resultText = lines.join(QLatin1Char('\n'));
            }
            whisper_free(ctx);
        }
    } else {
        resultText = QStringLiteral("Record in WAV (16-bit PCM) format for direct on-device whisper.cpp transcription.");
    }
#else
    Q_UNUSED(modelFilePath);
    resultText = QStringLiteral("On-device whisper.cpp requires a 64-bit build (Debian amd64/arm64 or Android arm64-v8a).");
#endif

    if (resultText.isEmpty()) {
        resultText = QStringLiteral("No speech detected in this recording.");
    }

    QFile out(sidecarPath(audioFilePath));
    if (out.open(QIODevice::WriteOnly | QIODevice::Text)) {
        QTextStream stream(&out);
        stream << "model:" << modelId << "\n" << resultText;
        out.close();
    }

    QMetaObject::invokeMethod(this, [this, audioFilePath, resultText, modelId]() {
        m_transcripts.insert(audioFilePath, resultText);
        m_transcriptModels.insert(audioFilePath, modelId);
        m_transcriptRevision++;
        m_busy = false;
        m_transcribingPath.clear();
        m_statusMessage.clear();
        emit busyChanged();
        emit statusMessageChanged();
        emit transcriptsChanged();
        emit transcriptReady(audioFilePath, resultText);
    }, Qt::QueuedConnection);
}
