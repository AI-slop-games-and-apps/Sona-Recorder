#pragma once

#include <QObject>
#include <QAudioInput>
#include <QAudioOutput>
#include <QAudioDevice>
#include <QAudioFormat>
#include <QAudioSource>
#include <QColor>
#include <QFile>
#include <QIODevice>
#include <QMediaCaptureSession>
#include <QMediaRecorder>
#include <QMediaPlayer>
#include <QMediaFormat>
#include <QTimer>
#include <QUrl>
#include <QVariantList>
#include <memory>

class RecordingModel;
class WhisperTranscriber;

class AudioRecorderBackend : public QObject
{
    Q_OBJECT

    Q_PROPERTY(bool recording READ isRecording NOTIFY stateChanged)
    Q_PROPERTY(bool paused READ isPaused NOTIFY stateChanged)
    Q_PROPERTY(bool playing READ isPlaying NOTIFY playbackChanged)
    Q_PROPERTY(qint64 elapsedMs READ elapsedMs NOTIFY elapsedMsChanged)
    Q_PROPERTY(qint64 playbackPositionMs READ playbackPositionMs NOTIFY playbackChanged)
    Q_PROPERTY(qint64 playbackDurationMs READ playbackDurationMs NOTIFY playbackChanged)
    Q_PROPERTY(qreal playbackRate READ playbackRate NOTIFY playbackChanged)
    Q_PROPERTY(QString activePlaybackPath READ activePlaybackPath NOTIFY playbackChanged)
    Q_PROPERTY(qreal currentLevel READ currentLevel NOTIFY levelChanged)
    Q_PROPERTY(int currentDb READ currentDb NOTIFY levelChanged)
    Q_PROPERTY(QString formatId READ formatId WRITE setFormatId NOTIFY settingsChanged)
    Q_PROPERTY(int sampleRate READ sampleRate WRITE setSampleRate NOTIFY settingsChanged)
    Q_PROPERTY(QString storageDirectory READ storageDirectory CONSTANT)
    Q_PROPERTY(QString storageShortPath READ storageShortPath CONSTANT)
    Q_PROPERTY(bool isAndroid READ isAndroid CONSTANT)
    Q_PROPERTY(QString platformId READ platformId CONSTANT)
    Q_PROPERTY(QString platformLabel READ platformLabel CONSTANT)
    Q_PROPERTY(QString errorMessage READ errorMessage NOTIFY errorMessageChanged)
    Q_PROPERTY(QStringList availableInputDevices READ availableInputDevices NOTIFY devicesChanged)
    Q_PROPERTY(int selectedDeviceIndex READ selectedDeviceIndex WRITE setSelectedDeviceIndex NOTIFY devicesChanged)
    Q_PROPERTY(QString activeInputDeviceLabel READ activeInputDeviceLabel NOTIFY devicesChanged)
    Q_PROPERTY(QVariantList currentMarkers READ currentMarkers NOTIFY markersChanged)

    // Persisted theme settings + OS theme / accent detection
    Q_PROPERTY(QString themeSeedId READ themeSeedId WRITE setThemeSeedId NOTIFY themeSettingsChanged)
    Q_PROPERTY(bool followSystemTheme READ followSystemTheme WRITE setFollowSystemTheme NOTIFY themeSettingsChanged)
    Q_PROPERTY(bool manualDarkMode READ manualDarkMode WRITE setManualDarkMode NOTIFY themeSettingsChanged)
    Q_PROPERTY(bool systemDarkMode READ systemDarkMode NOTIFY systemThemeChanged)
    Q_PROPERTY(QColor systemAccentColor READ systemAccentColor NOTIFY systemThemeChanged)
    Q_PROPERTY(bool hasDynamicSystemAccent READ hasDynamicSystemAccent NOTIFY systemThemeChanged)

public:
    explicit AudioRecorderBackend(RecordingModel *model, QObject *parent = nullptr);
    void setWhisperTranscriber(WhisperTranscriber *transcriber);

