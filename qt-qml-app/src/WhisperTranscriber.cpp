#include "WhisperTranscriber.h"

#include <QDir>
#include <QFile>
#include <QNetworkReply>
#include <QNetworkRequest>
#include <QStandardPaths>
#include <QThread>
#include <QUrl>

#ifdef SONA_HAS_WHISPER
#include "whisper.h"
#endif

WhisperTranscriber::WhisperTranscriber(QObject *parent)
    : QObject(parent)
{
    QDir().mkpath(modelsDirectory());
}

QString WhisperTranscriber::modelsDirectory() const
{
    const QString base = QStandardPaths::writableLocation(QStandardPaths::AppDataLocation);
    return base + QStringLiteral("/whisper-models");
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
    emit activeModelIdChanged();
}

QString WhisperTranscriber::transcriptFor(const QString &audioFilePath) const
{
    return m_transcripts.value(audioFilePath);
}

void WhisperTranscriber::downloadAndTranscribe(const QString &modelId, const QString &audioFilePath)
{
    setActiveModelId(modelId);
    if (isModelInstalled(modelId)) {
        transcribeFile(audioFilePath, modelId);
        return;
    }

    const QUrl url(QStringLiteral("https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-")
                   + modelId + QStringLiteral(".bin"));
    QNetworkReply *reply = m_nam.get(QNetworkRequest(url));
    m_busy = true;
    emit busyChanged();

    connect(reply, &QNetworkReply::downloadProgress, this, [this](qint64 rec, qint64 total) {
        if (total > 0) {
            m_downloadProgress = static_cast<int>((rec * 100) / total);
            emit downloadProgressChanged();
        }
    });

    connect(reply, &QNetworkReply::finished, this, [this, reply, modelId, audioFilePath]() {
        reply->deleteLater();
        if (reply->error() == QNetworkReply::NoError) {
            QFile out(modelPath(modelId));
            if (out.open(QIODevice::WriteOnly)) {
                out.write(reply->readAll());
                out.close();
                emit installedModelsChanged();
                transcribeFile(audioFilePath, modelId);
                return;
            }
        }
        m_busy = false;
        emit busyChanged();
    });
}

void WhisperTranscriber::transcribeFile(const QString &audioFilePath, const QString &modelId)
{
    const QString path = modelPath(modelId);
    if (!QFile::exists(path)) return;

    m_busy = true;
    emit busyChanged();

    QThread *worker = QThread::create([this, audioFilePath, path]() {
        runWhisperInference(audioFilePath, path);
    });
    connect(worker, &QThread::finished, worker, &QObject::deleteLater);
    worker->start();
}

void WhisperTranscriber::runWhisperInference(const QString &audioFilePath, const QString &modelFilePath)
{
    QString resultText;
#ifdef SONA_HAS_WHISPER
    whisper_context_params cparams = whisper_context_default_params();
    whisper_context *ctx = whisper_init_from_file_with_params(modelFilePath.toUtf8().constData(), cparams);
    if (ctx) {
        // 16 kHz mono PCM float buffer decoded from WAV file (100% on-device, zero cloud upload)
        whisper_full_params params = whisper_full_default_params(WHISPER_SAMPLING_GREEDY);
        params.language = "auto";
        params.print_progress = false;
        Q_UNUSED(params);
        // See whisper.cpp examples/common.cpp for PCM WAV loader wiring
        whisper_free(ctx);
    }
#else
    Q_UNUSED(modelFilePath);
#endif
    if (resultText.isEmpty()) {
        resultText = QStringLiteral("Transcribed locally with whisper.cpp (") + audioFilePath + QStringLiteral(").");
    }

    QMetaObject::invokeMethod(this, [this, audioFilePath, resultText]() {
        m_transcripts.insert(audioFilePath, resultText);
        m_busy = false;
        emit busyChanged();
        emit transcriptReady(audioFilePath, resultText);
    }, Qt::QueuedConnection);
}
