#pragma once

#include <QObject>
#include <QHash>
#include <QMutex>
#include <QNetworkAccessManager>
#include <QString>
#include <QTimer>
#include <atomic>
#include <vector>

struct whisper_context;

class WhisperTranscriber : public QObject
{
    Q_OBJECT
    Q_PROPERTY(bool busy READ busy NOTIFY busyChanged)
    Q_PROPERTY(bool downloading READ downloading NOTIFY busyChanged)
    Q_PROPERTY(bool hasInstalledModel READ hasInstalledModel NOTIFY installedModelsChanged)
    Q_PROPERTY(QString activeModelId READ activeModelId WRITE setActiveModelId NOTIFY activeModelIdChanged)
    Q_PROPERTY(int downloadProgress READ downloadProgress NOTIFY downloadProgressChanged)
    Q_PROPERTY(QString transcribingPath READ transcribingPath NOTIFY busyChanged)
    Q_PROPERTY(QString statusMessage READ statusMessage NOTIFY statusMessageChanged)
    Q_PROPERTY(int transcriptRevision READ transcriptRevision NOTIFY transcriptsChanged)

    // Opt-in Live Transcript properties
    Q_PROPERTY(bool liveEnabled READ liveEnabled WRITE setLiveEnabled NOTIFY liveEnabledChanged)
    Q_PROPERTY(bool liveActive READ liveActive NOTIFY liveStateChanged)
    Q_PROPERTY(bool liveUpdating READ liveUpdating NOTIFY liveStateChanged)
    Q_PROPERTY(QString liveTranscript READ liveTranscript NOTIFY liveTranscriptChanged)
    Q_PROPERTY(QString liveStatus READ liveStatus NOTIFY liveStateChanged)

public:
    explicit WhisperTranscriber(QObject *parent = nullptr);
    ~WhisperTranscriber() override;

    bool busy() const { return m_busy; }
    bool downloading() const { return m_downloading; }
    bool hasInstalledModel() const;
    QString activeModelId() const { return m_activeModelId; }
    void setActiveModelId(const QString &modelId);
    int downloadProgress() const { return m_downloadProgress; }
    QString transcribingPath() const { return m_transcribingPath; }
    QString statusMessage() const { return m_statusMessage; }
    int transcriptRevision() const { return m_transcriptRevision; }

    bool liveEnabled() const { return m_liveEnabled; }
    void setLiveEnabled(bool enabled);
    bool liveActive() const { return m_liveActive; }
    bool liveUpdating() const { return m_liveUpdating; }
    QString liveTranscript() const { return m_liveTranscript; }
    QString liveStatus() const { return m_liveStatus; }

    Q_INVOKABLE QString modelPath(const QString &modelId) const;
    Q_INVOKABLE bool isModelInstalled(const QString &modelId) const;
    Q_INVOKABLE QString transcriptFor(const QString &audioFilePath) const;
    Q_INVOKABLE QString transcriptModelFor(const QString &audioFilePath) const;
    Q_INVOKABLE void downloadAndTranscribe(const QString &modelId, const QString &audioFilePath);
    Q_INVOKABLE void transcribeFile(const QString &audioFilePath, const QString &modelId);

    Q_INVOKABLE void startLiveSession(const QString &modelId = QString());
    Q_INVOKABLE void stopLiveSession();
    Q_INVOKABLE void setLivePaused(bool paused);
    Q_INVOKABLE void saveDraftTranscript(const QString &audioFilePath, const QString &draftText, const QString &modelId);
    void feedLivePcm(const float *samples, int count, int sampleRate);

signals:
    void busyChanged();
    void installedModelsChanged();
    void activeModelIdChanged();
    void downloadProgressChanged();
    void statusMessageChanged();
    void transcriptsChanged();
    void transcriptReady(const QString &audioFilePath, const QString &text);
    void liveEnabledChanged();
    void liveStateChanged();
    void liveTranscriptChanged();

private:
    QString modelsDirectory() const;
    static QString sidecarPath(const QString &audioFilePath);
    static QString cleanLiveText(const QString &rawText);
    static QString mergeLiveWindowText(const QString &previousText, const QString &windowText);
    void runWhisperInference(const QString &audioFilePath, const QString &modelFilePath, const QString &modelId);
    void triggerLiveWindowPass();
    void releaseLiveContext();

    QNetworkAccessManager m_nam;
    mutable QHash<QString, QString> m_transcripts;
    mutable QHash<QString, QString> m_transcriptModels;
    QString m_activeModelId = QStringLiteral("tiny");
    QString m_transcribingPath;
    QString m_statusMessage;
    bool m_busy = false;
    bool m_downloading = false;
    int m_downloadProgress = 0;
    int m_transcriptRevision = 0;

    // Live streaming state
    bool m_liveEnabled = false;
    bool m_liveActive = false;
    bool m_livePaused = false;
    bool m_liveUpdating = false;
    QString m_liveModelId;
    QString m_liveTranscript;
    QString m_liveStatus;
    QTimer m_liveTimer;
    QMutex m_liveBufferMutex;
    std::vector<float> m_livePcm16k;
    qint64 m_liveTotalSamplesFed = 0;
    qint64 m_liveLastProcessedSamples = 0;
    std::atomic<bool> m_liveWorkerRunning { false };
    std::atomic<int> m_liveSessionId { 0 };
    QMutex m_liveCtxMutex;
    whisper_context *m_liveCtx = nullptr;
    QString m_liveCtxModelPath;
};
