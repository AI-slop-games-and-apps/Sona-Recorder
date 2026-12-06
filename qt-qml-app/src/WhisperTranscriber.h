#pragma once

#include <QObject>
#include <QHash>
#include <QNetworkAccessManager>
#include <QString>

class WhisperTranscriber : public QObject
{
    Q_OBJECT
    Q_PROPERTY(bool busy READ busy NOTIFY busyChanged)
    Q_PROPERTY(bool hasInstalledModel READ hasInstalledModel NOTIFY installedModelsChanged)
    Q_PROPERTY(QString activeModelId READ activeModelId WRITE setActiveModelId NOTIFY activeModelIdChanged)
    Q_PROPERTY(int downloadProgress READ downloadProgress NOTIFY downloadProgressChanged)

public:
    explicit WhisperTranscriber(QObject *parent = nullptr);

    bool busy() const { return m_busy; }
    bool hasInstalledModel() const;
    QString activeModelId() const { return m_activeModelId; }
    void setActiveModelId(const QString &modelId);
    int downloadProgress() const { return m_downloadProgress; }

    Q_INVOKABLE QString modelPath(const QString &modelId) const;
    Q_INVOKABLE bool isModelInstalled(const QString &modelId) const;
    Q_INVOKABLE QString transcriptFor(const QString &audioFilePath) const;
    Q_INVOKABLE void downloadAndTranscribe(const QString &modelId, const QString &audioFilePath);
    Q_INVOKABLE void transcribeFile(const QString &audioFilePath, const QString &modelId);

signals:
    void busyChanged();
    void installedModelsChanged();
    void activeModelIdChanged();
    void downloadProgressChanged();
    void transcriptReady(const QString &audioFilePath, const QString &text);

private:
    QString modelsDirectory() const;
    void runWhisperInference(const QString &audioFilePath, const QString &modelFilePath);

    QNetworkAccessManager m_nam;
    QHash<QString, QString> m_transcripts;
    QString m_activeModelId = QStringLiteral("base");
    bool m_busy = false;
    int m_downloadProgress = 0;
};
