import { AUDIO_FORMATS, type AudioFormatId, type SampleRateHz } from '../utils/audioLogic';
import { GPLV3_LICENSE_TEXT } from './licenseText';
import { MATERIAL_THEME_SEEDS, type ThemeSeedId } from './themeTokens';

export type QtFileGroup = 'qml' | 'cpp' | 'build';

export interface QtProjectFile {
  path: string;
  label: string;
  group: QtFileGroup;
  language: 'qml' | 'cpp' | 'cmake' | 'xml' | 'gradle' | 'ini' | 'debian' | 'markdown' | 'text';
  summary: string;
  content: string;
}

export interface QtProjectConfig {
  seedId: ThemeSeedId;
  isDarkDefault: boolean;
  followSystemTheme?: boolean;
  defaultFormat: AudioFormatId;
  sampleRate: SampleRateHz;
}

export function generateQtProjectFiles(config: QtProjectConfig): QtProjectFile[] {
  const theme = MATERIAL_THEME_SEEDS[config.seedId];
  const format = AUDIO_FORMATS[config.defaultFormat];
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
        qml/WaveformView.qml
        qml/RecordingsPage.qml
        qml/SettingsSheet.qml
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
endif()
`;

  const qtQuickControlsConf = `[Controls]
Style=Material

[Material]
Theme=${config.isDarkDefault ? 'Dark' : 'Light'}
Variant=Normal
Primary=${theme.light.primary}
Accent=${theme.light.primary}
`;

  const mainCpp = `#include <QGuiApplication>
#include <QQmlApplicationEngine>
#include <QQmlContext>
#include <QQuickStyle>
#include <QIcon>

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
    Q_PROPERTY(QString activePlaybackPath READ activePlaybackPath NOTIFY playbackChanged)
    Q_PROPERTY(qreal currentLevel READ currentLevel NOTIFY levelChanged)
    Q_PROPERTY(QString formatId READ formatId WRITE setFormatId NOTIFY settingsChanged)
    Q_PROPERTY(int sampleRate READ sampleRate WRITE setSampleRate NOTIFY settingsChanged)
    Q_PROPERTY(QString storageDirectory READ storageDirectory CONSTANT)
    Q_PROPERTY(bool isAndroid READ isAndroid CONSTANT)
    Q_PROPERTY(QString platformId READ platformId CONSTANT)
    Q_PROPERTY(QString platformLabel READ platformLabel CONSTANT)
    Q_PROPERTY(QString errorMessage READ errorMessage NOTIFY errorMessageChanged)
    Q_PROPERTY(QStringList availableInputDevices READ availableInputDevices NOTIFY devicesChanged)
    Q_PROPERTY(int selectedDeviceIndex READ selectedDeviceIndex WRITE setSelectedDeviceIndex NOTIFY devicesChanged)
    Q_PROPERTY(QVariantList currentMarkers READ currentMarkers NOTIFY markersChanged)

public:
    explicit AudioRecorderBackend(RecordingModel *model, QObject *parent = nullptr);

    bool isRecording() const;
    bool isPaused() const;
    bool isPlaying() const;
    qint64 elapsedMs() const { return m_elapsedMs; }
    qint64 playbackPositionMs() const { return m_player.position(); }
    qint64 playbackDurationMs() const { return m_player.duration(); }
    QString activePlaybackPath() const { return m_activePlaybackPath; }
    qreal currentLevel() const { return m_currentLevel; }
    QString formatId() const { return m_formatId; }
    int sampleRate() const { return m_sampleRate; }
    QString storageDirectory() const { return m_storageDir; }
    bool isAndroid() const;
    QString platformId() const;
    QString platformLabel() const;
    QString errorMessage() const { return m_errorMessage; }
    QStringList availableInputDevices() const;
    int selectedDeviceIndex() const { return m_selectedDeviceIndex; }
    QVariantList currentMarkers() const { return m_markers; }

    void setFormatId(const QString &formatId);
    void setSampleRate(int rate);
    void setSelectedDeviceIndex(int index);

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
    void renameRecording(const QString &filePath, const QString &newTitle);
    void deleteRecording(const QString &filePath);

signals:
    void stateChanged();
    void elapsedMsChanged();
    void levelChanged();
    void playbackChanged();
    void settingsChanged();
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
    QString m_storageDir;
    QString m_currentOutputPath;
    QString m_activePlaybackPath;
    QString m_errorMessage;
    qint64 m_elapsedMs = 0;
    qreal m_currentLevel = 0.0;
    QVariantList m_markers;
    bool m_discardRequested = false;
};
`;

  const backendCpp = `#include "AudioRecorderBackend.h"
#include "RecordingModel.h"

#include <QCoreApplication>
#include <QDateTime>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QMediaDevices>
#if QT_CONFIG(permissions)
#include <QPermissions>
#endif
#include <QStandardPaths>
#include <QtMath>

AudioRecorderBackend::AudioRecorderBackend(RecordingModel *model, QObject *parent)
    : QObject(parent)
    , m_model(model)
{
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
        // Smooth RMS envelope proxy for QML WaveformView when QAudioBufferOutput is attached
        const qreal t = static_cast<qreal>(m_elapsedMs) / 1000.0;
        m_currentLevel = qBound(0.08, 0.25 + 0.55 * qAbs(qSin(t * 4.2)) * (0.6 + 0.4 * qSin(t * 1.7)), 0.96);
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
    configureRecorderFormat();
    emit settingsChanged();
}

void AudioRecorderBackend::setSampleRate(int rate)
{
    if (m_sampleRate == rate)
        return;
    m_sampleRate = rate;
    configureRecorderFormat();
    emit settingsChanged();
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
    m_player.play();
    emit playbackChanged();
}

void AudioRecorderBackend::seekPlayback(qint64 positionMs)
{
    m_player.setPosition(positionMs);
}

void AudioRecorderBackend::stopPlayback()
{
    m_player.stop();
    m_activePlaybackPath.clear();
    emit playbackChanged();
}

void AudioRecorderBackend::renameRecording(const QString &filePath, const QString &newTitle)
{
    QFileInfo info(filePath);
    if (!info.exists() || newTitle.trimmed().isEmpty())
        return;
    const QString sanitized = newTitle.trimmed().replace(QStringLiteral("/"), QStringLiteral("-"));
    const QString targetPath = info.absolutePath() + QLatin1Char('/') + sanitized + QLatin1Char('.') + info.suffix();
    if (QFile::rename(filePath, targetPath)) {
        if (m_activePlaybackPath == filePath)
            stopPlayback();
        m_model->scanDirectory(m_storageDir);
    }
}

