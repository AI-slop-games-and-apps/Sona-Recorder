import { useState } from 'react';
import {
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
import { WHISPER_MODELS } from '../utils/whisperLogic';

interface RecordingCardProps {
  item: RecordingItem;
  isActive: boolean;
  isPlaying: boolean;
  playbackTimeMs: number;
  playbackRate: number;
  compact?: boolean;
  showTranscribe?: boolean;
  isTranscribing?: boolean;
  transcribeProgress?: number;
  transcribeStatus?: string | null;
  transcribeError?: string | null;
  onTogglePlay: (item: RecordingItem) => void;
  onSeek: (timeMs: number) => void;
  onCyclePlaybackRate: () => void;
  onToggleStar: (id: string) => void;
  onRename: (id: string, newTitle: string) => void;
  onDelete: (id: string) => void;
  onRequestTranscribe?: (item: RecordingItem) => void;
  onOpenModelSelector?: (item: RecordingItem) => void;
}

export function RecordingCard({
  item,
  isActive,
  isPlaying,
  playbackTimeMs,
  playbackRate,
  compact = false,
  showTranscribe = false,
  isTranscribing = false,
  transcribeProgress = 0,
  transcribeStatus = null,
  transcribeError = null,
  onTogglePlay,
  onSeek,
  onCyclePlaybackRate,
  onToggleStar,
  onRename,
  onDelete,
  onRequestTranscribe,
  onOpenModelSelector,
}: RecordingCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(item.title);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  const progressRatio =
    isActive && item.durationMs > 0
      ? Math.max(0, Math.min(1, playbackTimeMs / item.durationMs))
      : 0;

  const formatInfo = AUDIO_FORMATS[item.format];
  const createdDate = new Date(item.createdAt).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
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

  const downloadExt = item.audioExtension ?? 'wav';

  const handleDownloadAudio = () => {
    if (!item.audioUrl) return;
    const link = document.createElement('a');
    link.href = item.audioUrl;
    link.download = sanitizeFilename(item.title, downloadExt);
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

  return (
    <article
      className={`rounded-3xl p-4 sm:p-5 transition-colors ${
        isActive
          ? 'bg-[var(--m3-primary-container)]/55'
          : 'bg-[var(--m3-surface-low)] hover:bg-[var(--m3-surface-container)]/75'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <button
          type="button"
          onClick={() => onTogglePlay(item)}
          aria-label={
            isActive && isPlaying
              ? `Pause ${item.title}`
              : `Play ${item.title}`
          }
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)] ${
            isActive
              ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
              : 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] hover:bg-[var(--m3-primary)] hover:text-[var(--m3-on-primary)]'
          }`}
        >
          {isActive && isPlaying ? (
            <Pause className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Play className="h-5 w-5 translate-x-0.5" aria-hidden="true" />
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
              <label htmlFor={`rename-${item.id}`} className="sr-only">
                Rename recording
              </label>
              <input
                id={`rename-${item.id}`}
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                autoFocus
                className="min-w-0 flex-1 rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface)] px-3 py-1.5 text-sm font-medium text-[var(--m3-on-surface)] focus:border-[var(--m3-primary)] focus:outline-none"
              />
              <button
                type="submit"
                aria-label={`Save name for ${item.title}`}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)]"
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
                className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-high)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          ) : (
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate text-base font-semibold text-[var(--m3-on-surface)]">
                  {item.title}
                </h3>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                  <span>{formatShortDuration(item.durationMs)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatInfo.shortLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{(item.sampleRate / 1000).toFixed(item.sampleRate === 44100 ? 1 : 0)} kHz</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatFileSize(item.sizeBytes)}</span>
                  {!compact && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{item.platform === 'android' ? 'Android' : 'Debian'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{createdDate}</span>
                    </>
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onToggleStar(item.id)}
                aria-label={
                  item.starred ? `Remove star from ${item.title}` : `Star ${item.title}`
                }
                aria-pressed={item.starred}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                  item.starred
                    ? 'text-[var(--m3-primary)]'
                    : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-high)]'
                }`}
              >
                <Star
                  className="h-4 w-4"
                  fill={item.starred ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              </button>
            </div>
          )}

          {/* Interactive waveform progress bar */}
          <div className="mt-3">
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
              className="flex h-10 cursor-pointer items-center gap-[2px] rounded-xl px-1 focus-visible:outline-2 focus-visible:outline-[var(--m3-primary)]"
            >
              {item.peaks.slice(0, compact ? 42 : 64).map((peak, idx, arr) => {
                const barRatio = idx / arr.length;
                const played = isActive && barRatio <= progressRatio;
                const barHeight = Math.max(4, Math.round(peak * 32));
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
          </div>

          {/* Small Transcribe button just below the waveform in Library expanded view */}
          {showTranscribe && onRequestTranscribe && (
            <div className="mt-2">
              {isTranscribing ? (
                <div className="space-y-1.5">
                  <div className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full bg-[var(--m3-primary-container)]/75 px-3 text-xs font-semibold text-[var(--m3-on-primary-container)]">
                    <RefreshCw className="h-3 w-3 animate-spin shrink-0" aria-hidden="true" />
                    <span>
                      {transcribeStatus || 'Transcribing locally…'} {transcribeProgress}%
                    </span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--m3-surface-high)]">
                    <div
                      style={{ width: `${transcribeProgress}%` }}
                      className="h-full rounded-full bg-[var(--m3-primary)] transition-[width] duration-150"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRequestTranscribe(item)}
                    aria-label={
                      item.transcript
                        ? `Re-transcribe ${item.title}`
                        : `Transcribe ${item.title}`
                    }
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-[var(--m3-primary-container)] px-3 text-xs font-semibold text-[var(--m3-on-primary-container)] transition-opacity hover:opacity-90 whitespace-nowrap"
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.transcript ? 'Re-transcribe' : 'Transcribe'}</span>
                  </button>

                  {item.transcript && onOpenModelSelector && (
                    <button
                      type="button"
                      onClick={() => onOpenModelSelector(item)}
                      className="inline-flex min-h-[32px] items-center rounded-full px-2.5 text-xs font-medium text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-high)] hover:text-[var(--m3-on-surface)] whitespace-nowrap"
                    >
                      Change model
                    </button>
                  )}
                </div>
              )}

              {transcribeError && !isTranscribing && (
                <p
                  role="alert"
                  className="mt-2 rounded-2xl bg-[var(--m3-record-container)] px-3 py-2 text-xs font-medium text-[var(--m3-on-record-container)]"
                >
                  {transcribeError}
                </p>
              )}
            </div>
          )}

          {/* Markers row when present */}
          {item.markers.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--m3-on-surface-variant)]">
              {item.markers.map((marker) => (
                <button
                  key={marker.id}
                  type="button"
                  onClick={() => {
                    if (!isActive) onTogglePlay(item);
                    onSeek(marker.timeMs);
                  }}
                  className="inline-flex items-center gap-1.5 py-1 text-left hover:text-[var(--m3-primary)] transition-colors"
                >
                  <Flag className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="font-mono-tabular">{formatShortDuration(marker.timeMs)}</span>
                  <span>{marker.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* Action footer */}
          <div className="mt-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 border-t border-[var(--m3-outline-variant)]/70 pt-2.5">
            <div className="flex items-center gap-2 text-xs font-mono-tabular text-[var(--m3-on-surface-variant)] whitespace-nowrap shrink-0">
              <span>
                {formatShortDuration(isActive ? playbackTimeMs : 0)} /{' '}
                {formatShortDuration(item.durationMs)}
              </span>
              {isActive && (
                <button
                  type="button"
                  onClick={onCyclePlaybackRate}
                  aria-label={`Playback speed ${playbackRate}x`}
                  className="rounded-lg px-1.5 py-0.5 text-xs font-semibold text-[var(--m3-primary)] hover:bg-[var(--m3-surface-high)]"
                >
                  {playbackRate}x
                </button>
              )}
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              {!isEditing && (
                <button
                  type="button"
                  onClick={() => {
                    setDraftTitle(item.title);
                    setIsEditing(true);
                  }}
                  aria-label={`Rename ${item.title}`}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-high)] hover:text-[var(--m3-on-surface)] whitespace-nowrap"
                >
                  <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Rename</span>
                </button>
              )}

              {item.audioUrl && (
                <button
                  type="button"
                  onClick={handleDownloadAudio}
                  aria-label={`Download ${item.title}`}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-high)] hover:text-[var(--m3-on-surface)] whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{downloadExt.toUpperCase()}</span>
                </button>
              )}

              {confirmDelete ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label={`Confirm delete ${item.title}`}
                    className="inline-flex min-h-[36px] items-center rounded-full bg-[var(--m3-record)] px-3 text-xs font-semibold text-[var(--m3-on-record)] whitespace-nowrap"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="inline-flex min-h-[36px] items-center rounded-full px-2 text-xs font-medium text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-high)] whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label={`Delete ${item.title}`}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-record-container)] hover:text-[var(--m3-on-record-container)] whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          </div>

          {/* Local Whisper Transcript shown at bottom once complete */}
          {showTranscribe && item.transcript && (
            <div
              data-testid={`card-transcript-${item.id}`}
              className="mt-3 rounded-2xl bg-[var(--m3-surface)] p-3.5"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--m3-on-surface-variant)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--m3-primary)] shrink-0" aria-hidden="true" />
                  <span>
                    {item.transcript.isLiveDraft
                      ? `Live draft · ${WHISPER_MODELS[item.transcript.modelId].name} (Refining…)`
                      : `Transcript · ${WHISPER_MODELS[item.transcript.modelId].name} (On-device)`}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={() => {
                    void handleCopyTranscript();
                  }}
                  aria-label={`Copy transcript for ${item.title}`}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-[var(--m3-surface-low)] px-2.5 text-[11px] font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]"
                >
                  {copiedTranscript ? (
                    <>
                      <Check className="h-3 w-3 text-[var(--m3-primary)]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-1.5 text-xs leading-relaxed text-[var(--m3-on-surface)]">
                {item.transcript.segments.map((seg, idx) => (
                  <p key={idx} className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isActive) onTogglePlay(item);
                        onSeek(seg.startMs);
                      }}
                      className="mt-0.5 shrink-0 font-mono-tabular text-[11px] font-semibold text-[var(--m3-primary)] hover:underline"
                    >
                      {formatShortDuration(seg.startMs)}
                    </button>
                    <span>{seg.text}</span>
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
