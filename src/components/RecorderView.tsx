import { useEffect, useRef } from 'react';
import {
  Captions,
  Check,
  Flag,
  Mic,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { UseAudioRecorderResult } from '../hooks/useAudioRecorder';
import { WHISPER_MODELS, type WhisperModelId } from '../utils/whisperLogic';
import {
  AUDIO_FORMATS,
  type AudioFormatId,
  type RecordingItem,
  type SampleRateHz,
  type TargetPlatform,
  formatShortDuration,
  formatTimerMs,
} from '../utils/audioLogic';
import { MATERIAL_THEME_SEEDS, type ThemeSeedId } from '../qt/themeTokens';
import { RecordingCard } from './RecordingCard';
import { WaveformCanvas } from './WaveformCanvas';

interface RecorderViewProps {
  recorder: UseAudioRecorderResult;
  recordings: RecordingItem[];
  format: AudioFormatId;
  sampleRate: SampleRateHz;
  platform: TargetPlatform;
  isDark: boolean;
  seedId: ThemeSeedId;
  followSystemTheme: boolean;
  activePlaybackId: string | null;
  isPlaying: boolean;
  playbackTimeMs: number;
  playbackRate: number;
  liveTranscriptEnabled: boolean;
  liveTranscriptText: string;
  liveTranscriptUpdating: boolean;
  liveTranscriptError: string | null;
  activeWhisperModel: WhisperModelId | null;
  onToggleLiveTranscript: () => void;
  onViewAllRecordings: () => void;
  onTogglePlay: (item: RecordingItem) => void;
  onSeek: (timeMs: number) => void;
  onCyclePlaybackRate: () => void;
  onToggleStar: (id: string) => void;
  onRename: (id: string, newTitle: string) => void;
  onDelete: (id: string) => void;
}

export function RecorderView({
  recorder,
  recordings,
  format,
  sampleRate,
  platform,
  isDark,
  seedId,
  followSystemTheme,
  activePlaybackId,
  isPlaying,
  playbackTimeMs,
  playbackRate,
  liveTranscriptEnabled,
  liveTranscriptText,
  liveTranscriptUpdating,
  liveTranscriptError,
  activeWhisperModel,
  onToggleLiveTranscript,
  onViewAllRecordings,
  onTogglePlay,
  onSeek,
  onCyclePlaybackRate,
  onToggleStar,
  onRename,
  onDelete,
}: RecorderViewProps) {
  const liveScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (liveScrollRef.current) {
      liveScrollRef.current.scrollTop = liveScrollRef.current.scrollHeight;
    }
  }, [liveTranscriptText]);
  const scheme = isDark
    ? MATERIAL_THEME_SEEDS[seedId].dark
    : MATERIAL_THEME_SEEDS[seedId].light;

  const isActiveSession = recorder.status !== 'idle';
  const formatInfo = AUDIO_FORMATS[format];
  const recentRecordings = recordings.slice(0, 3);

  const platformDetails =
    platform === 'debian'
      ? {
          backend: 'PipeWire / PulseAudio (Qt Multimedia)',
          storage: '~/Music/SonaRecorder',
          layout: 'Desktop NavigationRail',
        }
      : {
          backend: 'AAudio / Oboe (Qt Multimedia)',
          storage: 'AppData/recordings',
          layout: 'Android Bottom NavigationBar',
        };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6 sm:pt-8 lg:px-8 md:pb-10">
      {/* Main 2-column Material 3 Adaptive Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Dominant Focal Anchor: Material 3 Recording Deck */}
        <section
          aria-label="Live recording deck"
          className="rounded-[28px] bg-[var(--m3-surface-low)] px-5 pt-7 pb-5 sm:px-8 sm:pt-10 sm:pb-8 lg:col-span-7"
        >
          {/* Quiet unboxed status and format metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--m3-on-surface-variant)]">
            <span
              data-testid="recorder-status"
              className={`font-semibold ${
                recorder.status === 'recording'
                  ? 'text-[var(--m3-record)]'
                  : recorder.status === 'paused'
                    ? 'text-[var(--m3-primary)]'
                    : 'text-[var(--m3-on-surface-variant)]'
              }`}
            >
              {recorder.status === 'recording'
                ? 'Recording live'
                : recorder.status === 'paused'
                  ? 'Paused'
                  : 'Ready to record'}
            </span>

            <span className="tabular-nums">
              {formatInfo.shortLabel} · {(sampleRate / 1000).toFixed(sampleRate === 44100 ? 1 : 0)} kHz · Mono ·{' '}
              {recorder.status === 'recording' ? `${recorder.currentDb} dB` : recorder.activeSourceLabel}
            </span>
          </div>

          {/* Monospace Tabular Timer */}
          <div className="my-5 sm:my-6 text-center">
            <p
              data-testid="recorder-timer"
              aria-live="off"
              className="font-mono-tabular text-5xl sm:text-6xl font-medium tracking-tight text-[var(--m3-on-surface)]"
            >
              {formatTimerMs(recorder.elapsedMs)}
            </p>
            <p className="mt-2 text-xs text-[var(--m3-on-surface-variant)]">
              Destination: <span className="font-mono-tabular">{platformDetails.storage}</span>
              {recorder.markers.length > 0 && (
                <>
                  {' '}
                  · {recorder.markers.length}{' '}
                  {recorder.markers.length === 1 ? 'marker' : 'markers'}
                </>
              )}
            </p>
          </div>

          {/* Live Waveform Canvas */}
          <WaveformCanvas
            bars={recorder.liveBars}
            isRecording={recorder.status === 'recording'}
            isPaused={recorder.status === 'paused'}
            elapsedMs={recorder.elapsedMs}
            markers={recorder.markers}
            primaryColor={scheme.primary}
            recordColor={scheme.record}
            outlineColor={scheme.outlineVariant}
          />

          {/* Live markers list while recording */}
          {recorder.markers.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--m3-on-surface-variant)]">
              {recorder.markers.map((marker) => (
                <span key={marker.id} className="inline-flex items-center gap-1.5">
                  <Flag className="h-3.5 w-3.5 text-[var(--m3-primary)]" aria-hidden="true" />
                  <span className="font-mono-tabular">{formatShortDuration(marker.timeMs)}</span>
                  <span>{marker.label}</span>
                </span>
              ))}
            </div>
          )}

          {/* Notice banner (e.g. microphone permission error or discard feedback) */}
          {recorder.notice && (
            <p
              role={recorder.noticeTone === 'error' ? 'alert' : 'status'}
              data-testid="recorder-notice"
              className={`mt-4 rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                recorder.noticeTone === 'error'
                  ? 'bg-[var(--m3-record-container)] font-medium text-[var(--m3-on-record-container)]'
                  : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)]'
              }`}
            >
              {recorder.notice}
            </p>
          )}

          {/* Opt-in Live Transcript Toggle */}
          <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-[var(--m3-surface)] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  liveTranscriptEnabled
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                    : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)]'
                }`}
              >
                <Captions className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--m3-on-surface)]">
                  Live transcript
                </p>
                <p className="truncate text-[11px] text-[var(--m3-on-surface-variant)]">
                  {liveTranscriptEnabled && activeWhisperModel
                    ? `${WHISPER_MODELS[activeWhisperModel].name} · On-device · Refines on save`
                    : 'Opt-in · 100% local speech-to-text while recording'}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={liveTranscriptEnabled}
              aria-label="Toggle live transcript"
              data-testid="live-transcript-toggle"
              onClick={onToggleLiveTranscript}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)] ${
                liveTranscriptEnabled
                  ? 'bg-[var(--m3-primary)]'
                  : 'bg-[var(--m3-surface-high)] ring-1 ring-[var(--m3-outline)]/60'
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
                  liveTranscriptEnabled
                    ? 'translate-x-6 bg-[var(--m3-on-primary)]'
                    : 'translate-x-1 bg-[var(--m3-outline)]'
                }`}
              />
            </button>
          </div>

          {/* Ergonomic Material 3 Thumb-Zone Controls Dock */}
          <div className="mt-6 flex flex-wrap sm:flex-nowrap items-center justify-center gap-2.5 sm:gap-3">
            {!isActiveSession ? (
              <button
                type="button"
                onClick={() => {
                  void recorder.startRecording();
                }}
                aria-label="Start recording"
                className="inline-flex h-16 min-w-[200px] items-center justify-center gap-3 rounded-[28px] bg-[var(--m3-record)] px-8 text-base font-semibold text-[var(--m3-on-record)] shadow-sm transition-transform hover:opacity-95 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--m3-record)]"
              >
                <Mic className="h-5 w-5" aria-hidden="true" />
                <span>Start recording</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={recorder.discardRecording}
                  aria-label="Discard recording"
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-[var(--m3-surface-container)] px-4 text-sm font-medium text-[var(--m3-on-surface-variant)] transition-colors hover:bg-[var(--m3-record-container)] hover:text-[var(--m3-on-record-container)] whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Discard</span>
                </button>

                <button
                  type="button"
                  onClick={
                    recorder.status === 'paused'
                      ? recorder.resumeRecording
                      : recorder.pauseRecording
                  }
                  aria-label={recorder.status === 'paused' ? 'Resume recording' : 'Pause recording'}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-[var(--m3-primary-container)] px-4 text-sm font-semibold text-[var(--m3-on-primary-container)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  {recorder.status === 'paused' ? (
                    <>
                      <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    void recorder.stopAndSave();
                  }}
                  aria-label="Stop and save recording"
                  className="inline-flex h-14 items-center gap-2 rounded-[24px] bg-[var(--m3-primary)] px-6 text-sm font-semibold text-[var(--m3-on-primary)] transition-transform hover:opacity-95 active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>Stop &amp; save</span>
                </button>

                <button
                  type="button"
                  onClick={() => recorder.addMarker()}
                  aria-label="Add marker"
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-[var(--m3-surface-container)] px-4 text-sm font-medium text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-high)] whitespace-nowrap shrink-0"
                >
                  <Flag className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Mark</span>
                </button>
              </>
            )}
          </div>

          {/* Live Transcript Panel shown below the buttons during recording */}
          {isActiveSession && liveTranscriptEnabled && (
            <div
              data-testid="live-transcript-panel"
              aria-live="polite"
              className="mt-5 rounded-2xl bg-[var(--m3-surface)] p-4"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--m3-on-surface)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--m3-primary)] shrink-0" aria-hidden="true" />
                  <span>Live Transcript</span>
                  {activeWhisperModel && (
                    <span className="font-normal text-[var(--m3-on-surface-variant)]">
                      · {WHISPER_MODELS[activeWhisperModel].name}
                    </span>
                  )}
                </span>

                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--m3-primary)]">
                  {recorder.status === 'paused' ? (
                    <span className="text-[var(--m3-on-surface-variant)]">Paused</span>
                  ) : liveTranscriptUpdating ? (
                    <>
                      <RefreshCw className="h-3 w-3 animate-spin shrink-0" aria-hidden="true" />
                      <span>Updating…</span>
                    </>
                  ) : (
                    <span>Listening locally…</span>
                  )}
                </span>
              </div>

              {liveTranscriptError ? (
                <p
                  role="alert"
                  className="rounded-xl bg-[var(--m3-record-container)] px-3 py-2 text-xs font-medium text-[var(--m3-on-record-container)]"
                >
                  {liveTranscriptError}
                </p>
              ) : (
                <div
                  ref={liveScrollRef}
                  data-testid="live-transcript-text"
                  className="max-h-36 overflow-y-auto text-sm leading-relaxed text-[var(--m3-on-surface)]"
                >
                  {liveTranscriptText ? (
                    <p>{liveTranscriptText}</p>
                  ) : (
                    <p className="text-xs text-[var(--m3-on-surface-variant)]">
                      Listening to your voice feed locally… words appear every few seconds and a final full-audio pass will refine the text in Library when you stop.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Quiet architectural footer note */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--m3-outline-variant)]/70 pt-4 text-xs text-[var(--m3-on-surface-variant)]">
            <span>QML Profile: {platformDetails.layout}</span>
            <span>Seed: {followSystemTheme ? 'System Palette' : MATERIAL_THEME_SEEDS[seedId].label}</span>
          </div>
        </section>

        {/* Right Column: Recent Recordings */}
        <aside aria-label="Recent recordings" className="lg:col-span-5">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="text-lg font-semibold text-[var(--m3-on-surface)]">
              Recent Recordings
            </h2>
            <button
              type="button"
              onClick={onViewAllRecordings}
              className="text-sm font-semibold text-[var(--m3-primary)] hover:underline whitespace-nowrap"
            >
              View all ({recordings.length})
            </button>
          </div>

          {recentRecordings.length === 0 ? (
            <div className="rounded-3xl bg-[var(--m3-surface-low)] p-8 text-center">
              <p className="text-sm font-medium text-[var(--m3-on-surface)]">
                No recordings yet
              </p>
              <p className="mt-1 text-xs text-[var(--m3-on-surface-variant)]">
                Press Start recording to capture your first audio clip.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentRecordings.map((item) => (
                <RecordingCard
                  key={item.id}
                  item={item}
                  compact
                  isActive={activePlaybackId === item.id}
                  isPlaying={isPlaying}
                  playbackTimeMs={playbackTimeMs}
                  playbackRate={playbackRate}
                  onTogglePlay={onTogglePlay}
                  onSeek={onSeek}
                  onCyclePlaybackRate={onCyclePlaybackRate}
                  onToggleStar={onToggleStar}
                  onRename={onRename}
                  onDelete={onDelete}
                />
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