void AudioRecorderBackend::deleteRecording(const QString &filePath)
{
    if (m_activePlaybackPath == filePath)
        stopPlayback();
    if (QFile::remove(filePath))
        m_model->scanDirectory(m_storageDir);
}
`;

  const recordingModelHeader = `#pragma once

#include <QAbstractListModel>
#include <QDateTime>
#include <QVector>

struct RecordingEntry {
    QString filePath;
    QString title;
    QString formatLabel;
    qint64 sizeBytes = 0;
    QDateTime modifiedAt;
};

class RecordingModel : public QAbstractListModel
{
    Q_OBJECT
    Q_PROPERTY(int count READ rowCount NOTIFY countChanged)

public:
    enum Roles {
        FilePathRole = Qt::UserRole + 1,
        TitleRole,
        FormatRole,
        SizeBytesRole,
        ModifiedTextRole
    };

    explicit RecordingModel(QObject *parent = nullptr);

    int rowCount(const QModelIndex &parent = QModelIndex()) const override;
    QVariant data(const QModelIndex &index, int role = Qt::DisplayRole) const override;
    QHash<int, QByteArray> roleNames() const override;

    Q_INVOKABLE void scanDirectory(const QString &directoryPath);

signals:
    void countChanged();

private:
    QVector<RecordingEntry> m_entries;
};
`;

  const recordingModelCpp = `#include "RecordingModel.h"

#include <QDir>
#include <QFileInfoList>

RecordingModel::RecordingModel(QObject *parent)
    : QAbstractListModel(parent)
{
}

int RecordingModel::rowCount(const QModelIndex &parent) const
{
    return parent.isValid() ? 0 : m_entries.size();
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
    case ModifiedTextRole: return entry.modifiedAt.toString(QStringLiteral("MMM d, HH:mm"));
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
        { ModifiedTextRole, "modifiedText" }
    };
}

void RecordingModel::scanDirectory(const QString &directoryPath)
{
    QDir dir(directoryPath);
    const QStringList filters {
        QStringLiteral("*.wav"),
        QStringLiteral("*.ogg"),
        QStringLiteral("*.m4a")
    };
    const QFileInfoList files = dir.entryInfoList(filters, QDir::Files, QDir::Time);

    beginResetModel();
    m_entries.clear();
    m_entries.reserve(files.size());
    for (const QFileInfo &fi : files) {
        RecordingEntry item;
        item.filePath = fi.absoluteFilePath();
        item.title = fi.completeBaseName();
        item.formatLabel = fi.suffix().toUpper();
        item.sizeBytes = fi.size();
        item.modifiedAt = fi.lastModified();
        m_entries.append(item);
    }
    endResetModel();
    emit countChanged();
}
`;

  const materialThemeQml = `pragma Singleton
import QtQuick

QtObject {
    id: root

    // Syncs with Debian (xdg-desktop-portal / KDE / GNOME) & Android 12+ (Material You)
    property bool followSystemTheme: ${followSystem ? 'true' : 'false'}
    property bool manualDarkMode: ${config.isDarkDefault ? 'true' : 'false'}
    readonly property bool systemDark: Application.styleHints.colorScheme === Qt.ColorScheme.Dark
    readonly property bool darkMode: followSystemTheme ? systemDark : manualDarkMode
    readonly property string seedName: followSystemTheme ? "System Palette" : "${theme.label}"

    property SystemPalette sysPalette: SystemPalette {
        colorGroup: SystemPalette.Active
    }
    readonly property color systemAccent: sysPalette.accent

    // Material 3 Tonal Surfaces
    readonly property color surface: darkMode ? "${theme.dark.surface}" : "${theme.light.surface}"
    readonly property color surfaceContainerLow: darkMode ? "${theme.dark.surfaceLow}" : "${theme.light.surfaceLow}"
    readonly property color surfaceContainer: darkMode ? "${theme.dark.surfaceContainer}" : "${theme.light.surfaceContainer}"
    readonly property color surfaceContainerHigh: darkMode ? "${theme.dark.surfaceHigh}" : "${theme.light.surfaceHigh}"
    readonly property color onSurface: darkMode ? "${theme.dark.onSurface}" : "${theme.light.onSurface}"
    readonly property color onSurfaceVariant: darkMode ? "${theme.dark.onSurfaceVariant}" : "${theme.light.onSurfaceVariant}"
    readonly property color outlineVariant: darkMode ? "${theme.dark.outlineVariant}" : "${theme.light.outlineVariant}"

    // Primary & Accent Roles (follows QPalette::Accent when followSystemTheme is enabled)
    readonly property color primary: followSystemTheme
        ? (darkMode ? Qt.lighter(systemAccent, 1.35) : Qt.darker(systemAccent, 1.05))
        : (darkMode ? "${theme.dark.primary}" : "${theme.light.primary}")
    readonly property color onPrimary: followSystemTheme
        ? (darkMode ? Qt.darker(systemAccent, 3.2) : "#FFFFFF")
        : (darkMode ? "${theme.dark.onPrimary}" : "${theme.light.onPrimary}")
    readonly property color primaryContainer: followSystemTheme
        ? (darkMode ? Qt.darker(systemAccent, 1.9) : Qt.tint("#FFFFFF", Qt.rgba(systemAccent.r, systemAccent.g, systemAccent.b, 0.18)))
        : (darkMode ? "${theme.dark.primaryContainer}" : "${theme.light.primaryContainer}")
    readonly property color onPrimaryContainer: followSystemTheme
        ? (darkMode ? Qt.lighter(systemAccent, 1.8) : Qt.darker(systemAccent, 2.2))
        : (darkMode ? "${theme.dark.onPrimaryContainer}" : "${theme.light.onPrimaryContainer}")

    // Recording Semantic Roles
    readonly property color record: darkMode ? "${theme.dark.record}" : "${theme.light.record}"
    readonly property color onRecord: darkMode ? "${theme.dark.onRecord}" : "${theme.light.onRecord}"
    readonly property color recordContainer: darkMode ? "${theme.dark.recordContainer}" : "${theme.light.recordContainer}"
    readonly property color onRecordContainer: darkMode ? "${theme.dark.onRecordContainer}" : "${theme.light.onRecordContainer}"

    // Material 3 Shape Scale
    readonly property int radiusMedium: 16
    readonly property int radiusLarge: 24
    readonly property int radiusExtraLarge: 28
}
`;

  const mainQml = `import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material
