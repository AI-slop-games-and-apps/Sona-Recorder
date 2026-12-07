import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Download,
  FileText,
  Flag,
  Pause,
  Pencil,
  Play,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  AUDIO_FORMATS,
  type RecordingItem,
  formatShortDuration,
  sanitizeFilename,
} from '../utils/audioLogic';

interface BriefRecordingRowProps {
  item: RecordingItem;
  isActive: boolean;
  isPlaying: boolean;
  onTogglePlay: (item: RecordingItem) => void;
  onOpenDetail: (item: RecordingItem) => void;
  onRename: (id: string, newTitle: string) => void;
  onDelete: (id: string) => void;
}

const LONG_PRESS_MS = 450;

export function BriefRecordingRow({
  item,
  isActive,
  isPlaying,
  onTogglePlay,
  onOpenDetail,
  onRename,
  onDelete,
}: BriefRecordingRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(item.title);

  const pressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const longPressedRef = useRef(false);

  const clearPressTimer = () => {
    if (pressTimerRef.current !== null) {
      clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    startPointRef.current = null;
  };

  useEffect(() => {
    return () => clearPressTimer();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [menuOpen]);

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    // Do not start long-press when interacting with buttons or inputs inside the row
    if ((e.target as HTMLElement).closest('button, input')) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    longPressedRef.current = false;
    clearPressTimer();
    startPointRef.current = { x: e.clientX, y: e.clientY };
    pressTimerRef.current = setTimeout(() => {
      pressTimerRef.current = null;
      longPressedRef.current = true;
      setMenuOpen(true);
    }, LONG_PRESS_MS);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!startPointRef.current) return;
    const dx = Math.abs(e.clientX - startPointRef.current.x);
    const dy = Math.abs(e.clientY - startPointRef.current.y);
    if (dx > 10 || dy > 10) {
      clearPressTimer();
    }
  };

  const handleRowClick = (e: React.MouseEvent<HTMLElement>) => {
    if (isEditing) return;
    if ((e.target as HTMLElement).closest('button, input')) return;
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    onOpenDetail(item);
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('input')) return;
    e.preventDefault();
    clearPressTimer();
    longPressedRef.current = true;
    setMenuOpen(true);
  };

  const handleSaveTitle = () => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRename(item.id, trimmed);
    } else {
      setDraftTitle(item.title);
    }
    setIsEditing(false);
  };

  const handleDownload = () => {
    if (item.audioUrl) {
      const link = document.createElement('a');
      link.href = item.audioUrl;
      link.download = sanitizeFilename(item.title, item.audioExtension ?? 'wav');
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
    setMenuOpen(false);
  };

  const formatInfo = AUDIO_FORMATS[item.format];
  const markersLabel =
    item.markers.length > 0
      ? `${item.markers.length} ${item.markers.length === 1 ? 'marker' : 'markers'}`
      : null;

  return (
    <>
      <article
        data-testid={`brief-item-${item.id}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={clearPressTimer}
        onPointerCancel={clearPressTimer}
        onPointerLeave={clearPressTimer}
        onClick={handleRowClick}
        onContextMenu={handleContextMenu}
        className={`cursor-pointer select-none overflow-hidden rounded-2xl px-4 py-3.5 transition-colors ${
          isActive
            ? 'bg-[var(--m3-primary-container)]/55'
            : 'bg-[var(--m3-surface-low)] hover:bg-[var(--m3-surface-container)]/75'
        }`}
      >
        <div className="flex items-center gap-3.5">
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
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 translate-x-0.5" aria-hidden="true" />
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
                <label htmlFor={`brief-rename-${item.id}`} className="sr-only">
                  Rename recording
                </label>
                <input
                  id={`brief-rename-${item.id}`}
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  autoFocus
                  className="min-w-0 flex-1 rounded-xl border border-[var(--m3-outline)] bg-[var(--m3-surface)] px-3 py-1.5 text-sm font-medium text-[var(--m3-on-surface)] focus:border-[var(--m3-primary)] focus:outline-none"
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
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <h3 className="truncate text-[15px] font-semibold text-[var(--m3-on-surface)]">
                      {item.title}
                    </h3>
                    {item.starred && (
                      <Star
                        className="h-3.5 w-3.5 shrink-0 text-[var(--m3-primary)]"
                        fill="currentColor"
                        aria-label="Starred"
                      />
                    )}
                  </div>
                  <span className="font-mono-tabular text-xs font-medium text-[var(--m3-on-surface-variant)] shrink-0">
                    {formatShortDuration(item.durationMs)}
                  </span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                  <span className="whitespace-nowrap">{formatInfo.shortLabel}</span>
                  {markersLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[var(--m3-primary)] font-medium whitespace-nowrap">
                        <Flag className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{markersLabel}</span>
                      </span>
                    </>
                  )}
                  {item.transcript && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[var(--m3-primary)] font-medium whitespace-nowrap">
                        <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>Transcript</span>
                      </span>
                    </>
                  )}
                </div>
              </>
            )}
          </div>

          {!isEditing && (
            <ChevronRight
              className="h-4 w-4 shrink-0 text-[var(--m3-on-surface-variant)]/70"
              aria-hidden="true"
            />
          )}
        </div>
      </article>

      {/* Material 3 Long-Press Action Sheet (Delete, Download, Rename) */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Actions for ${item.title}`}
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-t-[28px] sm:rounded-[28px] bg-[var(--m3-surface)] p-5 shadow-xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--m3-outline-variant)] sm:hidden" />

            <div className="mb-3 px-2">
              <p className="truncate text-base font-semibold text-[var(--m3-on-surface)]">
                {item.title}
              </p>
              <p className="mt-0.5 text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                {formatShortDuration(item.durationMs)} · {formatInfo.shortLabel}
              </p>
            </div>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setDraftTitle(item.title);
                  setIsEditing(true);
                }}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-2xl px-3.5 text-left text-sm font-medium text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)]"
              >
                <Pencil className="h-4 w-4 text-[var(--m3-on-surface-variant)]" aria-hidden="true" />
                <span>Rename</span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-2xl px-3.5 text-left text-sm font-medium text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)]"
              >
                <Download className="h-4 w-4 text-[var(--m3-on-surface-variant)]" aria-hidden="true" />
                <span>Download</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(item.id);
                }}
                className="flex min-h-[48px] w-full items-center gap-3 rounded-2xl px-3.5 text-left text-sm font-semibold text-[var(--m3-record)] transition-colors hover:bg-[var(--m3-record-container)]/60"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Delete</span>
              </button>
            </div>

            <div className="mt-3 border-t border-[var(--m3-outline-variant)]/70 pt-2">
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-full text-sm font-medium text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
