import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BuildGuideView } from './components/BuildGuideView';
import { QtProjectView } from './components/QtProjectView';
import { RecorderView } from './components/RecorderView';
import { RecordingsView } from './components/RecordingsView';
import { SettingsModal } from './components/SettingsModal';
import { type AppDestination, TopBar } from './components/TopBar';
import { WhisperModelModal } from './components/WhisperModelModal';
import { type InputSourceMode, useAudioRecorder } from './hooks/useAudioRecorder';
import { generateQtProjectFiles } from './qt/projectFiles';
import {
  type ThemeSeedId,
  applyMaterialThemeToRoot,
  detectSystemAccentColor,
  detectSystemDarkPreference,
} from './qt/themeTokens';
import {
  type AudioFormatId,
  type RecordingItem,
  type SampleRateHz,
  type TargetPlatform,
  createSeedRecordings,
  detectRuntimePlatform,
} from './utils/audioLogic';
import {
  type WhisperModelId,
  loadActiveWhisperModel,
  loadInstalledWhisperModels,
  saveActiveWhisperModel,
  saveInstalledWhisperModels,
} from './utils/whisperLogic';
import {
  preloadWhisperModelInBrowser,
  transcribeRecordingInBrowser,
} from './utils/whisperEngine';
import { buildZipArchive } from './utils/zipBuilder';

const PLAYBACK_RATES = [1, 1.5, 2];