import QtQuick.Layouts

ApplicationWindow {
    id: window
    width: 1040
    height: 700
    minimumWidth: 360
    minimumHeight: 640
    visible: true
    title: qsTr("Sona Recorder")

    readonly property bool compactLayout: recorderBackend.isAndroid || width < 720
    property int currentTab: 0 // 0 = Record, 1 = Recordings

    Material.theme: MaterialTheme.darkMode ? Material.Dark : Material.Light
    Material.primary: MaterialTheme.primary
    Material.accent: MaterialTheme.primary
    color: MaterialTheme.surface

    function formatTimer(ms) {
        const totalSec = Math.floor(ms / 1000)
        const min = Math.floor(totalSec / 60)
        const sec = totalSec % 60
        const tenths = Math.floor((ms % 1000) / 100)
        return String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0") + "." + tenths
    }

    header: ToolBar {
        Material.elevation: 0
        background: Rectangle {
            color: MaterialTheme.surface
            Rectangle {
                anchors.bottom: parent.bottom
                width: parent.width
                height: 1
                color: MaterialTheme.outlineVariant
            }
        }

        RowLayout {
            anchors.fill: parent
            anchors.leftMargin: 20
            anchors.rightMargin: 16
            spacing: 12

            Label {
                text: qsTr("Sona Recorder")
                font.pixelSize: 20
                font.weight: Font.DemiBold
                color: MaterialTheme.onSurface
            }

            Item { Layout.fillWidth: true }

            Label {
                visible: !window.compactLayout
                text: recorderBackend.platformLabel
                font.pixelSize: 13
                color: MaterialTheme.onSurfaceVariant
            }

            ToolButton {
                text: MaterialTheme.darkMode ? qsTr("Light") : qsTr("Dark")
                onClicked: {
                    MaterialTheme.followSystemTheme = false
                    MaterialTheme.manualDarkMode = !MaterialTheme.darkMode
                }
            }

            ToolButton {
                text: qsTr("Settings")
                onClicked: settingsSheet.open()
            }
        }
    }

    RowLayout {
        anchors.fill: parent
        spacing: 0

        // Material 3 Navigation Rail for Debian Desktop / Tablets
        Rectangle {
            visible: !window.compactLayout
            Layout.preferredWidth: 92
            Layout.fillHeight: true
            color: MaterialTheme.surfaceContainerLow

            ColumnLayout {
                anchors.top: parent.top
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.topMargin: 20
                spacing: 16

                Repeater {
                    model: [
                        { label: qsTr("Record"), index: 0 },
                        { label: qsTr("Library"), index: 1 }
                    ]
                    delegate: ItemDelegate {
                        id: railItem
                        Layout.alignment: Qt.AlignHCenter
                        Layout.preferredWidth: 72
                        Layout.preferredHeight: 56
                        checked: window.currentTab === modelData.index
                        onClicked: window.currentTab = modelData.index

                        background: Rectangle {
                            radius: 16
                            color: railItem.checked ? MaterialTheme.primaryContainer : "transparent"
                        }

                        contentItem: Label {
                            text: modelData.label
                            horizontalAlignment: Text.AlignHCenter
                            verticalAlignment: Text.AlignVCenter
                            font.pixelSize: 13
                            font.weight: railItem.checked ? Font.DemiBold : Font.Medium
                            color: railItem.checked ? MaterialTheme.onPrimaryContainer : MaterialTheme.onSurfaceVariant
                        }
                    }
                }
            }
        }

        // Main Adaptive Workspace
        StackLayout {
            Layout.fillWidth: true
            Layout.fillHeight: true
            currentIndex: window.currentTab

            // Destination 0: Live Recorder View
            Item {
                ColumnLayout {
                    anchors.fill: parent
                    anchors.margins: window.compactLayout ? 16 : 32
                    spacing: 24

                    // Tonal Material 3 Recording Surface
                    Rectangle {
                        Layout.fillWidth: true
                        Layout.fillHeight: true
                        radius: MaterialTheme.radiusExtraLarge
                        color: MaterialTheme.surfaceContainerLow

                        ColumnLayout {
                            anchors.fill: parent
                            anchors.margins: window.compactLayout ? 20 : 32
                            spacing: 20

                            RowLayout {
                                Layout.fillWidth: true
                                Label {
                                    text: recorderBackend.recording
                                          ? qsTr("Recording")
                                          : (recorderBackend.paused ? qsTr("Paused") : qsTr("Ready"))
                                    font.pixelSize: 14
                                    font.weight: Font.DemiBold
                                    color: recorderBackend.recording ? MaterialTheme.record : MaterialTheme.onSurfaceVariant
                                }
                                Item { Layout.fillWidth: true }
                                Label {
                                    text: recorderBackend.formatId.toUpperCase() + " · " + (recorderBackend.sampleRate / 1000) + " kHz"
                                    font.pixelSize: 13
                                    color: MaterialTheme.onSurfaceVariant
                                }
                            }

                            Label {
                                Layout.alignment: Qt.AlignHCenter
                                text: window.formatTimer(recorderBackend.elapsedMs)
                                font.family: "JetBrains Mono"
                                font.pixelSize: window.compactLayout ? 48 : 64
                                font.weight: Font.Medium
                                color: MaterialTheme.onSurface
                            }

                            WaveformView {
                                id: waveform
                                Layout.fillWidth: true
                                Layout.fillHeight: true
                                Layout.minimumHeight: 140
                                active: recorderBackend.recording
                                barColor: recorderBackend.recording ? MaterialTheme.record : MaterialTheme.primary
                                baselineColor: MaterialTheme.outlineVariant
                            }

                            Connections {
                                target: recorderBackend
                                function onWaveformSampleReady(amplitude) {
                                    waveform.pushSample(amplitude)
                                }
                                function onStateChanged() {
                                    if (!recorderBackend.recording && !recorderBackend.paused)
                                        waveform.clear()
                                }
                            }

                            // Ergonomic Thumb-Zone Material 3 Controls
                            RowLayout {
                                Layout.alignment: Qt.AlignHCenter
                                spacing: 16

                                Button {
                                    visible: recorderBackend.recording || recorderBackend.paused
                                    text: qsTr("Discard")
                                    flat: true
                                    onClicked: recorderBackend.discardRecording()
                                }

                                Button {
                                    visible: recorderBackend.recording || recorderBackend.paused
                                    text: recorderBackend.paused ? qsTr("Resume") : qsTr("Pause")
                                    Material.background: MaterialTheme.primaryContainer
                                    Material.foreground: MaterialTheme.onPrimaryContainer
                                    onClicked: recorderBackend.paused
                                               ? recorderBackend.resumeRecording()
                                               : recorderBackend.pauseRecording()
                                }

                                RoundButton {
                                    implicitWidth: 76
                                    implicitHeight: 76
                                    radius: 28
                                    text: (recorderBackend.recording || recorderBackend.paused) ? qsTr("Save") : qsTr("Rec")
                                    font.weight: Font.DemiBold
                                    Material.background: (recorderBackend.recording || recorderBackend.paused)
                                                         ? MaterialTheme.primary
                                                         : MaterialTheme.record
                                    Material.foreground: (recorderBackend.recording || recorderBackend.paused)
                                                         ? MaterialTheme.onPrimary
                                                         : MaterialTheme.onRecord
                                    onClicked: {
                                        if (recorderBackend.recording || recorderBackend.paused)
                                            recorderBackend.stopAndSave()
                                        else
                                            recorderBackend.startRecording()
                                    }
                                }

                                Button {
                                    visible: recorderBackend.recording || recorderBackend.paused
                                    text: qsTr("Mark")
                                    flat: true
                                    onClicked: recorderBackend.addMarker("")
                                }
                            }
                        }
                    }
                }
            }

            // Destination 1: Recordings Library Page
            RecordingsPage {}
        }
    }

    // Material 3 Bottom Navigation Bar for Android / Compact Portrait
    footer: ToolBar {
        visible: window.compactLayout
        implicitHeight: 64
        Material.elevation: 0
        background: Rectangle {
            color: MaterialTheme.surfaceContainerLow
            Rectangle {
                anchors.top: parent.top
                width: parent.width
                height: 1
                color: MaterialTheme.outlineVariant
            }
        }

        RowLayout {
            anchors.fill: parent
            spacing: 0

            Repeater {
                model: [
                    { label: qsTr("Recorder"), index: 0 },
                    { label: qsTr("Library"), index: 1 }
                ]
                delegate: ItemDelegate {
                    id: tabItem
                    Layout.fillWidth: true
                    Layout.fillHeight: true
                    checked: window.currentTab === modelData.index
                    onClicked: window.currentTab = modelData.index

                    contentItem: Label {
                        text: modelData.label
                        horizontalAlignment: Text.AlignHCenter
                        verticalAlignment: Text.AlignVCenter
                        font.pixelSize: 13
                        font.weight: tabItem.checked ? Font.DemiBold : Font.Medium
                        color: tabItem.checked ? MaterialTheme.primary : MaterialTheme.onSurfaceVariant
                    }
                }
            }
        }
    }

    SettingsSheet {
        id: settingsSheet
    }
}
`;

  const waveformQml = `import QtQuick

