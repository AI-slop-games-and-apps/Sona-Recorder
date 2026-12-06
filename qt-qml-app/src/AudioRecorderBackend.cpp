#include "AudioRecorderBackend.h"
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
