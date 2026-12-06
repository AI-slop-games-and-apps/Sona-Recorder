#include "WhisperTranscriber.h"

#include <QDir>
#include <QFile>
#include <QNetworkReply>
#include <QNetworkRequest>
#include <QSettings>
#include <QStandardPaths>
#include <QStringList>
#include <QTextStream>
#include <QThread>
#include <QUrl>
#include <QtEndian>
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

} // namespace

WhisperTranscriber::WhisperTranscriber(QObject *parent)
    : QObject(parent)
{
    QDir().mkpath(modelsDirectory());
    m_activeModelId = QSettings().value(QStringLiteral("whisper/activeModel"), m_activeModelId).toString();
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
    if (isModelInstalled(modelId)) {
        if (!audioFilePath.isEmpty())
            transcribeFile(audioFilePath, modelId);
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
    m_transcribingPath = audioFilePath;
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

    connect(reply, &QNetworkReply::finished, this, [this, reply, modelId, audioFilePath]() {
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
                if (!audioFilePath.isEmpty()) {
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