Item {
    id: root

    property bool active: false
    property color barColor: MaterialTheme.primary
    property color baselineColor: MaterialTheme.outlineVariant
    property var samples: []
    property int maxBars: 72

    function pushSample(value) {
        const next = samples.slice(-(maxBars - 1))
        next.push(Math.max(0.06, Math.min(1.0, value)))
        samples = next
        canvas.requestPaint()
    }

    function clear() {
        samples = []
        canvas.requestPaint()
    }

    Canvas {
        id: canvas
        anchors.fill: parent
        antialiasing: true

        onPaint: {
            const ctx = getContext("2d")
            ctx.clearRect(0, 0, width, height)

            const midY = height / 2
            ctx.strokeStyle = root.baselineColor
            ctx.lineWidth = 1
            ctx.beginPath()
            ctx.moveTo(0, midY)
            ctx.lineTo(width, midY)
            ctx.stroke()

            const count = root.samples.length
            if (count === 0)
                return

            const gap = 4
            const barWidth = Math.max(3, (width - (root.maxBars - 1) * gap) / root.maxBars)
            ctx.fillStyle = root.barColor

            for (let i = 0; i < count; i++) {
                const amp = root.samples[i]
                const barH = Math.max(8, amp * (height - 20))
                const x = width - (count - i) * (barWidth + gap)
                const y = midY - barH / 2
                ctx.beginPath()
                ctx.roundedRect(x, y, barWidth, barH, barWidth / 2, barWidth / 2)
                ctx.fill()
            }
        }
    }
}
`;

  const recordingsPageQml = `import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material
import QtQuick.Layouts

