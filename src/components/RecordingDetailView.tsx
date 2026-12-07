import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileText,
  Flag,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  AUDIO_FORMATS,
  type RecordingItem,
  formatFileSize,
  formatShortDuration,
  sanitizeFilename,
} from '../utils/audioLogic';
import { WHISPER_MODELS, type WhisperModelId } from '../utils/whisperLogic';

interface RecordingDetailViewProps {
  item: RecordingItem;
  isActive: boolean;
  isPlaying: boolean;
  playbackTimeMs: number;
  playbackRate: number;
  isTranscribing: boolean;
  transcribeProgress: number;
  transcribeStatus?: string | null;
  transcribeError?: string | null;
  activeWhisperModel: WhisperModelId | null;
  onBack: () => void;
  onTogglePlay: (item: RecordingItem) => void;
  onSeek: (timeMs: number) => void;
  onCyclePlaybackRate: () => void;
  onToggleStar: (id: string) => void;
  onRename: (id: string, newTitle: string) => void;
  onDelete: (id: string) => void;
  onRequestTranscribe: (item: RecordingItem) => void;
  onOpenModelSelector: (item: RecordingItem) => void;
}

export function RecordingDetailView({
  item,
  isActive,
  isPlaying,
  playbackTimeMs,
  playbackRate,
  isTranscribing,
  transcribeProgress,
  transcribeStatus = null,
  transcribeError = null,
  activeWhisperModel,
  onBack,
  onTogglePlay,
  onSeek,
  onCyclePlaybackRate,
  onToggleStar,
  onRename,
  onDelete,
  onRequestTranscribe,
  onOpenModelSelector,
}: RecordingDetailViewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(item.title);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  const progressRatio =
    isActive && item.durationMs > 0
      ? Math.max(0, Math.min(1, playbackTimeMs / item.durationMs))
      : 0;

  const formatInfo = AUDIO_FORMATS[item.format];
  const recordedDateTime = new Date(item.createdAt).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const handleSaveTitle = () => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRename(item.id, trimmed);
    } else {
      setDraftTitle(item.title);
    }
    setIsEditing(false);
  };

  const handleDownloadAudio = () => {
    if (!item.audioUrl) return;
    const link = document.createElement('a');
    link.href = item.audioUrl;
    link.download = sanitizeFilename(item.title, item.audioExtension ?? 'wav');
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopyTranscript = async () => {
    if (!item.transcript) return;
    try {
      await navigator.clipboard.writeText(item.transcript.text);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
    setCopiedTranscript(true);
    setTimeout(() => setCopiedTranscript(false), 1800);
  };

  const transcriptModelSpec = item.transcript
    ? WHISPER_MODELS[item.transcript.modelId]
    : activeWhisperModel
      ? WHISPER_MODELS[activeWhisperModel]
      : null;

  return (
    <div
      data-testid="recording-detail-view"
      className="mx-auto max-w-4xl px-4 py-5 sm:py-6 pb-24 sm:px-6 lg:px-8 md:pb-10"
    >
      {/* Top Bar: Back + Star */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--m3-surface-low)] px-4 text-sm font-semibold text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Library</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleStar(item.id)}
            aria-label={
              item.starred ? `Remove star from ${item.title}` : `Star ${item.title}`
            }
            aria-pressed={item.starred}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
              item.starred
                ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                : 'bg-[var(--m3-surface-low)] text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]'
            }`}
          >
            <Star
              className="h-5 w-5"
              fill={item.starred ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>

          {item.audioUrl && (
            <button
              type="button"
              onClick={handleDownloadAudio}
              aria-label={`Download ${item.title}`}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--m3-surface-low)] text-[var(--m3-on-surface-variant)] transition-colors hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)]"
            >
              <Download className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Main Expanded Player Card */}
      <section className="rounded-[28px] bg-[var(--m3-surface-low)] p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <button
            type="button"
            onClick={() => onTogglePlay(item)}
            aria-label={
              isActive && isPlaying
                ? `Pause ${item.title}`
                : `Play ${item.title}`
            }
            className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)] ${
              isActive
                ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                : 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] hover:bg-[var(--m3-primary)] hover:text-[var(--m3-on-primary)]'
            }`}
          >
            {isActive && isPlaying ? (
              <Pause className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Play className="h-6 w-6 translate-x-0.5" aria-hidden="true" />
            )}
          </button>

          <div className="min-w-0 flex-1">
            {isEditing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSaveTitle();
                }}
                className="flex items-center gap-2"
              >
                <label htmlFor={`detail-rename-${item.id}`} className="sr-only">
                  Rename recording
                </label>
                <input
                  id={`detail-rename-${item.id}`}
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  autoFocus
                  className="min-w-0 flex-1 rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface)] px-3 py-2 text-base font-semibold text-[var(--m3-on-surface)] focus:border-[var(--m3-primary)] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label={`Save name for ${item.title}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)]"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Cancel rename"
                  onClick={() => {
                    setDraftTitle(item.title);
                    setIsEditing(false);
                  }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-high)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            ) : (
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--m3-on-surface)] break-words">
                  {item.title}
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-[var(--m3-on-surface-variant)] tabular-nums">
                  {recordedDateTime} · {item.platform === 'android' ? 'Android' : 'Debian'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Full-Width Interactive Waveform */}
        <div className="mt-5">
          <div
            role="slider"
            tabIndex={0}
            aria-label={`Seek position for ${item.title}`}
            aria-valuemin={0}
            aria-valuemax={Math.round(item.durationMs / 1000)}
            aria-valuenow={Math.round((isActive ? playbackTimeMs : 0) / 1000)}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              if (!isActive) {
                onTogglePlay(item);
              }
              onSeek(Math.round(ratio * item.durationMs));
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                onSeek(Math.min(item.durationMs, playbackTimeMs + 1000));
              } else if (e.key === 'ArrowLeft') {
                onSeek(Math.max(0, playbackTimeMs - 1000));
              }
            }}
            className="flex h-14 cursor-pointer items-center gap-[3px] rounded-2xl bg-[var(--m3-surface)]/80 px-3 focus-visible:outline-2 focus-visible:outline-[var(--m3-primary)]"
          >
            {item.peaks.slice(0, 64).map((peak, idx, arr) => {
              const barRatio = idx / arr.length;
              const played = isActive && barRatio <= progressRatio;
              const barHeight = Math.max(6, Math.round(peak * 42));
              return (
                <span
                  key={idx}
                  style={{ height: `${barHeight}px` }}
                  className={`flex-1 rounded-full transition-colors ${
                    played
                      ? 'bg-[var(--m3-primary)]'
                      : 'bg-[var(--m3-outline-variant)]'
                  }`}
                />
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between gap-3 text-xs font-mono-tabular text-[var(--m3-on-surface-variant)]">
            <span>
              {formatShortDuration(isActive ? playbackTimeMs : 0)} /{' '}
              {formatShortDuration(item.durationMs)}
            </span>

            <button
              type="button"
              onClick={onCyclePlaybackRate}
              aria-label={`Playback speed ${playbackRate}x`}
              className="rounded-full bg-[var(--m3-surface-container)] px-2.5 py-1 text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-surface-high)]"
            >
              {playbackRate}x speed
            </button>
          </div>
        </div>

        {/* Small Transcribe Button Right Below Waveform */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isTranscribing ? (
              <div className="inline-flex min-h-[34px] items-center gap-2 rounded-full bg-[var(--m3-primary-container)]/75 px-3.5 text-xs font-semibold text-[var(--m3-on-primary-container)]">
                <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span>
                  {transcribeStatus || 'Transcribing locally…'} {transcribeProgress}%
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onRequestTranscribe(item)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[var(--m3-primary-container)] px-3.5 text-xs font-semibold text-[var(--m3-on-primary-container)] transition-opacity hover:opacity-90 whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.transcript ? 'Re-transcribe' : 'Transcribe'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenModelSelector(item)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[var(--m3-surface-container)] px-3 text-xs font-medium text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-high)] hover:text-[var(--m3-on-surface)] whitespace-nowrap"
            >
              <span>
                {activeWhisperModel
                  ? `Model: ${WHISPER_MODELS[activeWhisperModel].name}`
                  : 'Whisper models'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1">
            {!isEditing && (
              <button
                type="button"
                onClick={() => {
                  setDraftTitle(item.title);
                  setIsEditing(true);
                }}
                aria-label={`Rename ${item.title}`}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 text-xs font-medium text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-high)] hover:text-[var(--m3-on-surface)] whitespace-nowrap"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Rename</span>
              </button>
            )}

            {confirmDelete ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onDelete(item.id);
                    onBack();
                  }}
                  aria-label={`Confirm delete ${item.title}`}
                  className="inline-flex min-h-[34px] items-center rounded-full bg-[var(--m3-record)] px-3 text-xs font-semibold text-[var(--m3-on-record)] whitespace-nowrap"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="inline-flex min-h-[34px] items-center rounded-full px-2.5 text-xs font-medium text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-high)]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label={`Delete ${item.title}`}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 text-xs font-medium text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-record-container)] hover:text-[var(--m3-on-record-container)] whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>

        {/* Live local transcription progress bar */}
        {isTranscribing && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--m3-surface-high)]">
            <div
              style={{ width: `${transcribeProgress}%` }}
              className="h-full rounded-full bg-[var(--m3-primary)] transition-[width] duration-150"
            />
          </div>
        )}

        {transcribeError && !isTranscribing && (
          <p
            role="alert"
            className="mt-3 rounded-2xl bg-[var(--m3-record-container)] px-3.5 py-2.5 text-xs font-medium text-[var(--m3-on-record-container)]"
          >
            {transcribeError}
          </p>
        )}
      </section>

      {/* Rich Audio & File Info Card */}
      <section className="mt-4 rounded-[28px] bg-[var(--m3-surface-low)] p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-[var(--m3-on-surface)]">
          Recording Details
        </h2>

        <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-3.5 sm:grid-cols-3 text-xs">
          <div>
            <dt className="text-[var(--m3-on-surface-variant)]">Audio Format</dt>
            <dd className="mt-0.5 font-semibold text-[var(--m3-on-surface)]">
              {formatInfo.label}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--m3-on-surface-variant)]">Sample Rate</dt>
            <dd className="mt-0.5 font-semibold font-mono-tabular text-[var(--m3-on-surface)]">
              {(item.sampleRate / 1000).toFixed(item.sampleRate === 44100 ? 1 : 0)} kHz · Mono
            </dd>
          </div>
          <div>
            <dt className="text-[var(--m3-on-surface-variant)]">File Size</dt>
            <dd className="mt-0.5 font-semibold font-mono-tabular text-[var(--m3-on-surface)]">
              {formatFileSize(item.sizeBytes)}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--m3-on-surface-variant)]">Duration</dt>
            <dd className="mt-0.5 font-semibold font-mono-tabular text-[var(--m3-on-surface)]">
              {formatShortDuration(item.durationMs)}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--m3-on-surface-variant)]">Platform</dt>
            <dd className="mt-0.5 font-semibold text-[var(--m3-on-surface)]">
              {item.platform === 'android' ? 'Android (AAudio)' : 'Debian (PipeWire)'}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--m3-on-surface-variant)]">Storage Location</dt>
            <dd className="mt-0.5 truncate font-semibold font-mono-tabular text-[var(--m3-on-surface)]">
              {item.platform === 'android' ? 'AppData/recordings' : '~/Music/SonaRecorder'}
            </dd>
          </div>
        </dl>

        {item.markers.length > 0 && (
          <div className="mt-4 border-t border-[var(--m3-outline-variant)]/70 pt-3.5">
            <h3 className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
              Timestamp Markers ({item.markers.length})
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {item.markers.map((marker) => (
                <button
                  key={marker.id}
                  type="button"
                  onClick={() => {
                    if (!isActive) onTogglePlay(item);
                    onSeek(marker.timeMs);
                  }}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[var(--m3-surface)] px-3 text-xs text-[var(--m3-on-surface)] hover:bg-[var(--m3-primary-container)] hover:text-[var(--m3-on-primary-container)] transition-colors"
                >
                  <Flag className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="font-mono-tabular font-semibold">
                    {formatShortDuration(marker.timeMs)}
                  </span>
                  <span>{marker.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Transcript Section at Bottom (shown once transcribed) */}
      {item.transcript && (
        <section
          data-testid="detail-transcript-panel"
          className="mt-4 rounded-[28px] bg-[var(--m3-surface-low)] p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--m3-on-surface)]">
                Transcript
              </h2>
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-[var(--m3-on-surface-variant)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--m3-primary)]" aria-hidden="true" />
                <span>
                  {transcriptModelSpec?.name ?? 'Whisper'} · {item.transcript.language} · Processed locally
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                void handleCopyTranscript();
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--m3-surface-container)] px-3.5 text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-high)]"
            >
              {copiedTranscript ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--m3-primary)]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-4 space-y-2.5 rounded-2xl bg-[var(--m3-surface)] p-4">
            {item.transcript.segments.map((seg, idx) => (
              <div key={idx} className="flex items-start gap-3 text-sm leading-relaxed">
                <button
                  type="button"
                  onClick={() => {
                    if (!isActive) onTogglePlay(item);
                    onSeek(seg.startMs);
                  }}
                  className="mt-0.5 shrink-0 rounded-md bg-[var(--m3-surface-low)] px-2 py-0.5 font-mono-tabular text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-primary-container)]"
                >
                  {formatShortDuration(seg.startMs)}
                </button>
                <p className="text-[var(--m3-on-surface)]">{seg.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