export default function App() {
  const [destination, setDestination] = useState<AppDestination>('record');
  const [platform, setPlatform] = useState<TargetPlatform>(() => detectRuntimePlatform());
  const [format, setFormat] = useState<AudioFormatId>('wav');
  const [sampleRate, setSampleRate] = useState<SampleRateHz>(48000);
  const [inputMode, setInputMode] = useState<InputSourceMode>('auto');
  const [seedId, setSeedId] = useState<ThemeSeedId>('teal');
  const [followSystemTheme, setFollowSystemTheme] = useState(false);
  const [systemAccentHex, setSystemAccentHex] = useState<string | null>(() =>
    detectSystemAccentColor()
  );
  const [isDark, setIsDark] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exportConfirmed, setExportConfirmed] = useState(false);

  const [recordings, setRecordings] = useState<RecordingItem[]>(() => createSeedRecordings());

  // Local on-device Whisper transcription state
  const [installedWhisperModels, setInstalledWhisperModels] = useState<WhisperModelId[]>(() =>
    loadInstalledWhisperModels()
  );
  const [activeWhisperModel, setActiveWhisperModel] = useState<WhisperModelId | null>(() => {
    const saved = loadActiveWhisperModel();
    const installed = loadInstalledWhisperModels();
    if (saved && installed.includes(saved)) return saved;
    return installed[0] ?? null;
  });
  const [whisperModalTarget, setWhisperModalTarget] = useState<RecordingItem | null>(null);
  const [downloadingWhisperModel, setDownloadingWhisperModel] = useState<WhisperModelId | null>(null);
  const [whisperDownloadProgress, setWhisperDownloadProgress] = useState(0);
  const [whisperDownloadStatus, setWhisperDownloadStatus] = useState<string | null>(null);
  const [whisperDownloadError, setWhisperDownloadError] = useState<string | null>(null);
  const [transcribingId, setTranscribingId] = useState<string | null>(null);
  const [transcribeProgress, setTranscribeProgress] = useState(0);
  const [transcribeStatus, setTranscribeStatus] = useState<string | null>(null);
  const [transcribeError, setTranscribeError] = useState<{
    recordingId: string;
    message: string;
  } | null>(null);

  // Shared HTML5 Audio playback state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activePlaybackId, setActivePlaybackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackTimeMs, setPlaybackTimeMs] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  useEffect(() => {
    if (!followSystemTheme) return;

    setIsDark(detectSystemDarkPreference());
    setSystemAccentHex(detectSystemAccentColor());

    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSchemeChange = (event: MediaQueryListEvent) => {
      setIsDark(event.matches);
      setSystemAccentHex(detectSystemAccentColor());
    };
    mediaQuery.addEventListener('change', handleSchemeChange);
    return () => mediaQuery.removeEventListener('change', handleSchemeChange);
  }, [followSystemTheme]);

  useEffect(() => {
    applyMaterialThemeToRoot(seedId, isDark, followSystemTheme, systemAccentHex);
  }, [seedId, isDark, followSystemTheme, systemAccentHex]);

  const handleManualToggleDark = useCallback(() => {
    setFollowSystemTheme(false);
    setIsDark((prev) => !prev);
  }, []);

  const handleManualSeedChange = useCallback((nextSeed: ThemeSeedId) => {
    setFollowSystemTheme(false);
    setSeedId(nextSeed);
  }, []);

  const handleToggleFollowSystemTheme = useCallback(() => {
    setFollowSystemTheme((prev) => {
      const next = !prev;
      if (next) {
        setIsDark(detectSystemDarkPreference());
        setSystemAccentHex(detectSystemAccentColor());
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const syncPlatform = () => setPlatform(detectRuntimePlatform());
    window.addEventListener('resize', syncPlatform);
    return () => window.removeEventListener('resize', syncPlatform);
  }, []);

  // Set up persistent audio element for reliable playback across tabs
  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    const handleTimeUpdate = () => {
      setPlaybackTimeMs(Math.round(audio.currentTime * 1000));
    };
    const handleEnded = () => {
      setIsPlaying(false);
      setPlaybackTimeMs(0);
    };
    const handlePause = () => {
      setIsPlaying(false);
    };
    const handlePlay = () => {
      setIsPlaying(true);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('play', handlePlay);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('play', handlePlay);
    };
  }, []);

  const handleRecordingSaved = useCallback((item: RecordingItem) => {
    setRecordings((prev) => [item, ...prev]);
  }, []);

  const recorder = useAudioRecorder({
    format,
    sampleRate,
    platform,
    inputMode,
    onRecordingSaved: handleRecordingSaved,
  });

  const handleTogglePlay = useCallback(
    (item: RecordingItem) => {
      const audio = audioRef.current;
      if (!audio || !item.audioUrl) return;

      if (activePlaybackId === item.id) {
        if (!audio.paused) {
          audio.pause();
        } else {
          audio.playbackRate = playbackRate;
          audio.play().catch(() => {});
        }
        return;
      }

      audio.pause();
      audio.src = item.audioUrl;
      audio.currentTime = 0;
      audio.playbackRate = playbackRate;
      setActivePlaybackId(item.id);
      setPlaybackTimeMs(0);
      audio.play().catch(() => {});
    },
    [activePlaybackId, playbackRate]
  );

  const handleSeek = useCallback((timeMs: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, timeMs / 1000);
    setPlaybackTimeMs(Math.max(0, timeMs));
  }, []);

  const handleCyclePlaybackRate = useCallback(() => {
    setPlaybackRate((prev) => {
      const next = PLAYBACK_RATES[(PLAYBACK_RATES.indexOf(prev) + 1) % PLAYBACK_RATES.length];
      if (audioRef.current) {
        audioRef.current.playbackRate = next;
      }
      return next;
    });
  }, []);

  const handleToggleStar = useCallback((id: string) => {
    setRecordings((prev) =>
      prev.map((item) => (item.id === id ? { ...item, starred: !item.starred } : item))
    );
  }, []);

  const handleRename = useCallback((id: string, newTitle: string) => {
    setRecordings((prev) =>
      prev.map((item) => (item.id === id ? { ...item, title: newTitle } : item))
    );
  }, []);

  const handleDelete = useCallback(
    (id: string) => {
      if (activePlaybackId === id && audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        setActivePlaybackId(null);
        setIsPlaying(false);
        setPlaybackTimeMs(0);
      }
      setRecordings((prev) => prev.filter((item) => item.id !== id));
    },
    [activePlaybackId]
  );

  const startLocalTranscription = useCallback(
    async (item: RecordingItem, modelId: WhisperModelId) => {
      if (!item.audioUrl) {
        setTranscribeError({
          recordingId: item.id,
          message: 'No audio data is available for this recording.',
        });
        return;
      }

      setTranscribeError(null);
      setTranscribingId(item.id);
      setTranscribeProgress(8);
      setTranscribeStatus('Decoding audio…');

      try {
        const transcript = await transcribeRecordingInBrowser(
          item.audioUrl,
          modelId,
          item.durationMs,
          (ev) => {
            setTranscribeProgress(ev.percent);
            if (ev.statusText) {
              setTranscribeStatus(ev.statusText);
            }
          }
        );

        setRecordings((prev) =>
          prev.map((rec) => (rec.id === item.id ? { ...rec, transcript } : rec))
        );
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Local Whisper transcription failed. Check your connection if the model has not been cached yet.';
        setTranscribeError({ recordingId: item.id, message });
      } finally {
        setTranscribingId(null);
        setTranscribeProgress(0);
        setTranscribeStatus(null);
      }
    },
    []
  );

  const handleRequestTranscribe = useCallback(
    (item: RecordingItem) => {
      if (transcribingId !== null || downloadingWhisperModel !== null) return;
      const readyModel = activeWhisperModel ?? installedWhisperModels[0] ?? null;
      if (readyModel) {
        void startLocalTranscription(item, readyModel);
      } else {
        setWhisperDownloadError(null);
        setWhisperModalTarget(item);
      }
    },
    [
      activeWhisperModel,
      downloadingWhisperModel,
      installedWhisperModels,
      startLocalTranscription,
      transcribingId,
    ]
  );

  const handleOpenModelSelector = useCallback((item: RecordingItem) => {
    setWhisperDownloadError(null);
    setWhisperModalTarget(item);
  }, []);

  const handleConfirmWhisperModel = useCallback(
    async (modelId: WhisperModelId) => {
      const target = whisperModalTarget;
      setWhisperDownloadError(null);

      if (installedWhisperModels.includes(modelId)) {
        setActiveWhisperModel(modelId);
        saveActiveWhisperModel(modelId);
        setWhisperModalTarget(null);
        if (target) {
          void startLocalTranscription(target, modelId);
        }
        return;
      }

      setDownloadingWhisperModel(modelId);
      setWhisperDownloadProgress(2);
      setWhisperDownloadStatus('Preparing local Whisper model…');

      try {
        await preloadWhisperModelInBrowser(modelId, (ev) => {
          setWhisperDownloadProgress(ev.percent);
          if (ev.statusText) {
            setWhisperDownloadStatus(ev.statusText);
          }
        });

        setInstalledWhisperModels((prev) => {
          const next = prev.includes(modelId) ? prev : [...prev, modelId];
          saveInstalledWhisperModels(next);
          return next;
        });
        setActiveWhisperModel(modelId);
        saveActiveWhisperModel(modelId);
        setDownloadingWhisperModel(null);
        setWhisperDownloadProgress(0);
        setWhisperDownloadStatus(null);
        setWhisperModalTarget(null);

        if (target) {
          void startLocalTranscription(target, modelId);
        }
      } catch (err) {
        setDownloadingWhisperModel(null);
        setWhisperDownloadProgress(0);
        setWhisperDownloadStatus(null);
        setWhisperDownloadError(
          err instanceof Error
            ? `Model download failed: ${err.message}`
            : 'Could not download the Whisper model. Check internet access for the one-time model download and retry.'
        );
      }
    },
    [installedWhisperModels, startLocalTranscription, whisperModalTarget]
  );

  const qtConfig = useMemo(
    () => ({
      seedId,
      isDarkDefault: isDark,
      followSystemTheme,
      defaultFormat: format,
      sampleRate,
    }),
    [followSystemTheme, format, isDark, sampleRate, seedId]
  );

  const handleExportZip = useCallback(() => {
    const files = generateQtProjectFiles(qtConfig);
    const zipBytes = buildZipArchive(
      files.map((f) => ({
        path: `sona-recorder/${f.path}`,
        content: f.content,
      }))
    );
    const blob = new Blob([zipBytes], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sona-recorder-qt6.zip';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setExportConfirmed(true);
    setTimeout(() => setExportConfirmed(false), 2200);
  }, [qtConfig]);

  return (
    <div
      data-testid="app-root"
      data-theme={isDark ? 'dark' : 'light'}
      data-seed={followSystemTheme ? 'system' : seedId}
      className="min-h-screen bg-[var(--m3-surface)] text-[var(--m3-on-surface)] transition-colors duration-200"
    >
      <TopBar
        activeDestination={destination}
        onSelectDestination={setDestination}
        recordingsCount={recordings.length}
        isDark={isDark}
        onToggleDark={handleManualToggleDark}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main>
        {destination === 'record' && (
          <RecorderView
            recorder={recorder}
            recordings={recordings}
            format={format}
            sampleRate={sampleRate}
            platform={platform}
            isDark={isDark}
            seedId={seedId}
            followSystemTheme={followSystemTheme}
            activePlaybackId={activePlaybackId}
            isPlaying={isPlaying}
            playbackTimeMs={playbackTimeMs}
            playbackRate={playbackRate}
            onViewAllRecordings={() => setDestination('recordings')}
            onTogglePlay={handleTogglePlay}
            onSeek={handleSeek}
            onCyclePlaybackRate={handleCyclePlaybackRate}
            onToggleStar={handleToggleStar}
            onRename={handleRename}
            onDelete={handleDelete}
          />
        )}

        {destination === 'recordings' && (
          <RecordingsView
            recordings={recordings}
            activePlaybackId={activePlaybackId}
            isPlaying={isPlaying}
            playbackTimeMs={playbackTimeMs}
            playbackRate={playbackRate}
            activeWhisperModel={activeWhisperModel}
            transcribingId={transcribingId}
            transcribeProgress={transcribeProgress}
            transcribeStatus={transcribeStatus}
            transcribeError={transcribeError}
            onStartNewRecording={() => setDestination('record')}
            onTogglePlay={handleTogglePlay}
            onSeek={handleSeek}
            onCyclePlaybackRate={handleCyclePlaybackRate}
            onToggleStar={handleToggleStar}
            onRename={handleRename}
            onDelete={handleDelete}
            onRequestTranscribe={handleRequestTranscribe}
            onOpenModelSelector={handleOpenModelSelector}
          />
        )}

        {destination === 'qt-code' && (
          <QtProjectView
            config={qtConfig}
            onExportZip={handleExportZip}
            exportConfirmed={exportConfirmed}
            onBack={() => setDestination('record')}
          />
        )}

        {destination === 'build-guide' && (
          <BuildGuideView
            initialPlatform={platform}
            onBack={() => setDestination('record')}
          />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        format={format}
        sampleRate={sampleRate}
        inputMode={inputMode}
        seedId={seedId}
        isDark={isDark}
        followSystemTheme={followSystemTheme}
        systemAccentHex={systemAccentHex}
        onChangeFormat={setFormat}
        onChangeSampleRate={setSampleRate}
        onChangeInputMode={setInputMode}
        onChangeSeedId={handleManualSeedChange}
        onToggleDark={handleManualToggleDark}
        onToggleFollowSystemTheme={handleToggleFollowSystemTheme}
        onOpenQtCode={() => setDestination('qt-code')}
        onOpenBuildGuide={() => setDestination('build-guide')}
        onExportZip={handleExportZip}
        onClose={() => setSettingsOpen(false)}
      />

      <WhisperModelModal
        open={whisperModalTarget !== null}
        targetTitle={whisperModalTarget?.title}
        installedModels={installedWhisperModels}
        activeModel={activeWhisperModel}
        downloadingModel={downloadingWhisperModel}
        downloadProgress={whisperDownloadProgress}
        downloadStatus={whisperDownloadStatus}
        downloadError={whisperDownloadError}
        onConfirmModel={(modelId) => {
          void handleConfirmWhisperModel(modelId);
        }}
        onClose={() => {
          setWhisperDownloadError(null);
          setWhisperModalTarget(null);
        }}
      />
    </div>
  );
}