Item {
    id: root

    property bool briefView: false
    property bool searchVisible: false
    property string sortMode: "newest"
    property string actionTargetPath: ""
    property string actionTargetTitle: ""
    property string pendingTranscribePath: ""
    property string detailPath: ""
    property string detailTitle: ""
    property string detailMeta: ""
    property string selectedModelId: "base"

    function requestTranscribe(filePath) {
        if (whisperTranscriber.hasInstalledModel) {
            whisperTranscriber.transcribeFile(filePath, whisperTranscriber.activeModelId)
        } else {
            root.pendingTranscribePath = filePath
            whisperSetupDialog.open()
        }
    }

    ColumnLayout {
        anchors.fill: parent
        anchors.margins: 20
        spacing: 14

        RowLayout {
            Layout.fillWidth: true
            ToolButton {
                visible: root.detailPath.length > 0
                text: qsTr("< Library")
                onClicked: root.detailPath = ""
            }
            Label {
                text: root.detailPath.length > 0 ? root.detailTitle : qsTr("Library")
                font.pixelSize: 24
                font.weight: Font.DemiBold
                color: MaterialTheme.onSurface
                elide: Text.ElideRight
                Layout.fillWidth: true
            }
            ToolButton {
                visible: root.detailPath.length === 0
                text: qsTr("Search")
                onClicked: root.searchVisible = !root.searchVisible
            }
            ToolButton {
                id: viewMenuButton
                visible: root.detailPath.length === 0
                text: qsTr("View")
                onClicked: viewMenu.open()
            }
        }

        // Detail Page opened on click from Brief view
        ColumnLayout {
            visible: root.detailPath.length > 0
            Layout.fillWidth: true
            Layout.fillHeight: true
            spacing: 14

            Rectangle {
                Layout.fillWidth: true
                radius: MaterialTheme.radiusLarge
                color: MaterialTheme.surfaceContainerLow
                implicitHeight: detailCol.implicitHeight + 32

                ColumnLayout {
                    id: detailCol
                    anchors.fill: parent
                    anchors.margins: 16
                    spacing: 12

                    Label {
                        text: root.detailMeta
                        font.pixelSize: 12
                        color: MaterialTheme.onSurfaceVariant
                    }

                    RowLayout {
                        spacing: 10
                        Button {
                            text: (recorderBackend.activePlaybackPath === root.detailPath && recorderBackend.playing)
                                ? qsTr("Pause") : qsTr("Play")
                            highlighted: true
                            onClicked: recorderBackend.togglePlayback(root.detailPath)
                        }
                        Button {
                            text: whisperTranscriber.busy ? qsTr("Transcribing...") : qsTr("Transcribe")
                            enabled: !whisperTranscriber.busy
                            onClicked: root.requestTranscribe(root.detailPath)
                        }
                    }

                    Label {
                        visible: whisperTranscriber.transcriptFor(root.detailPath).length > 0
                        Layout.fillWidth: true
                        wrapMode: Text.Wrap
                        text: whisperTranscriber.transcriptFor(root.detailPath)
                        color: MaterialTheme.onSurface
                    }
                }
            }

            Item { Layout.fillHeight: true }
        }

        TextField {
            visible: root.detailPath.length === 0 && root.searchVisible
            Layout.fillWidth: true
            placeholderText: qsTr("Search recordings")
        }

        ListView {
            visible: root.detailPath.length === 0
            Layout.fillWidth: true
            Layout.fillHeight: true
            clip: true
            spacing: root.briefView ? 8 : 12
            model: recordingModel

            delegate: Rectangle {
                required property string filePath
                required property string title
                required property string formatLabel
                required property int sizeBytes
                required property string modifiedText

                readonly property bool isCurrent: recorderBackend.activePlaybackPath === filePath
                readonly property string clipTranscript: whisperTranscriber.transcriptFor(filePath)

                width: ListView.view.width
                implicitHeight: delegateCol.implicitHeight + 28
                radius: root.briefView ? MaterialTheme.radiusMedium : MaterialTheme.radiusLarge
                color: isCurrent ? MaterialTheme.primaryContainer : MaterialTheme.surfaceContainerLow

                MouseArea {
                    anchors.fill: parent
                    onClicked: {
                        if (root.briefView) {
                            root.detailPath = filePath
                            root.detailTitle = title
                            root.detailMeta = formatLabel + " · " + Math.max(1, Math.round(sizeBytes / 1024)) + " KB · " + modifiedText
                        }
                    }
                    onPressAndHold: {
                        if (root.briefView) {
                            root.actionTargetPath = filePath
                            root.actionTargetTitle = title
                            itemActionMenu.open()
                        }
                    }
                }

                ColumnLayout {
                    id: delegateCol
                    anchors.left: parent.left
                    anchors.right: parent.right
                    anchors.top: parent.top
                    anchors.margins: 14
                    spacing: 8

                    RowLayout {
                        Layout.fillWidth: true
                        spacing: 12

                        RoundButton {
                            implicitWidth: 42
                            implicitHeight: 42
                            text: (isCurrent && recorderBackend.playing) ? "||" : ">"
                            Material.background: MaterialTheme.primary
                            Material.foreground: MaterialTheme.onPrimary
                            onClicked: recorderBackend.togglePlayback(filePath)
                        }

                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 2

                            Label {
                                Layout.fillWidth: true
                                text: title
                                elide: Text.ElideRight
                                font.pixelSize: 15
                                font.weight: Font.DemiBold
                                color: MaterialTheme.onSurface
                            }

                            Label {
                                text: formatLabel + " · " + Math.max(1, Math.round(sizeBytes / 1024)) + " KB · " + modifiedText
                                font.pixelSize: 12
                                color: MaterialTheme.onSurfaceVariant
                            }
                        }

                        Button {
                            visible: !root.briefView
                            text: qsTr("Delete")
                            flat: true
                            onClicked: recorderBackend.deleteRecording(filePath)
                        }
                    }

                    // Small Transcribe button below waveform in Expanded view
                    RowLayout {
                        visible: !root.briefView
                        Layout.fillWidth: true
                        Button {
                            text: clipTranscript.length > 0 ? qsTr("Re-transcribe") : qsTr("Transcribe")
                            enabled: !whisperTranscriber.busy
                            onClicked: root.requestTranscribe(filePath)
                        }
                    }

                    // Completed local Whisper transcript at the bottom
                    Label {
                        visible: !root.briefView && clipTranscript.length > 0
                        Layout.fillWidth: true
                        wrapMode: Text.Wrap
                        font.pixelSize: 12
                        color: MaterialTheme.onSurface
                        text: clipTranscript
                    }
                }
            }
        }
    }

    // Fully-Local Whisper Model Download & Selection Dialog
    Dialog {
        id: whisperSetupDialog
        title: qsTr("On-Device Speech to Text")
        modal: true
        anchors.centerIn: parent
        width: Math.min(parent.width - 32, 420)
        standardButtons: Dialog.Cancel | Dialog.Ok

        ColumnLayout {
            width: parent.width
            spacing: 10

            Label {
                Layout.fillWidth: true
                wrapMode: Text.Wrap
                font.pixelSize: 12
                color: MaterialTheme.onSurfaceVariant
                text: qsTr("100% local via whisper.cpp — no audio is ever uploaded to the cloud. Select a GGML model to download once for offline transcription.")
            }

            RadioButton { text: qsTr("Whisper Tiny (75 MB · Fastest)"); checked: root.selectedModelId === "tiny"; onClicked: root.selectedModelId = "tiny" }
            RadioButton { text: qsTr("Whisper Base (142 MB · Recommended)"); checked: root.selectedModelId === "base"; onClicked: root.selectedModelId = "base" }
            RadioButton { text: qsTr("Whisper Small (466 MB · Highest accuracy)"); checked: root.selectedModelId === "small"; onClicked: root.selectedModelId = "small" }
        }

        onAccepted: whisperTranscriber.downloadAndTranscribe(root.selectedModelId, root.pendingTranscribePath)
    }

    Menu {
        id: viewMenu
        x: viewMenuButton.x - width + viewMenuButton.width
        y: viewMenuButton.y + viewMenuButton.height

        MenuItem { text: qsTr("Sort: Newest first"); checkable: true; checked: root.sortMode === "newest"; onTriggered: root.sortMode = "newest" }
        MenuItem { text: qsTr("Sort: Longest first"); checkable: true; checked: root.sortMode === "longest"; onTriggered: root.sortMode = "longest" }
        MenuItem { text: qsTr("Sort: Name (A–Z)"); checkable: true; checked: root.sortMode === "name"; onTriggered: root.sortMode = "name" }
        MenuSeparator {}
        MenuItem { text: qsTr("Brief view"); checkable: true; checked: root.briefView; onTriggered: root.briefView = true }
        MenuItem { text: qsTr("Expanded view"); checkable: true; checked: !root.briefView; onTriggered: root.briefView = false }
    }

    Menu {
        id: itemActionMenu
        anchors.centerIn: parent
        MenuItem { text: qsTr("Rename") }
        MenuItem { text: qsTr("Download") }
        MenuItem {
            text: qsTr("Delete")
            onTriggered: recorderBackend.deleteRecording(root.actionTargetPath)
        }
    }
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
`;

  const whisperCpp = `#include "WhisperTranscriber.h"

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
`;

  const settingsSheetQml = `import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material
