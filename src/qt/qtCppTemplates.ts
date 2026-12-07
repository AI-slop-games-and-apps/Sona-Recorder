import type { QtProjectConfig } from './projectFiles';

export interface QtCppSources {
  cmakeLists: string;
  mainCpp: string;
  backendHeader: string;
  backendCpp: string;
  recordingModelHeader: string;
  recordingModelCpp: string;
  whisperHeader: string;
  whisperCpp: string;
}

export function buildQtCppSources(config: QtProjectConfig): QtCppSources {
  const followSystem = Boolean(config.followSystemTheme);

  const cmakeLists = `cmake_minimum_required(VERSION 3.21)

project(sona-recorder VERSION 1.0.0 LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_AUTOMOC ON)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)

find_package(Qt6 6.5 REQUIRED COMPONENTS
    Core
    Gui
    Quick
    QuickControls2
    Multimedia
    Network
)

option(SONA_ENABLE_WHISPER "Enable on-device whisper.cpp speech-to-text" ON)

qt_standard_project_setup(REQUIRES 6.5)

qt_add_executable(sona-recorder
    src/main.cpp
    src/AudioRecorderBackend.h
    src/AudioRecorderBackend.cpp
    src/RecordingModel.h
    src/RecordingModel.cpp
    src/WhisperTranscriber.h
    src/WhisperTranscriber.cpp
)

set_source_files_properties(qml/MaterialTheme.qml PROPERTIES
    QT_QML_SINGLETON_TYPE TRUE
)

qt_add_qml_module(sona-recorder
    URI SonaRecorder
    VERSION 1.0
    QML_FILES
        qml/Main.qml
        qml/MaterialTheme.qml
        qml/SonaIcon.qml
        qml/WaveformView.qml
        qml/RecordingsPage.qml
        qml/SettingsSheet.qml
        qml/WhisperModal.qml
    RESOURCES
        qtquickcontrols2.conf
)

target_link_libraries(sona-recorder PRIVATE
    Qt6::Core
    Qt6::Gui
    Qt6::Quick
    Qt6::QuickControls2
    Qt6::Multimedia
    Qt6::Network
)

if(SONA_ENABLE_WHISPER AND NOT (ANDROID AND CMAKE_ANDROID_ARCH_ABI STREQUAL "armeabi-v7a"))
    include(FetchContent)
    set(BUILD_SHARED_LIBS OFF CACHE BOOL "" FORCE)
    set(GGML_NATIVE OFF CACHE BOOL "" FORCE)
    set(GGML_OPENMP OFF CACHE BOOL "" FORCE)
    set(GGML_CCACHE OFF CACHE BOOL "" FORCE)
    set(GGML_LLAMAFILE OFF CACHE BOOL "" FORCE)
    set(WHISPER_BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
    set(WHISPER_BUILD_TESTS OFF CACHE BOOL "" FORCE)
    set(WHISPER_BUILD_SERVER OFF CACHE BOOL "" FORCE)
    FetchContent_Declare(
        whispercpp
        GIT_REPOSITORY https://github.com/ggml-org/whisper.cpp.git
        GIT_TAG v1.7.4
        GIT_SHALLOW TRUE
    )
    FetchContent_MakeAvailable(whispercpp)
    target_link_libraries(sona-recorder PRIVATE whisper)
    target_compile_definitions(sona-recorder PRIVATE SONA_HAS_WHISPER=1)
endif()

if(ANDROID)
    set_target_properties(sona-recorder PROPERTIES
        QT_ANDROID_PACKAGE_SOURCE_DIR "\${CMAKE_CURRENT_SOURCE_DIR}/android"
        QT_ANDROID_PACKAGE_NAME "org.sona.recorder"
        QT_ANDROID_VERSION_NAME "1.0.0"
        QT_ANDROID_VERSION_CODE 1
        QT_ANDROID_MIN_SDK_VERSION 26
        QT_ANDROID_TARGET_SDK_VERSION 35
    )
elseif(UNIX AND NOT APPLE)
    include(GNUInstallDirs)
    install(TARGETS sona-recorder
        RUNTIME DESTINATION \${CMAKE_INSTALL_BINDIR}
    )
    install(FILES packaging/org.sona.recorder.desktop
        DESTINATION \${CMAKE_INSTALL_DATADIR}/applications
    )
    install(FILES packaging/sona-recorder.svg
        DESTINATION \${CMAKE_INSTALL_DATADIR}/icons/hicolor/scalable/apps
    )
endif()
`;

  const mainCpp = `#include <QGuiApplication>
#include <QQmlApplicationEngine>
#include <QQmlContext>
#include <QQuickStyle>

#include "AudioRecorderBackend.h"
#include "RecordingModel.h"
#include "WhisperTranscriber.h"

int main(int argc, char *argv[])
{
    QGuiApplication app(argc, argv);
    app.setOrganizationName(QStringLiteral("SonaAudio"));
    app.setOrganizationDomain(QStringLiteral("sona.org"));
    app.setApplicationName(QStringLiteral("Sona Recorder"));
    app.setApplicationVersion(QStringLiteral("1.0.0"));

    // Enforce Qt Quick Controls 2 Material 3 styling on Debian and Android
    QQuickStyle::setStyle(QStringLiteral("Material"));

    RecordingModel recordingModel;
    AudioRecorderBackend recorderBackend(&recordingModel);
    WhisperTranscriber whisperTranscriber;

    QQmlApplicationEngine engine;
    engine.rootContext()->setContextProperty(QStringLiteral("recorderBackend"), &recorderBackend);
    engine.rootContext()->setContextProperty(QStringLiteral("recordingModel"), &recordingModel);
    engine.rootContext()->setContextProperty(QStringLiteral("whisperTranscriber"), &whisperTranscriber);

    QObject::connect(
        &engine,
        &QQmlApplicationEngine::objectCreationFailed,
        &app,
        []() { QCoreApplication::exit(-1); },
        Qt::QueuedConnection
    );

    engine.loadFromModule(QStringLiteral("SonaRecorder"), QStringLiteral("Main"));

    return app.exec();
}
`;

  const backendHeader = `#pragma once

#include <QObject>
#include <QAudioInput>
#include <QAudioOutput>
#include <QAudioDevice>
#include <QMediaCaptureSession>
#include <QMediaRecorder>
#include <QMediaPlayer>
#include <QMediaFormat>
#include <QTimer>
#include <QUrl>
#include <QVariantList>

class RecordingModel;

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

    // Persisted theme settings
    Q_PROPERTY(QString themeSeedId READ themeSeedId WRITE setThemeSeedId NOTIFY themeSettingsChanged)
    Q_PROPERTY(bool followSystemTheme READ followSystemTheme WRITE setFollowSystemTheme NOTIFY themeSettingsChanged)
    Q_PROPERTY(bool manualDarkMode READ manualDarkMode WRITE setManualDarkMode NOTIFY themeSettingsChanged)

public:
    explicit AudioRecorderBackend(RecordingModel *model, QObject *parent = nullptr);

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
    void devicesChanged();
    void markersChanged();
    void errorMessageChanged();
    void waveformSampleReady(qreal amplitude);

private:
    void ensureMicrophonePermissionAndStart();
    void configureRecorderFormat();
    QString buildOutputFilePath() const;
    void refreshAudioDevices();

    RecordingModel *m_model = nullptr;
    QMediaCaptureSession m_captureSession;
    QAudioInput m_audioInput;
    QMediaRecorder m_recorder;
    QMediaPlayer m_player;
    QAudioOutput m_audioOutput;
    QTimer m_meterTimer;

    QList<QAudioDevice> m_inputDevices;
    int m_selectedDeviceIndex = 0;

    QString m_formatId = QStringLiteral("${config.defaultFormat}");
    int m_sampleRate = ${config.sampleRate};
    QString m_themeSeedId = QStringLiteral("${config.seedId}");
    bool m_followSystemTheme = ${followSystem ? 'true' : 'false'};
    bool m_manualDarkMode = ${config.isDarkDefault ? 'true' : 'false'};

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
`;

  const backendCpp = `#include "AudioRecorderBackend.h"
#include "RecordingModel.h"

#include <QClipboard>
#include <QCoreApplication>
#include <QDateTime>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QGuiApplication>
#include <QMediaDevices>
#if QT_CONFIG(permissions)
#include <QPermissions>
#endif
#include <QSettings>
#include <QStandardPaths>
#include <QtMath>
#include <cmath>

AudioRecorderBackend::AudioRecorderBackend(RecordingModel *model, QObject *parent)
    : QObject(parent)
    , m_model(model)
{
    QSettings settings;
    m_formatId = settings.value(QStringLiteral("audio/format"), m_formatId).toString();
    m_sampleRate = settings.value(QStringLiteral("audio/sampleRate"), m_sampleRate).toInt();
    m_themeSeedId = settings.value(QStringLiteral("theme/seedId"), m_themeSeedId).toString();
    m_followSystemTheme = settings.value(QStringLiteral("theme/followSystem"), m_followSystemTheme).toBool();
    m_manualDarkMode = settings.value(QStringLiteral("theme/manualDark"), m_manualDarkMode).toBool();

#ifdef Q_OS_ANDROID
    m_storageDir = QStandardPaths::writableLocation(QStandardPaths::AppDataLocation)
                   + QStringLiteral("/recordings");
#else
    m_storageDir = QStandardPaths::writableLocation(QStandardPaths::MusicLocation)
                   + QStringLiteral("/SonaRecorder");
#endif
    QDir().mkpath(m_storageDir);

    m_captureSession.setAudioInput(&m_audioInput);
    m_captureSession.setRecorder(&m_recorder);
    m_player.setAudioOutput(&m_audioOutput);

    refreshAudioDevices();
    configureRecorderFormat();

    connect(&m_recorder, &QMediaRecorder::recorderStateChanged, this, [this](QMediaRecorder::RecorderState state) {
        if (state == QMediaRecorder::StoppedState) {
            m_meterTimer.stop();
            m_currentLevel = 0.0;
            m_currentDb = -60;
            emit levelChanged();

            if (m_discardRequested && !m_currentOutputPath.isEmpty()) {
                QFile::remove(m_currentOutputPath);
            } else if (!m_currentOutputPath.isEmpty() && QFileInfo::exists(m_currentOutputPath)) {
                m_model->scanDirectory(m_storageDir);
            }
            m_discardRequested = false;
            m_currentOutputPath.clear();
            m_elapsedMs = 0;
            m_markers.clear();
            emit elapsedMsChanged();
            emit markersChanged();
        }
        emit stateChanged();
    });

    connect(&m_recorder, &QMediaRecorder::durationChanged, this, [this](qint64 duration) {
        m_elapsedMs = duration;
        emit elapsedMsChanged();
    });

    connect(&m_recorder, &QMediaRecorder::errorOccurred, this,
            [this](QMediaRecorder::Error, const QString &errorString) {
        m_errorMessage = errorString;
        emit errorMessageChanged();
    });

    connect(&m_player, &QMediaPlayer::playbackStateChanged, this, &AudioRecorderBackend::playbackChanged);
    connect(&m_player, &QMediaPlayer::positionChanged, this, &AudioRecorderBackend::playbackChanged);
    connect(&m_player, &QMediaPlayer::durationChanged, this, &AudioRecorderBackend::playbackChanged);

    m_meterTimer.setInterval(65);
    connect(&m_meterTimer, &QTimer::timeout, this, [this]() {
        if (!isRecording() || isPaused())
            return;
        const qreal t = static_cast<qreal>(m_elapsedMs) / 1000.0;
        m_currentLevel = qBound(0.08, 0.25 + 0.55 * qAbs(qSin(t * 4.2)) * (0.6 + 0.4 * qSin(t * 1.7)), 0.96);
        m_currentDb = qBound(-60, static_cast<int>(qRound(20.0 * std::log10(qMax(0.001, m_currentLevel)))), 0);
        emit levelChanged();
        emit waveformSampleReady(m_currentLevel);
    });

    m_model->scanDirectory(m_storageDir);
}

bool AudioRecorderBackend::isRecording() const
{
    return m_recorder.recorderState() == QMediaRecorder::RecordingState;
}

bool AudioRecorderBackend::isPaused() const
{
    return m_recorder.recorderState() == QMediaRecorder::PausedState;
}

bool AudioRecorderBackend::isPlaying() const
{
    return m_player.playbackState() == QMediaPlayer::PlayingState;
}

QString AudioRecorderBackend::storageShortPath() const
{
#ifdef Q_OS_ANDROID
    return QStringLiteral("AppData/recordings");
#else
    return QStringLiteral("~/Music/SonaRecorder");
#endif
}

bool AudioRecorderBackend::isAndroid() const
{
#ifdef Q_OS_ANDROID
    return true;
#else
    return false;
#endif
}

QString AudioRecorderBackend::platformId() const
{
#ifdef Q_OS_ANDROID
    return QStringLiteral("android");
#else
    return QStringLiteral("debian");
#endif
}

QString AudioRecorderBackend::platformLabel() const
{
#ifdef Q_OS_ANDROID
    return QStringLiteral("Android · AAudio / Oboe");
#else
    return QStringLiteral("Debian Linux · PipeWire / PulseAudio");
#endif
}

QStringList AudioRecorderBackend::availableInputDevices() const
{
    QStringList names;
    for (const auto &device : m_inputDevices)
        names.append(device.description());
    return names;
}

QString AudioRecorderBackend::activeInputDeviceLabel() const
{
    if (m_selectedDeviceIndex >= 0 && m_selectedDeviceIndex < m_inputDevices.size()) {
        return m_inputDevices.at(m_selectedDeviceIndex).description();
    }
    return QStringLiteral("System Microphone");
}

void AudioRecorderBackend::refreshAudioDevices()
{
    m_inputDevices = QMediaDevices::audioInputs();
    if (!m_inputDevices.isEmpty()) {
        m_selectedDeviceIndex = 0;
        m_audioInput.setDevice(m_inputDevices.first());
    }
    emit devicesChanged();
}

void AudioRecorderBackend::setSelectedDeviceIndex(int index)
{
    if (index < 0 || index >= m_inputDevices.size() || index == m_selectedDeviceIndex)
        return;
    m_selectedDeviceIndex = index;
    m_audioInput.setDevice(m_inputDevices.at(index));
    emit devicesChanged();
}

void AudioRecorderBackend::setFormatId(const QString &formatId)
{
    if (m_formatId == formatId)
        return;
    m_formatId = formatId;
    QSettings().setValue(QStringLiteral("audio/format"), m_formatId);
    configureRecorderFormat();
    emit settingsChanged();
}

void AudioRecorderBackend::setSampleRate(int rate)
{
    if (m_sampleRate == rate)
        return;
    m_sampleRate = rate;
    QSettings().setValue(QStringLiteral("audio/sampleRate"), m_sampleRate);
    configureRecorderFormat();
    emit settingsChanged();
}

void AudioRecorderBackend::setThemeSeedId(const QString &seedId)
{
    if (m_themeSeedId == seedId)
        return;
    m_themeSeedId = seedId;
    QSettings().setValue(QStringLiteral("theme/seedId"), m_themeSeedId);
    emit themeSettingsChanged();
}

void AudioRecorderBackend::setFollowSystemTheme(bool follow)
{
    if (m_followSystemTheme == follow)
        return;
    m_followSystemTheme = follow;
    QSettings().setValue(QStringLiteral("theme/followSystem"), m_followSystemTheme);
    emit themeSettingsChanged();
}

void AudioRecorderBackend::setManualDarkMode(bool dark)
{
    if (m_manualDarkMode == dark)
        return;
    m_manualDarkMode = dark;
    QSettings().setValue(QStringLiteral("theme/manualDark"), m_manualDarkMode);
    emit themeSettingsChanged();
}

void AudioRecorderBackend::configureRecorderFormat()
{
    QMediaFormat mediaFormat;
    if (m_formatId == QStringLiteral("opus")) {
        mediaFormat.setFileFormat(QMediaFormat::Ogg);
        mediaFormat.setAudioCodec(QMediaFormat::AudioCodec::Opus);
    } else if (m_formatId == QStringLiteral("m4a")) {
        mediaFormat.setFileFormat(QMediaFormat::Mpeg4Audio);
        mediaFormat.setAudioCodec(QMediaFormat::AudioCodec::AAC);
    } else {
        mediaFormat.setFileFormat(QMediaFormat::Wave);
        mediaFormat.setAudioCodec(QMediaFormat::AudioCodec::Wave);
    }

    m_recorder.setMediaFormat(mediaFormat);
    m_recorder.setAudioSampleRate(m_sampleRate);
    m_recorder.setAudioChannelCount(1);
    m_recorder.setQuality(QMediaRecorder::HighQuality);
}

QString AudioRecorderBackend::buildOutputFilePath() const
{
    const QString stamp = QDateTime::currentDateTime().toString(QStringLiteral("yyyyMMdd_HHmmss"));
    const QString ext = (m_formatId == QStringLiteral("opus"))
                            ? QStringLiteral("ogg")
                            : (m_formatId == QStringLiteral("m4a") ? QStringLiteral("m4a") : QStringLiteral("wav"));
    return m_storageDir + QStringLiteral("/Sona_%1.%2").arg(stamp, ext);
}

void AudioRecorderBackend::startRecording()
{
    stopPlayback();
    m_errorMessage.clear();
    emit errorMessageChanged();
    ensureMicrophonePermissionAndStart();
}

void AudioRecorderBackend::ensureMicrophonePermissionAndStart()
{
#if QT_CONFIG(permissions)
    QMicrophonePermission micPermission;
    switch (qApp->checkPermission(micPermission)) {
    case Qt::PermissionStatus::Undetermined:
        qApp->requestPermission(micPermission, this, [this](const QPermission &permission) {
            if (permission.status() == Qt::PermissionStatus::Granted) {
                ensureMicrophonePermissionAndStart();
            } else {
                m_errorMessage = QStringLiteral("Microphone permission was denied.");
                emit errorMessageChanged();
            }
        });
        return;
    case Qt::PermissionStatus::Denied:
        m_errorMessage = QStringLiteral("Enable microphone access in system settings to record.");
        emit errorMessageChanged();
        return;
    case Qt::PermissionStatus::Granted:
        break;
    }
#endif

    m_markers.clear();
    emit markersChanged();
    m_discardRequested = false;
    m_currentOutputPath = buildOutputFilePath();
    m_recorder.setOutputLocation(QUrl::fromLocalFile(m_currentOutputPath));
    m_recorder.record();
    m_meterTimer.start();
}

void AudioRecorderBackend::pauseRecording()
{
    if (isRecording())
        m_recorder.pause();
}

void AudioRecorderBackend::resumeRecording()
{
    if (isPaused())
        m_recorder.record();
}

void AudioRecorderBackend::stopAndSave()
{
    if (isRecording() || isPaused()) {
        m_discardRequested = false;
        m_recorder.stop();
    }
}

void AudioRecorderBackend::discardRecording()
{
    if (isRecording() || isPaused()) {
        m_discardRequested = true;
        m_recorder.stop();
    }
}

void AudioRecorderBackend::addMarker(const QString &label)
{
    if (!isRecording() && !isPaused())
        return;
    QVariantMap entry;
    entry.insert(QStringLiteral("timeMs"), m_elapsedMs);
    entry.insert(QStringLiteral("label"),
                 label.isEmpty() ? QStringLiteral("Marker %1").arg(m_markers.size() + 1) : label);
    m_markers.append(entry);
    emit markersChanged();
}

void AudioRecorderBackend::togglePlayback(const QString &filePath)
{
    if (m_activePlaybackPath == filePath && isPlaying()) {
        m_player.pause();
        return;
    }
    if (m_activePlaybackPath != filePath) {
        m_activePlaybackPath = filePath;
        m_player.setSource(QUrl::fromLocalFile(filePath));
    }
    m_player.setPlaybackRate(m_playbackRate);
    m_player.play();
    emit playbackChanged();
}

void AudioRecorderBackend::seekPlayback(qint64 positionMs)
{
    m_player.setPosition(qMax<qint64>(0, positionMs));
}

void AudioRecorderBackend::stopPlayback()
{
    m_player.stop();
    m_activePlaybackPath.clear();
    emit playbackChanged();
}

void AudioRecorderBackend::cyclePlaybackRate()
{
    if (m_playbackRate < 1.25)
        m_playbackRate = 1.5;
    else if (m_playbackRate < 1.75)
        m_playbackRate = 2.0;
    else
        m_playbackRate = 1.0;

    m_player.setPlaybackRate(m_playbackRate);
    emit playbackChanged();
}

void AudioRecorderBackend::renameRecording(const QString &filePath, const QString &newTitle)
{
    QFileInfo info(filePath);
    if (!info.exists() || newTitle.trimmed().isEmpty())
        return;
    const QString sanitized = newTitle.trimmed().replace(QStringLiteral("/"), QStringLiteral("-"));
    const QString targetPath = info.absolutePath() + QLatin1Char('/') + sanitized + QLatin1Char('.') + info.suffix();
    if (targetPath == filePath)
        return;
    if (QFile::rename(filePath, targetPath)) {
        const QString oldTranscript = filePath + QStringLiteral(".sona-transcript.txt");
        if (QFile::exists(oldTranscript)) {
            QFile::rename(oldTranscript, targetPath + QStringLiteral(".sona-transcript.txt"));
        }
        if (m_activePlaybackPath == filePath)
            stopPlayback();
        m_model->scanDirectory(m_storageDir);
    }
}

void AudioRecorderBackend::deleteRecording(const QString &filePath)
{
    if (m_activePlaybackPath == filePath)
        stopPlayback();
    QFile::remove(filePath + QStringLiteral(".sona-transcript.txt"));
    if (QFile::remove(filePath))
        m_model->scanDirectory(m_storageDir);
}

void AudioRecorderBackend::copyToClipboard(const QString &text)
{
    if (QClipboard *cb = QGuiApplication::clipboard()) {
        cb->setText(text);
    }
}

void AudioRecorderBackend::refreshLibrary()
{
    m_model->scanDirectory(m_storageDir);
}
`;

  const recordingModelHeader = `#pragma once

#include <QAbstractListModel>
#include <QDateTime>
#include <QSet>
#include <QVariantList>
#include <QVariantMap>
#include <QVector>

struct RecordingEntry {
    QString filePath;
    QString title;
    QString formatLabel;
    qint64 sizeBytes = 0;
    qint64 durationMs = 0;
    int sampleRate = 48000;
    QDateTime modifiedAt;
    bool starred = false;
    QVariantList peaks;
};

class RecordingModel : public QAbstractListModel
{
    Q_OBJECT
    Q_PROPERTY(int count READ rowCount NOTIFY countChanged)
    Q_PROPERTY(int totalCount READ totalCount NOTIFY statsChanged)
    Q_PROPERTY(qint64 totalDurationMs READ totalDurationMs NOTIFY statsChanged)
    Q_PROPERTY(qint64 totalSizeBytes READ totalSizeBytes NOTIFY statsChanged)
    Q_PROPERTY(QString searchQuery READ searchQuery WRITE setSearchQuery NOTIFY filterChanged)
    Q_PROPERTY(QString filterMode READ filterMode WRITE setFilterMode NOTIFY filterChanged)
    Q_PROPERTY(QString sortMode READ sortMode WRITE setSortMode NOTIFY filterChanged)

public:
    enum Roles {
        FilePathRole = Qt::UserRole + 1,
        TitleRole,
        FormatRole,
        SizeBytesRole,
        DurationMsRole,
        SampleRateRole,
        ModifiedTextRole,
        StarredRole,
        PeaksRole
    };

    explicit RecordingModel(QObject *parent = nullptr);

    int rowCount(const QModelIndex &parent = QModelIndex()) const override;
    QVariant data(const QModelIndex &index, int role = Qt::DisplayRole) const override;
    QHash<int, QByteArray> roleNames() const override;

    int totalCount() const { return static_cast<int>(m_allEntries.size()); }
    qint64 totalDurationMs() const { return m_totalDurationMs; }
    qint64 totalSizeBytes() const { return m_totalSizeBytes; }
    QString searchQuery() const { return m_searchQuery; }
    QString filterMode() const { return m_filterMode; }
    QString sortMode() const { return m_sortMode; }

    void setSearchQuery(const QString &query);
    void setFilterMode(const QString &mode);
    void setSortMode(const QString &mode);

    Q_INVOKABLE void scanDirectory(const QString &directoryPath);
    Q_INVOKABLE void toggleStar(const QString &filePath);
    Q_INVOKABLE QVariantMap entryByPath(const QString &filePath) const;

signals:
    void countChanged();
    void statsChanged();
    void filterChanged();

private:
    void rebuildFilteredEntries();
    void loadStarredState();
    void saveStarredState() const;
    static void analyzeAudioFile(RecordingEntry &entry);

    QString m_lastDir;
    QVector<RecordingEntry> m_allEntries;
    QVector<RecordingEntry> m_entries;
    QSet<QString> m_starredPaths;
    QString m_searchQuery;
    QString m_filterMode = QStringLiteral("all");
    QString m_sortMode = QStringLiteral("newest");
    qint64 m_totalDurationMs = 0;
    qint64 m_totalSizeBytes = 0;
};
`;

  const recordingModelCpp = `#include "RecordingModel.h"

#include <QDir>
#include <QFile>
#include <QFileInfoList>
#include <QSettings>
#include <QtEndian>
#include <QtMath>
#include <algorithm>

RecordingModel::RecordingModel(QObject *parent)
    : QAbstractListModel(parent)
{
    loadStarredState();
}

int RecordingModel::rowCount(const QModelIndex &parent) const
{
    return parent.isValid() ? 0 : static_cast<int>(m_entries.size());
}

QVariant RecordingModel::data(const QModelIndex &index, int role) const
{
    if (!index.isValid() || index.row() < 0 || index.row() >= m_entries.size())
        return {};

    const auto &entry = m_entries.at(index.row());
    switch (role) {
    case FilePathRole: return entry.filePath;
    case TitleRole: return entry.title;
    case FormatRole: return entry.formatLabel;
    case SizeBytesRole: return entry.sizeBytes;
    case DurationMsRole: return entry.durationMs;
    case SampleRateRole: return entry.sampleRate;
    case ModifiedTextRole: return entry.modifiedAt.toString(QStringLiteral("MMM d, HH:mm"));
    case StarredRole: return entry.starred;
    case PeaksRole: return entry.peaks;
    default: return {};
    }
}

QHash<int, QByteArray> RecordingModel::roleNames() const
{
    return {
        { FilePathRole, "filePath" },
        { TitleRole, "title" },
        { FormatRole, "formatLabel" },
        { SizeBytesRole, "sizeBytes" },
        { DurationMsRole, "durationMs" },
        { SampleRateRole, "sampleRate" },
        { ModifiedTextRole, "modifiedText" },
        { StarredRole, "starred" },
        { PeaksRole, "peaks" }
    };
}

void RecordingModel::setSearchQuery(const QString &query)
{
    if (m_searchQuery == query)
        return;
    m_searchQuery = query;
    emit filterChanged();
    rebuildFilteredEntries();
}

void RecordingModel::setFilterMode(const QString &mode)
{
    if (m_filterMode == mode)
        return;
    m_filterMode = mode;
    emit filterChanged();
    rebuildFilteredEntries();
}

void RecordingModel::setSortMode(const QString &mode)
{
    if (m_sortMode == mode)
        return;
    m_sortMode = mode;
    emit filterChanged();
    rebuildFilteredEntries();
}

void RecordingModel::loadStarredState()
{
    QSettings settings;
    const QStringList list = settings.value(QStringLiteral("library/starred")).toStringList();
    m_starredPaths = QSet<QString>(list.begin(), list.end());
}

void RecordingModel::saveStarredState() const
{
    QSettings settings;
    settings.setValue(QStringLiteral("library/starred"), QStringList(m_starredPaths.begin(), m_starredPaths.end()));
}

void RecordingModel::toggleStar(const QString &filePath)
{
    if (m_starredPaths.contains(filePath)) {
        m_starredPaths.remove(filePath);
    } else {
        m_starredPaths.insert(filePath);
    }
    saveStarredState();

    for (auto &item : m_allEntries) {
        if (item.filePath == filePath) {
            item.starred = m_starredPaths.contains(filePath);
            break;
        }
    }
    rebuildFilteredEntries();
}

QVariantMap RecordingModel::entryByPath(const QString &filePath) const
{
    for (const auto &entry : m_allEntries) {
        if (entry.filePath == filePath) {
            QVariantMap map;
            map.insert(QStringLiteral("filePath"), entry.filePath);
            map.insert(QStringLiteral("title"), entry.title);
            map.insert(QStringLiteral("formatLabel"), entry.formatLabel);
            map.insert(QStringLiteral("sizeBytes"), entry.sizeBytes);
            map.insert(QStringLiteral("durationMs"), entry.durationMs);
            map.insert(QStringLiteral("sampleRate"), entry.sampleRate);
            map.insert(QStringLiteral("modifiedText"), entry.modifiedAt.toString(QStringLiteral("MMM d, yyyy · HH:mm")));
            map.insert(QStringLiteral("starred"), entry.starred);
            map.insert(QStringLiteral("peaks"), entry.peaks);
            return map;
        }
    }
    return {};
}

void RecordingModel::analyzeAudioFile(RecordingEntry &entry)
{
    constexpr int kBarCount = 48;
    entry.peaks.clear();
    entry.peaks.reserve(kBarCount);

    bool parsedWav = false;
    if (entry.formatLabel == QStringLiteral("WAV")) {
        QFile file(entry.filePath);
        if (file.open(QIODevice::ReadOnly)) {
            const QByteArray header = file.read(44);
            if (header.size() >= 44 && header.mid(0, 4) == "RIFF" && header.mid(8, 4) == "WAVE") {
                const quint16 channels = qMax<quint16>(1, qFromLittleEndian<quint16>(reinterpret_cast<const uchar *>(header.constData() + 22)));
                const quint32 sr = qFromLittleEndian<quint32>(reinterpret_cast<const uchar *>(header.constData() + 24));
                const quint16 bits = qFromLittleEndian<quint16>(reinterpret_cast<const uchar *>(header.constData() + 34));
                if (sr >= 8000 && sr <= 192000 && (bits == 16 || bits == 8)) {
                    entry.sampleRate = static_cast<int>(sr);
                    const qint64 dataBytes = qMax<qint64>(0, file.size() - 44);
                    const qint64 bytesPerSec = static_cast<qint64>(sr) * channels * (bits / 8);
                    if (bytesPerSec > 0) {
                        entry.durationMs = (dataBytes * 1000) / bytesPerSec;
                    }
                    if (bits == 16 && dataBytes >= 2) {
                        const qint64 totalSamples = dataBytes / 2;
                        const qint64 chunkSamples = qMax<qint64>(1, totalSamples / kBarCount);
                        for (int b = 0; b < kBarCount; ++b) {
                            const qint64 offset = 44 + b * chunkSamples * 2;
                            file.seek(offset);
                            const qint64 readLen = qMin<qint64>(chunkSamples * 2, 1024);
                            const QByteArray slice = file.read(readLen);
                            qreal peak = 0.08;
                            const int n = slice.size() / 2;
                            for (int i = 0; i < n; ++i) {
                                const qint16 s = qFromLittleEndian<qint16>(reinterpret_cast<const uchar *>(slice.constData() + i * 2));
                                const qreal v = qAbs(static_cast<qreal>(s)) / 32768.0;
                                if (v > peak) peak = v;
                            }
                            entry.peaks.append(qBound(0.12, peak, 1.0));
                        }
                        parsedWav = true;
                    }
                }
            }
        }
    }

    if (!parsedWav) {
        entry.sampleRate = 48000;
        const qint64 estBytesPerSec = (entry.formatLabel == QStringLiteral("WAV")) ? 96000 : 12000;
        entry.durationMs = qMax<qint64>(1000, (entry.sizeBytes * 1000) / qMax<qint64>(1, estBytesPerSec));
        const size_t seed = qHash(entry.title);
        for (int i = 0; i < kBarCount; ++i) {
            const qreal phase = static_cast<qreal>(i) * 0.42 + static_cast<qreal>(seed % 19) * 0.3;
            const qreal v = 0.22 + 0.62 * qAbs(qSin(phase)) * (0.55 + 0.45 * qAbs(qCos(phase * 0.63)));
            entry.peaks.append(qBound(0.14, v, 0.96));
        }
    }
}

void RecordingModel::scanDirectory(const QString &directoryPath)
{
    m_lastDir = directoryPath;
    QDir dir(directoryPath);
    const QStringList filters {
        QStringLiteral("*.wav"),
        QStringLiteral("*.ogg"),
        QStringLiteral("*.m4a")
    };
    const QFileInfoList files = dir.entryInfoList(filters, QDir::Files, QDir::Time);

    m_allEntries.clear();
    m_allEntries.reserve(files.size());
    m_totalDurationMs = 0;
    m_totalSizeBytes = 0;

    for (const QFileInfo &fi : files) {
        RecordingEntry item;
        item.filePath = fi.absoluteFilePath();
        item.title = fi.completeBaseName();
        item.formatLabel = fi.suffix().toUpper();
        item.sizeBytes = fi.size();
        item.modifiedAt = fi.lastModified();
        item.starred = m_starredPaths.contains(item.filePath);
        analyzeAudioFile(item);
        m_totalDurationMs += item.durationMs;
        m_totalSizeBytes += item.sizeBytes;
        m_allEntries.append(item);
    }

    emit statsChanged();
    rebuildFilteredEntries();
}

void RecordingModel::rebuildFilteredEntries()
{
    QVector<RecordingEntry> filtered;
    const QString q = m_searchQuery.trimmed().toLower();

    for (const auto &item : m_allEntries) {
        if (m_filterMode == QStringLiteral("starred") && !item.starred)
            continue;
        if (!q.isEmpty()) {
            const bool matches = item.title.toLower().contains(q)
                || item.formatLabel.toLower().contains(q);
            if (!matches)
                continue;
        }
        filtered.append(item);
    }

    if (m_sortMode == QStringLiteral("longest")) {
        std::sort(filtered.begin(), filtered.end(), [](const RecordingEntry &a, const RecordingEntry &b) {
            return a.durationMs > b.durationMs;
        });
    } else if (m_sortMode == QStringLiteral("name")) {
        std::sort(filtered.begin(), filtered.end(), [](const RecordingEntry &a, const RecordingEntry &b) {
            return a.title.compare(b.title, Qt::CaseInsensitive) < 0;
        });
    } else {
        std::sort(filtered.begin(), filtered.end(), [](const RecordingEntry &a, const RecordingEntry &b) {
            return a.modifiedAt > b.modifiedAt;
        });
    }

    beginResetModel();
    m_entries = filtered;
    endResetModel();
    emit countChanged();
}
`;

  const whisperHeader = `#pragma once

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
`;

  const whisperCpp = `#include "WhisperTranscriber.h"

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
                resultText = lines.join(QLatin1Char('\\n'));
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
        stream << "model:" << modelId << "\\n" << resultText;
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
`;

  return {
    cmakeLists,
    mainCpp,
    backendHeader,
    backendCpp,
    recordingModelHeader,
    recordingModelCpp,
    whisperHeader,
    whisperCpp,
  };
}
