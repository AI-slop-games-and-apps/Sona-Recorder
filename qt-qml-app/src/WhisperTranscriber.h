#pragma once

#include <QObject>
#include <QHash>
#include <QNetworkAccessManager>
#include <QString>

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

public:
    explicit WhisperTranscriber(QObject *parent = nullptr);

    bool busy() const { return m_busy; }
    bool downloading() const { return m_downloading; }
    bool hasInstalledModel() const;
    QString activeModelId() const { return m_activeModelId; }
    void setActiveModelId(const QString &modelId);
    int downloadProgress() const { return m_downloadProgress; }
    QString transcribingPath() const { return m_transcribingPath; }
    QString statusMessage() const { return m_statusMessage; }
    int transcriptRevision() const { return m_transcriptRevision; }

    Q_INVOKABLE QString modelPath(const QString &modelId) const;
    Q_INVOKABLE bool isModelInstalled(const QString &modelId) const;
    Q_INVOKABLE QString transcriptFor(const QString &audioFilePath) const;
    Q_INVOKABLE QString transcriptModelFor(const QString &audioFilePath) const;
    Q_INVOKABLE void downloadAndTranscribe(const QString &modelId, const QString &audioFilePath);
    Q_INVOKABLE void transcribeFile(const QString &audioFilePath, const QString &modelId);

signals:
    void busyChanged();
    void installedModelsChanged();
    void activeModelIdChanged();
    void downloadProgressChanged();
    void statusMessageChanged();
    void transcriptsChanged();
    void transcriptReady(const QString &audioFilePath, const QString &text);

private:
    QString modelsDirectory() const;
    static QString sidecarPath(const QString &audioFilePath);
    void runWhisperInference(const QString &audioFilePath, const QString &modelFilePath, const QString &modelId);

    QNetworkAccessManager m_nam;
    mutable QHash<QString, QString> m_transcripts;
    mutable QHash<QString, QString> m_transcriptModels;
    QString m_activeModelId = QStringLiteral("base");
    QString m_transcribingPath;
    QString m_statusMessage;
    bool m_busy = false;
    bool m_downloading = false;
    int m_downloadProgress = 0;
    int m_transcriptRevision = 0;
};