    bool isRecording() const;
    bool isPaused() const;
    bool isPlaying() const;
    qint64 elapsedMs() const { return m_elapsedMs; }
    qint64 playbackPositionMs() const { return m_player.position(); }
    qint64 playbackDurationMs() const { return m_player.duration(); }
    qreal playbackRate() const { return m_playbackRate; }
    QString activePlaybackPath() const { return m_activePlaybackPath; }
    qreal currentLevel() const { return m_currentLevel; }
    int currentDb() const { return m_currentDb; }
    QString formatId() const { return m_formatId; }
    int sampleRate() const { return m_sampleRate; }
    QString storageDirectory() const { return m_storageDir; }
    QString storageShortPath() const;
    bool isAndroid() const;
    QString platformId() const;
    QString platformLabel() const;
    QString errorMessage() const { return m_errorMessage; }
    QStringList availableInputDevices() const;
    int selectedDeviceIndex() const { return m_selectedDeviceIndex; }
    QString activeInputDeviceLabel() const;
    QVariantList currentMarkers() const { return m_markers; }

    QString themeSeedId() const { return m_themeSeedId; }
    bool followSystemTheme() const { return m_followSystemTheme; }
    bool manualDarkMode() const { return m_manualDarkMode; }
    bool systemDarkMode() const { return m_systemDarkMode; }
    QColor systemAccentColor() const { return m_systemAccentColor; }
    bool hasDynamicSystemAccent() const { return m_hasDynamicSystemAccent; }

    void setFormatId(const QString &formatId);
    void setSampleRate(int rate);
    void setSelectedDeviceIndex(int index);
    void setThemeSeedId(const QString &seedId);
    void setFollowSystemTheme(bool follow);
    void setManualDarkMode(bool dark);

public slots:
    void startRecording();
    void pauseRecording();
    void resumeRecording();
    void stopAndSave();
    void discardRecording();
    void addMarker(const QString &label = QString());

    void togglePlayback(const QString &filePath);
    void seekPlayback(qint64 positionMs);
    void stopPlayback();
    void cyclePlaybackRate();
    void renameRecording(const QString &filePath, const QString &newTitle);
    void deleteRecording(const QString &filePath);
    void copyToClipboard(const QString &text);
    void refreshLibrary();

signals:
    void stateChanged();
    void elapsedMsChanged();
    void levelChanged();
    void playbackChanged();
    void settingsChanged();
    void themeSettingsChanged();
    void systemThemeChanged();
    void devicesChanged();
    void markersChanged();
    void errorMessageChanged();
    void waveformSampleReady(qreal amplitude);
    void recordingSaved(const QString &filePath, bool usedLiveTranscript);

private:
    void refreshSystemTheme();
    void ensureMicrophonePermissionAndStart();
    void startLivePcmRecording();
    void handleLiveAudioReadyRead();
    void finishLivePcmRecording(bool discard);
    static void writeWavHeader(QFile &file, quint32 sampleRate, quint16 channels, quint32 dataBytes);
    void configureRecorderFormat();
    QString buildOutputFilePath(bool forceWav = false) const;
    void refreshAudioDevices();

    RecordingModel *m_model = nullptr;
    WhisperTranscriber *m_transcriber = nullptr;
    QMediaCaptureSession m_captureSession;
    QAudioInput m_audioInput;
    QMediaRecorder m_recorder;
    QMediaPlayer m_player;
    QAudioOutput m_audioOutput;
    QTimer m_meterTimer;

    // Single-owner QAudioSource pipeline used when Live Transcript is enabled
    std::unique_ptr<QAudioSource> m_liveAudioSource;
    QIODevice *m_liveIoDevice = nullptr;
    QAudioFormat m_liveFormat;
    QFile m_liveWavFile;
    quint32 m_liveDataBytes = 0;
    bool m_liveModeActive = false;
    bool m_livePaused = false;

    QList<QAudioDevice> m_inputDevices;
    int m_selectedDeviceIndex = 0;

    QString m_formatId = QStringLiteral("wav");
    int m_sampleRate = 48000;
    QString m_themeSeedId = QStringLiteral("teal");
    bool m_followSystemTheme = true;
    bool m_manualDarkMode = false;
    bool m_systemDarkMode = false;
    QColor m_systemAccentColor = QColor(QStringLiteral("#006874"));
    bool m_hasDynamicSystemAccent = false;

    QString m_storageDir;
    QString m_currentOutputPath;
    QString m_activePlaybackPath;
    QString m_errorMessage;
    qint64 m_elapsedMs = 0;
    qreal m_currentLevel = 0.0;
    int m_currentDb = -60;
    qreal m_playbackRate = 1.0;
    QVariantList m_markers;
    bool m_discardRequested = false;
};