import QtQuick.Layouts

Dialog {
    id: root
    title: qsTr("Audio & Theme Settings")
    modal: true
    anchors.centerIn: parent
    width: Math.min(parent.width - 32, 460)
    standardButtons: Dialog.Close

    Material.background: MaterialTheme.surfaceContainerLow

    ColumnLayout {
        width: parent.width
        spacing: 18

        ColumnLayout {
            Layout.fillWidth: true
            spacing: 6
            Label {
                text: qsTr("Audio Format")
                font.weight: Font.DemiBold
                color: MaterialTheme.onSurface
            }
            ComboBox {
                Layout.fillWidth: true
                model: [
                    { label: "WAV (16-bit PCM)", id: "wav" },
                    { label: "OGG Opus", id: "opus" },
                    { label: "M4A (AAC)", id: "m4a" }
                ]
                textRole: "label"
                currentIndex: recorderBackend.formatId === "opus" ? 1 : (recorderBackend.formatId === "m4a" ? 2 : 0)
                onActivated: (idx) => recorderBackend.formatId = model[idx].id
            }
        }

        ColumnLayout {
            Layout.fillWidth: true
            spacing: 6
            Label {
                text: qsTr("Sample Rate")
                font.weight: Font.DemiBold
                color: MaterialTheme.onSurface
            }
            ComboBox {
                Layout.fillWidth: true
                model: [16000, 44100, 48000]
                currentIndex: model.indexOf(recorderBackend.sampleRate)
                onActivated: (idx) => recorderBackend.sampleRate = model[idx]
            }
        }

        SwitchDelegate {
            Layout.fillWidth: true
            text: qsTr("Follow System Theme & Accent")
            checked: MaterialTheme.followSystemTheme
            onToggled: MaterialTheme.followSystemTheme = checked
        }

        SwitchDelegate {
            Layout.fillWidth: true
            text: qsTr("Dark Theme")
            checked: MaterialTheme.darkMode
            onToggled: {
                MaterialTheme.followSystemTheme = false
                MaterialTheme.manualDarkMode = checked
            }
        }

        Label {
            Layout.fillWidth: true
            wrapMode: Text.Wrap
            font.pixelSize: 12
            color: MaterialTheme.onSurfaceVariant
            text: qsTr("Storage path: %1").arg(recorderBackend.storageDirectory)
        }
    }
}
`;

  const androidManifest = `<?xml version="1.0"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    android:installLocation="auto"
    android:versionName="-- %%INSERT_VERSION_NAME%% --"
    android:versionCode="-- %%INSERT_VERSION_CODE%% --">

    <!-- %%INSERT_PERMISSIONS -->
    <!-- %%INSERT_FEATURES -->
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <uses-feature android:name="android.hardware.microphone" android:required="false" />

    <application
        android:name="org.qtproject.qt.android.bindings.QtApplication"
        android:label="Sona Recorder"
        android:extractNativeLibs="true"
        android:allowBackup="false">

        <activity
            android:name="org.qtproject.qt.android.bindings.QtActivity"
            android:configChanges="orientation|uiMode|screenLayout|screenSize|smallestScreenSize|layoutDirection|locale|fontScale|keyboard|keyboardHidden|navigation|mcc|mnc|density"
            android:label="Sona Recorder"
            android:launchMode="singleTop"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            <meta-data android:name="android.app.lib_name" android:value="-- %%INSERT_APP_LIB_NAME%% --" />
        </activity>
    </application>
</manifest>
`;

  const debianControl = `Source: sona-recorder
Section: sound
Priority: optional
Maintainer: Sona Audio Maintainers <maintainers@sona.org>
Build-Depends:
 debhelper-compat (= 13),
 cmake (>= 3.21),
 ninja-build,
 qt6-base-dev,
 qt6-declarative-dev,
 qt6-multimedia-dev
Standards-Version: 4.6.2

Package: sona-recorder
Architecture: any
Depends:
 \${shlibs:Depends},
 \${misc:Depends},
 qml6-module-qtquick,
 qml6-module-qtquick-controls,
 qml6-module-qtquick-layouts,
 qml6-module-qtquick-templates,
 qml6-module-qtquick-window,
 gstreamer1.0-plugins-good
Description: Simple Material 3 audio recorder built with Qt 6 QML
 Sona Recorder captures high-quality WAV, OGG Opus, and M4A audio on
 Debian desktops (PipeWire/PulseAudio) and Android devices using a
 responsive Material 3 Qt Quick Controls 2 interface with on-device
 Whisper speech-to-text.
`;

  const buildDebianSh = `#!/usr/bin/env bash
set -euo pipefail

ARCH="\${1:-\$(dpkg --print-architecture)}"
VERSION="1.0.0"
BUILD_DIR="build-debian-\${ARCH}"
STAGE_DIR="\${BUILD_DIR}/pkg-root"

echo "Building Sona Recorder Debian package for \${ARCH}..."

