#include "AudioRecorderBackend.h"
#include "RecordingModel.h"
#include "WhisperTranscriber.h"

#include <QClipboard>
#include <QCoreApplication>
#include <QDateTime>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QGuiApplication>
#include <QMediaDevices>
#include <QPalette>
#if QT_CONFIG(permissions)
#include <QPermissions>
#endif
#include <QSettings>
#include <QStandardPaths>
#include <QStyleHints>
#include <QtEndian>
#include <QtMath>
#include <cmath>
#include <cstring>
#include <vector>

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

            const QString finishedPath = m_currentOutputPath;
            const bool discarded = m_discardRequested;
            if (discarded && !finishedPath.isEmpty()) {
                QFile::remove(finishedPath);
            } else if (!finishedPath.isEmpty() && QFileInfo::exists(finishedPath)) {
                m_model->scanDirectory(m_storageDir);
                emit recordingSaved(finishedPath, false);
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
        if (!isRecording() || isPaused() || m_liveModeActive)
            return;
        const qreal t = static_cast<qreal>(m_elapsedMs) / 1000.0;
        m_currentLevel = qBound(0.08, 0.25 + 0.55 * qAbs(qSin(t * 4.2)) * (0.6 + 0.4 * qSin(t * 1.7)), 0.96);
        m_currentDb = qBound(-60, static_cast<int>(qRound(20.0 * std::log10(qMax(0.001, m_currentLevel)))), 0);
        emit levelChanged();
        emit waveformSampleReady(m_currentLevel);
    });

    refreshSystemTheme();
    if (qGuiApp) {
#if QT_VERSION >= QT_VERSION_CHECK(6, 5, 0)
        if (auto *hints = QGuiApplication::styleHints()) {
            connect(hints, &QStyleHints::colorSchemeChanged, this, [this](Qt::ColorScheme) {
                refreshSystemTheme();
            });
        }
#endif
        connect(qGuiApp, &QGuiApplication::paletteChanged, this, [this](const QPalette &) {
            refreshSystemTheme();
        });
    }

    m_model->scanDirectory(m_storageDir);
}

void AudioRecorderBackend::refreshSystemTheme()
{
    bool dark = false;
    const QPalette pal = QGuiApplication::palette();
#if QT_VERSION >= QT_VERSION_CHECK(6, 5, 0)
    const auto *hints = QGuiApplication::styleHints();
    const auto scheme = hints ? hints->colorScheme() : Qt::ColorScheme::Unknown;
    if (scheme == Qt::ColorScheme::Dark) {
        dark = true;
    } else if (scheme == Qt::ColorScheme::Light) {
        dark = false;
    } else {
        dark = pal.color(QPalette::Window).lightness() < 128;
    }
#else
    dark = pal.color(QPalette::Window).lightness() < 128;
#endif

    QColor accent;
#if QT_VERSION >= QT_VERSION_CHECK(6, 6, 0)
    accent = pal.color(QPalette::Active, QPalette::Accent);
    if (!accent.isValid() || accent.hslSaturationF() <= 0.14f) {
        accent = pal.color(QPalette::Active, QPalette::Highlight);
    }
#else
    accent = pal.color(QPalette::Active, QPalette::Highlight);
#endif

    const bool hasChromatic = accent.isValid() && accent.hslSaturationF() > 0.14f;
    const QColor resolvedAccent = hasChromatic ? accent : QColor(QStringLiteral("#006874"));

    if (m_systemDarkMode != dark
        || m_systemAccentColor != resolvedAccent
        || m_hasDynamicSystemAccent != hasChromatic) {
        m_systemDarkMode = dark;
        m_systemAccentColor = resolvedAccent;
        m_hasDynamicSystemAccent = hasChromatic;
        emit systemThemeChanged();
    }
}

void AudioRecorderBackend::setWhisperTranscriber(WhisperTranscriber *transcriber)
{
    m_transcriber = transcriber;
}

bool AudioRecorderBackend::isRecording() const
{
    return (m_liveModeActive && !m_livePaused)
        || m_recorder.recorderState() == QMediaRecorder::RecordingState;
}