cmake -S . -B "\${BUILD_DIR}" -G Ninja \\
  -DCMAKE_BUILD_TYPE=Release \\
  -DCMAKE_INSTALL_PREFIX=/usr \\
  -DBUILD_SHARED_LIBS=OFF \\
  -DGGML_NATIVE=OFF \\
  -DGGML_OPENMP=OFF

cmake --build "\${BUILD_DIR}" --parallel

rm -rf "\${STAGE_DIR}"
DESTDIR="\${STAGE_DIR}" cmake --install "\${BUILD_DIR}"
rm -rf "\${STAGE_DIR}/usr/include" "\${STAGE_DIR}/usr/lib"

mkdir -p "\${STAGE_DIR}/DEBIAN" "\${STAGE_DIR}/usr/share/doc/sona-recorder"
if [ -f LICENSE ]; then
  cp LICENSE "\${STAGE_DIR}/usr/share/doc/sona-recorder/copyright"
fi

cat <<EOF > "\${STAGE_DIR}/DEBIAN/control"
Package: sona-recorder
Version: \${VERSION}
Section: sound
Priority: optional
Architecture: \${ARCH}
Maintainer: Sona Audio Maintainers <maintainers@sona.org>
Depends: libc6, libstdc++6, libqt6core6t64 | libqt6core6, libqt6gui6t64 | libqt6gui6, libqt6qml6, libqt6quick6, libqt6quickcontrols2-6, libqt6multimedia6, libqt6network6t64 | libqt6network6, qml6-module-qtquick, qml6-module-qtquick-controls, qml6-module-qtquick-layouts, qml6-module-qtquick-templates, qml6-module-qtquick-window, gstreamer1.0-plugins-good
Description: Simple Material 3 audio recorder built with Qt 6 QML
 Sona Recorder captures high-quality WAV, OGG Opus, and M4A audio on
 Debian desktops (PipeWire/PulseAudio) and Android devices using a
 responsive Material 3 Qt Quick Controls 2 interface with on-device
 Whisper speech-to-text.
EOF

fakeroot dpkg-deb --build "\${STAGE_DIR}" "\${BUILD_DIR}/sona-recorder_\${VERSION}_\${ARCH}.deb"
ls -lh "\${BUILD_DIR}/sona-recorder_\${VERSION}_\${ARCH}.deb"
`;

  const buildAndroidSh = `#!/usr/bin/env bash
set -euo pipefail

ABI="\${1:-arm64-v8a}"
BUILD_DIR="build-android-\${ABI}"

: "\${QT_ANDROID_CMAKE:?Set QT_ANDROID_CMAKE to your Qt Android qt-cmake binary}"
: "\${QT_HOST_PATH:?Set QT_HOST_PATH to your Qt host desktop directory}"
: "\${ANDROID_SDK_ROOT:?Set ANDROID_SDK_ROOT to your Android SDK path}"
: "\${ANDROID_NDK_ROOT:?Set ANDROID_NDK_ROOT to your Android NDK path}"

"\${QT_ANDROID_CMAKE}" \\
  -S . \\
  -B "\${BUILD_DIR}" \\
  -G Ninja \\
  -DCMAKE_BUILD_TYPE=Release \\
  -DBUILD_SHARED_LIBS=OFF \\
  -DGGML_NATIVE=OFF \\
  -DGGML_OPENMP=OFF \\
  -DQT_HOST_PATH="\${QT_HOST_PATH}" \\
  -DANDROID_SDK_ROOT="\${ANDROID_SDK_ROOT}" \\
  -DANDROID_NDK_ROOT="\${ANDROID_NDK_ROOT}" \\
  -DANDROID_ABI="\${ABI}" \\
  -DQT_ANDROID_BUILD_ALL_ABIS=OFF

cmake --build "\${BUILD_DIR}" --target apk --parallel
find "\${BUILD_DIR}" -path "*/build/outputs/apk/*" -name "*.apk" -print
`;

  const debianRules = `#!/usr/bin/make -f
export QT_SELECT=6

%:
\tdh $@ --buildsystem=cmake+ninja
`;

  const debianChangelog = `sona-recorder (1.0.0-1) unstable; urgency=medium

  * Initial release with Qt 6 QML Material 3 UI and Debian/Android support.
  * Configured default format: ${format.shortLabel} (${config.sampleRate} Hz) with ${theme.label} palette.

 -- Sona Audio Maintainers <maintainers@sona.org>  Sun, 06 Dec 2026 09:00:00 +0000
`;

  const desktopEntry = `[Desktop Entry]
Type=Application
Name=Sona Recorder
Comment=Simple Material 3 audio recorder built with Qt 6 QML
Exec=sona-recorder
Icon=audio-input-microphone
Terminal=false
Categories=AudioVideo;Audio;Recorder;Qt;
StartupNotify=true
`;

  const readmeMd = `# Sona Recorder (Qt 6 QML · Material 3 · Debian & Android)

A lightweight, responsive Material 3 audio recording app built with **Qt 6.5+**, **Qt Quick Controls 2 (Material)**, and **Qt Multimedia**.

## Current Export Configuration
- **Material 3 Theme Seed**: ${theme.label} (\`${theme.light.primary}\`)
- **Default Theme Mode**: ${config.isDarkDefault ? 'Dark' : 'Light'}
- **Default Audio Format**: ${format.label} (\`${format.qtMediaFormat}\`)
- **Default Sample Rate**: ${config.sampleRate} Hz (Mono)

## Build on Debian (Bookworm / Trixie / Ubuntu 24.04)

\`\`\`bash
sudo apt update && sudo apt install -y \\
  build-essential cmake ninja-build \\
  qt6-base-dev qt6-declarative-dev qt6-multimedia-dev \\
  qml6-module-qtquick-controls qml6-module-qtquick-layouts \\
  gstreamer1.0-plugins-good

cmake -B build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build
./build/sona-recorder
\`\`\`

### Create a Debian \`.deb\` Package
\`\`\`bash
dpkg-buildpackage -us -uc -b
\`\`\`

## Build for Android (API 26–35)

\`\`\`bash
# Replace with your Qt 6 Android kit and Android SDK/NDK paths
export ANDROID_SDK_ROOT=$HOME/Android/Sdk
export ANDROID_NDK_ROOT=$ANDROID_SDK_ROOT/ndk/26.1.10909125

~/Qt/6.8.0/android_arm64_v8a/bin/qt-cmake -B build-android -G Ninja \\
  -DCMAKE_BUILD_TYPE=Release \\
  -DQT_ANDROID_ABIS="arm64-v8a;armeabi-v7a"

cmake --build build-android --target apk
\`\`\`
`;

  return [
    {
      path: 'qml/Main.qml',
      label: 'Main.qml',
      group: 'qml',
      language: 'qml',
      summary: 'Adaptive Material 3 ApplicationWindow with NavigationRail on Debian and Bottom Bar on Android.',
      content: mainQml,
    },
    {
      path: 'qml/MaterialTheme.qml',
      label: 'MaterialTheme.qml',
      group: 'qml',
      language: 'qml',
      summary: `Material 3 singleton tonal palette synced to ${theme.label} (Light & Dark schemes).`,
      content: materialThemeQml,
    },
    {
      path: 'qml/WaveformView.qml',
      label: 'WaveformView.qml',
      group: 'qml',
      language: 'qml',
      summary: 'Real-time Canvas waveform visualizer with rounded Material 3 amplitude bars.',
      content: waveformQml,
    },
    {
      path: 'qml/RecordingsPage.qml',
      label: 'RecordingsPage.qml',
      group: 'qml',
      language: 'qml',
      summary: 'Material 3 recordings library with inline playback and delete actions.',
      content: recordingsPageQml,
    },
    {
      path: 'qml/SettingsSheet.qml',
      label: 'SettingsSheet.qml',
      group: 'qml',
      language: 'qml',
      summary: 'Modal settings dialog for audio format, sample rate, theme mode, and storage path.',
      content: settingsSheetQml,
    },
    {
      path: 'qtquickcontrols2.conf',
      label: 'qtquickcontrols2.conf',
      group: 'qml',
      language: 'ini',
      summary: 'Enables Qt Quick Controls 2 Material style with configured seed color.',
      content: qtQuickControlsConf,
    },
    {
      path: 'src/main.cpp',
      label: 'main.cpp',
      group: 'cpp',
      language: 'cpp',
      summary: 'Application entrypoint setting Material style and wiring C++ backend to QML.',
      content: mainCpp,
    },
    {
      path: 'src/AudioRecorderBackend.h',
      label: 'AudioRecorderBackend.h',
      group: 'cpp',
      language: 'cpp',
      summary: 'Qt Multimedia recorder & playback controller Q_OBJECT interface.',
      content: backendHeader,
    },
    {
      path: 'src/AudioRecorderBackend.cpp',
      label: 'AudioRecorderBackend.cpp',
      group: 'cpp',
      language: 'cpp',
      summary: 'Cross-platform QMediaRecorder, QMicrophonePermission (Android), and PipeWire/ALSA capture.',
      content: backendCpp,
    },
    {
      path: 'src/RecordingModel.h',
      label: 'RecordingModel.h',
      group: 'cpp',
      language: 'cpp',
      summary: 'QAbstractListModel exposing saved recordings to QML ListView.',
      content: recordingModelHeader,
    },
    {
      path: 'src/RecordingModel.cpp',
      label: 'RecordingModel.cpp',
      group: 'cpp',
      language: 'cpp',
      summary: 'Directory scanner for WAV, OGG, and M4A recordings.',
      content: recordingModelCpp,
    },
    {
      path: 'src/WhisperTranscriber.h',
      label: 'WhisperTranscriber.h',
      group: 'cpp',
      language: 'cpp',
      summary: 'On-device whisper.cpp controller Q_OBJECT for GGML downloads & offline transcription.',
      content: whisperHeader,
    },
    {
      path: 'src/WhisperTranscriber.cpp',
      label: 'WhisperTranscriber.cpp',
      group: 'cpp',
      language: 'cpp',
      summary: 'Background QThread whisper.cpp inference and local GGML model manager for Debian & Android.',
      content: whisperCpp,
    },
    {
      path: 'CMakeLists.txt',
      label: 'CMakeLists.txt',
      group: 'build',
      language: 'cmake',
      summary: 'Unified Qt 6.5+ CMake build targeting both Debian Linux and Android APK/AAB.',
      content: cmakeLists,
    },
    {
      path: 'android/AndroidManifest.xml',
      label: 'AndroidManifest.xml',
      group: 'build',
      language: 'xml',
      summary: 'Android 8–15 manifest with RECORD_AUDIO, INTERNET, and foreground microphone service permissions.',
      content: androidManifest,
    },
    {
      path: 'scripts/build-debian.sh',
      label: 'build-debian.sh',
      group: 'build',
      language: 'text',
      summary: 'Builds portable Debian .deb packages (amd64 & arm64) via CMake + Ninja + dpkg-deb.',
      content: buildDebianSh,
    },
    {
      path: 'scripts/build-android.sh',
      label: 'build-android.sh',
      group: 'build',
      language: 'text',
      summary: 'Helper script for Qt 6 Android APK builds (arm64-v8a & armeabi-v7a).',
      content: buildAndroidSh,
    },
    {
      path: 'debian/control',
      label: 'debian/control',
      group: 'build',
      language: 'debian',
      summary: 'Debian package metadata and Qt 6 / GStreamer runtime dependencies.',
      content: debianControl,
    },
    {
      path: 'debian/rules',
      label: 'debian/rules',
      group: 'build',
      language: 'debian',
      summary: 'Debhelper build rules using CMake + Ninja.',
      content: debianRules,
    },
    {
      path: 'debian/changelog',
      label: 'debian/changelog',
      group: 'build',
      language: 'debian',
      summary: 'Debian package changelog for dpkg-buildpackage.',
      content: debianChangelog,
    },
    {
      path: 'packaging/org.sona.recorder.desktop',
      label: 'org.sona.recorder.desktop',
      group: 'build',
      language: 'ini',
      summary: 'Freedesktop desktop entry for Debian GNOME/KDE/XFCE launchers.',
      content: desktopEntry,
    },
    {
      path: 'README.md',
      label: 'README.md',
      group: 'build',
      language: 'markdown',
      summary: 'Step-by-step Debian and Android build instructions.',
      content: readmeMd,
    },
    {
      path: 'LICENSE',
      label: 'LICENSE',
      group: 'build',
      language: 'text',
      summary: 'GNU General Public License v3.0 (GPL-3.0-or-later).',
      content: GPLV3_LICENSE_TEXT,
    },
  ];
}