bool AudioRecorderBackend::isPaused() const
{
    return (m_liveModeActive && m_livePaused)
        || m_recorder.recorderState() == QMediaRecorder::PausedState;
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

QString AudioRecorderBackend::buildOutputFilePath(bool forceWav) const
{
    const QString stamp = QDateTime::currentDateTime().toString(QStringLiteral("yyyyMMdd_HHmmss"));
    const QString ext = forceWav
                            ? QStringLiteral("wav")
                            : ((m_formatId == QStringLiteral("opus"))
                                   ? QStringLiteral("ogg")
                                   : (m_formatId == QStringLiteral("m4a") ? QStringLiteral("m4a") : QStringLiteral("wav")));
    return m_storageDir + QStringLiteral("/Sona_%1.%2").arg(stamp, ext);
}

void AudioRecorderBackend::writeWavHeader(QFile &file, quint32 sampleRate, quint16 channels, quint32 dataBytes)
{
    const quint16 bitsPerSample = 16;
    const quint32 byteRate = sampleRate * channels * (bitsPerSample / 8);
    const quint16 blockAlign = channels * (bitsPerSample / 8);
    const quint32 riffChunkSize = 36 + dataBytes;

    QByteArray header(44, '\0');
    memcpy(header.data() + 0, "RIFF", 4);
    qToLittleEndian<quint32>(riffChunkSize, reinterpret_cast<uchar *>(header.data() + 4));
    memcpy(header.data() + 8, "WAVE", 4);
    memcpy(header.data() + 12, "fmt ", 4);
    qToLittleEndian<quint32>(16, reinterpret_cast<uchar *>(header.data() + 16));
    qToLittleEndian<quint16>(1, reinterpret_cast<uchar *>(header.data() + 20)); // PCM
    qToLittleEndian<quint16>(channels, reinterpret_cast<uchar *>(header.data() + 22));
    qToLittleEndian<quint32>(sampleRate, reinterpret_cast<uchar *>(header.data() + 24));
    qToLittleEndian<quint32>(byteRate, reinterpret_cast<uchar *>(header.data() + 28));
    qToLittleEndian<quint16>(blockAlign, reinterpret_cast<uchar *>(header.data() + 32));
    qToLittleEndian<quint16>(bitsPerSample, reinterpret_cast<uchar *>(header.data() + 34));
    memcpy(header.data() + 36, "data", 4);
    qToLittleEndian<quint32>(dataBytes, reinterpret_cast<uchar *>(header.data() + 40));

    file.seek(0);
    file.write(header);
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

    const bool useLivePipeline = m_transcriber && m_transcriber->liveEnabled() && m_transcriber->hasInstalledModel();
    if (useLivePipeline) {
        startLivePcmRecording();
        return;
    }

    m_currentOutputPath = buildOutputFilePath(false);
    m_recorder.setOutputLocation(QUrl::fromLocalFile(m_currentOutputPath));
    m_recorder.record();
    m_meterTimer.start();
}

void AudioRecorderBackend::startLivePcmRecording()
{
    const QAudioDevice device = (m_selectedDeviceIndex >= 0 && m_selectedDeviceIndex < m_inputDevices.size())
                                    ? m_inputDevices.at(m_selectedDeviceIndex)
                                    : QMediaDevices::defaultAudioInput();

    QAudioFormat desired;
    desired.setSampleRate(16000);
    desired.setChannelCount(1);
    desired.setSampleFormat(QAudioFormat::Int16);

    if (!device.isFormatSupported(desired)) {
        desired.setSampleRate(qBound(device.minimumSampleRate(), m_sampleRate, device.maximumSampleRate()));
        desired.setChannelCount(1);
        desired.setSampleFormat(QAudioFormat::Int16);
        if (!device.isFormatSupported(desired)) {
            desired = device.preferredFormat();
            desired.setChannelCount(1);
            desired.setSampleFormat(QAudioFormat::Int16);
        }
    }

    m_liveFormat = desired;
    m_currentOutputPath = buildOutputFilePath(true);
    m_liveWavFile.setFileName(m_currentOutputPath);
    if (!m_liveWavFile.open(QIODevice::WriteOnly | QIODevice::Truncate)) {
        m_errorMessage = QStringLiteral("Could not open audio file for live transcription recording.");
        emit errorMessageChanged();
        return;
    }

    m_liveDataBytes = 0;
    writeWavHeader(m_liveWavFile, static_cast<quint32>(m_liveFormat.sampleRate()), 1, 0);

    m_liveAudioSource = std::make_unique<QAudioSource>(device, m_liveFormat);
    m_liveIoDevice = m_liveAudioSource->start();
    if (!m_liveIoDevice) {
        m_liveWavFile.close();
        QFile::remove(m_currentOutputPath);
        m_liveAudioSource.reset();
        m_errorMessage = QStringLiteral("Could not open live microphone PCM stream.");
        emit errorMessageChanged();
        return;
    }

    connect(m_liveIoDevice, &QIODevice::readyRead, this, &AudioRecorderBackend::handleLiveAudioReadyRead);

    m_liveModeActive = true;
    m_livePaused = false;
    m_elapsedMs = 0;
    emit elapsedMsChanged();
    emit stateChanged();

    if (m_transcriber) {
        m_transcriber->startLiveSession(m_transcriber->activeModelId());
    }
}

void AudioRecorderBackend::handleLiveAudioReadyRead()
{
    if (!m_liveModeActive || !m_liveIoDevice)
        return;

    const QByteArray bytes = m_liveIoDevice->readAll();
    if (bytes.isEmpty() || m_livePaused)
        return;

    m_liveWavFile.write(bytes);
    m_liveDataBytes += static_cast<quint32>(bytes.size());

    const int sampleCount = bytes.size() / 2;
    if (sampleCount <= 0)
        return;

    const qint64 bytesPerSec = qMax<qint64>(1, static_cast<qint64>(m_liveFormat.sampleRate()) * 2);
    m_elapsedMs = (static_cast<qint64>(m_liveDataBytes) * 1000) / bytesPerSec;
    emit elapsedMsChanged();

    std::vector<float> floats(static_cast<size_t>(sampleCount));
    double sumSq = 0.0;
    const auto *pcm = reinterpret_cast<const uchar *>(bytes.constData());
    for (int i = 0; i < sampleCount; ++i) {
        const qint16 s = qFromLittleEndian<qint16>(pcm + i * 2);
        const float v = static_cast<float>(s) / 32768.0f;
        floats[static_cast<size_t>(i)] = v;
        sumSq += static_cast<double>(v) * static_cast<double>(v);
    }

    const double rms = std::sqrt(sumSq / static_cast<double>(sampleCount));
    const double db = (rms <= 1e-5) ? -60.0 : qBound(-60.0, 20.0 * std::log10(rms), 0.0);
    m_currentDb = static_cast<int>(qRound(db));
    m_currentLevel = qBound(0.06, (db + 60.0) / 60.0, 1.0);
    emit levelChanged();
    emit waveformSampleReady(m_currentLevel);

    if (m_transcriber) {
        m_transcriber->feedLivePcm(floats.data(), sampleCount, m_liveFormat.sampleRate());
    }
}

void AudioRecorderBackend::finishLivePcmRecording(bool discard)
{
    if (!m_liveModeActive)
        return;

    if (m_liveIoDevice) {
        disconnect(m_liveIoDevice, nullptr, this, nullptr);
        m_liveIoDevice = nullptr;
    }
    if (m_liveAudioSource) {
        m_liveAudioSource->stop();
        m_liveAudioSource.reset();
    }

    if (m_liveWavFile.isOpen()) {
        if (!discard) {
            writeWavHeader(m_liveWavFile, static_cast<quint32>(m_liveFormat.sampleRate()), 1, m_liveDataBytes);
            m_liveWavFile.flush();
        }
        m_liveWavFile.close();
    }

    const QString finishedPath = m_currentOutputPath;
    QString draftText;
    if (m_transcriber) {
        draftText = m_transcriber->liveTranscript();
        m_transcriber->stopLiveSession();
    }

    m_liveModeActive = false;
    m_livePaused = false;
    m_liveDataBytes = 0;
    m_currentLevel = 0.0;
    m_currentDb = -60;
    m_elapsedMs = 0;
    m_markers.clear();
    m_currentOutputPath.clear();
    emit levelChanged();
    emit elapsedMsChanged();
    emit markersChanged();
    emit stateChanged();

    if (discard) {
        if (!finishedPath.isEmpty())
            QFile::remove(finishedPath);
        return;
    }

    if (!finishedPath.isEmpty() && QFileInfo::exists(finishedPath)) {
        if (m_transcriber && !draftText.trimmed().isEmpty()) {
            m_transcriber->saveDraftTranscript(finishedPath, draftText, m_transcriber->activeModelId());
        }
        m_model->scanDirectory(m_storageDir);
        emit recordingSaved(finishedPath, true);
    }
}

void AudioRecorderBackend::pauseRecording()
{
    if (m_liveModeActive) {
        if (!m_livePaused && m_liveAudioSource) {
            m_livePaused = true;
            m_liveAudioSource->suspend();
            if (m_transcriber)
                m_transcriber->setLivePaused(true);
            emit stateChanged();
        }
        return;
    }
    if (isRecording())
        m_recorder.pause();
}

void AudioRecorderBackend::resumeRecording()
{
    if (m_liveModeActive) {
        if (m_livePaused && m_liveAudioSource) {
            m_livePaused = false;
            m_liveAudioSource->resume();
            if (m_transcriber)
                m_transcriber->setLivePaused(false);
            emit stateChanged();
        }
        return;
    }
    if (isPaused())
        m_recorder.record();
}

void AudioRecorderBackend::stopAndSave()
{
    if (m_liveModeActive) {
        finishLivePcmRecording(false);
        return;
    }
    if (isRecording() || isPaused()) {
        m_discardRequested = false;
        m_recorder.stop();
    }
}

void AudioRecorderBackend::discardRecording()
{
    if (m_liveModeActive) {
        finishLivePcmRecording(true);
        return;
    }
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
