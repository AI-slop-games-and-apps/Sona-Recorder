import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  LayoutGrid,
  Mic,
  Rows2,
  Rows3,
  Search,
  X,
} from 'lucide-react';
import {
  type RecordingFilter,
  type RecordingItem,
  type RecordingSort,
  filterAndSortRecordings,
  formatFileSize,
  formatShortDuration,
} from '../utils/audioLogic';
import { BriefRecordingRow } from './BriefRecordingRow';
import { RecordingCard } from './RecordingCard';
import { RecordingDetailView } from './RecordingDetailView';
import type { WhisperModelId } from '../utils/whisperLogic';

export type LibraryViewMode = 'expanded' | 'brief';

interface RecordingsViewProps {
  recordings: RecordingItem[];
  activePlaybackId: string | null;
  isPlaying: boolean;
  playbackTimeMs: number;
  playbackRate: number;
  activeWhisperModel: WhisperModelId | null;
  transcribingId: string | null;
  transcribeProgress: number;
  transcribeStatus?: string | null;
  transcribeError?: { recordingId: string; message: string } | null;
  onStartNewRecording: () => void;
  onTogglePlay: (item: RecordingItem) => void;
  onSeek: (timeMs: number) => void;
  onCyclePlaybackRate: () => void;
  onToggleStar: (id: string) => void;
  onRename: (id: string, newTitle: string) => void;
  onDelete: (id: string) => void;
  onRequestTranscribe: (item: RecordingItem) => void;
  onOpenModelSelector: (item: RecordingItem) => void;
}

const SORT_OPTIONS: Array<{ id: RecordingSort; label: string }> = [
  { id: 'newest', label: 'Newest first' },
  { id: 'longest', label: 'Longest first' },
  { id: 'name', label: 'Name (A–Z)' },
];

export function RecordingsView({
  recordings,
  activePlaybackId,
  isPlaying,
  playbackTimeMs,
  playbackRate,
  activeWhisperModel,
  transcribingId,
  transcribeProgress,
  transcribeStatus,
  transcribeError,
  onStartNewRecording,
  onTogglePlay,
  onSeek,
  onCyclePlaybackRate,
  onToggleStar,
  onRename,
  onDelete,
  onRequestTranscribe,
  onOpenModelSelector,
}: RecordingsViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<RecordingFilter>('all');
  const [sort, setSort] = useState<RecordingSort>('newest');
  const [viewMode, setViewMode] = useState<LibraryViewMode>('expanded');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);

  const viewMenuRef = useRef<HTMLDivElement | null>(null);
  const desktopViewMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!viewMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        !viewMenuRef.current?.contains(target) &&
        !desktopViewMenuRef.current?.contains(target)
      ) {
        setViewMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewMenuOpen(false);
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [viewMenuOpen]);

  const filteredRecordings = useMemo(
    () => filterAndSortRecordings(recordings, query, filter, sort),
    [recordings, query, filter, sort]
  );

  const totalDurationMs = useMemo(
    () => recordings.reduce((acc, item) => acc + item.durationMs, 0),
    [recordings]
  );
  const totalBytes = useMemo(
    () => recordings.reduce((acc, item) => acc + item.sizeBytes, 0),
    [recordings]
  );

  const selectedDetailItem = useMemo(
    () => (selectedDetailId ? recordings.find((r) => r.id === selectedDetailId) ?? null : null),
    [recordings, selectedDetailId]
  );

  if (selectedDetailItem) {
    return (
      <RecordingDetailView
        item={selectedDetailItem}
        isActive={activePlaybackId === selectedDetailItem.id}
        isPlaying={isPlaying}
        playbackTimeMs={playbackTimeMs}
        playbackRate={playbackRate}
        isTranscribing={transcribingId === selectedDetailItem.id}
        transcribeProgress={transcribingId === selectedDetailItem.id ? transcribeProgress : 0}
        transcribeStatus={transcribingId === selectedDetailItem.id ? transcribeStatus : null}
        transcribeError={
          transcribeError?.recordingId === selectedDetailItem.id ? transcribeError.message : null
        }
        activeWhisperModel={activeWhisperModel}
        onBack={() => setSelectedDetailId(null)}
        onTogglePlay={onTogglePlay}
        onSeek={onSeek}
        onCyclePlaybackRate={onCyclePlaybackRate}
        onToggleStar={onToggleStar}
        onRename={onRename}
        onDelete={onDelete}
        onRequestTranscribe={onRequestTranscribe}
        onOpenModelSelector={onOpenModelSelector}
      />
    );
  }

  const renderViewDropdown = () => (
    <div
      role="menu"
      aria-label="Sort and view options"
      className="absolute right-0 top-full z-40 mt-2 w-64 rounded-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] p-3 shadow-lg"
    >
      {/* Sort section */}
      <div className="px-2 pb-1.5 pt-1 text-xs font-semibold text-[var(--m3-on-surface-variant)]">
        Sort by
      </div>
      <div className="space-y-0.5">
        {SORT_OPTIONS.map((opt) => {
          const active = sort === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="menuitemradio"
              aria-checked={active}
              onClick={() => {
                setSort(opt.id);
              }}
              className={`flex min-h-[40px] w-full items-center justify-between rounded-2xl px-3 text-sm transition-colors ${
                active
                  ? 'bg-[var(--m3-primary-container)]/70 font-semibold text-[var(--m3-on-primary-container)]'
                  : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
              }`}
            >
              <span>{opt.label}</span>
              {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {/* Hairline divider + View mode two buttons */}
      <div className="my-2.5 border-t border-[var(--m3-outline-variant)]/80" />

      <div className="px-2 pb-2 text-xs font-semibold text-[var(--m3-on-surface-variant)]">
        View
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-pressed={viewMode === 'brief'}
          onClick={() => {
            setViewMode('brief');
            setViewMenuOpen(false);
          }}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            viewMode === 'brief'
              ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
              : 'bg-[var(--m3-surface-low)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
          }`}
        >
          <Rows3 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Brief view</span>
        </button>

        <button
          type="button"
          aria-pressed={viewMode === 'expanded'}
          onClick={() => {
            setViewMode('expanded');
            setViewMenuOpen(false);
          }}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
            viewMode === 'expanded'
              ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
              : 'bg-[var(--m3-surface-low)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
          }`}
        >
          <Rows2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Expanded view</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:py-6 pb-24 sm:px-6 lg:px-8 md:pb-10">
      {/* Small screen header: Heading says "Library" and right next to it just 2 icons (Search & View) */}
      <div className="mb-4 md:hidden">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--m3-on-surface)]">
            Library
          </h1>

          <div className="relative flex items-center gap-2" ref={viewMenuRef}>
            <button
              type="button"
              aria-label="Search library"
              aria-expanded={mobileSearchOpen}
              onClick={() => {
                setViewMenuOpen(false);
                setMobileSearchOpen((prev) => {
                  if (prev) setQuery('');
                  return !prev;
                });
              }}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                mobileSearchOpen
                  ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                  : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-high)]'
              }`}
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="View options"
              aria-haspopup="menu"
              aria-expanded={viewMenuOpen}
              onClick={() => setViewMenuOpen((prev) => !prev)}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                viewMenuOpen
                  ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                  : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-high)]'
              }`}
            >
              <LayoutGrid className="h-5 w-5" aria-hidden="true" />
            </button>

            {viewMenuOpen && renderViewDropdown()}
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="relative mt-3">
            <label htmlFor="mobile-recordings-search" className="sr-only">
              Search recordings
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--m3-on-surface-variant)]"
              aria-hidden="true"
            />
            <input
              id="mobile-recordings-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
              placeholder="Search recordings"
              className="h-11 w-full rounded-full bg-[var(--m3-surface-low)] pl-10 pr-10 text-sm text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:outline-2 focus:outline-[var(--m3-primary)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Desktop header (md+) */}
      <div className="hidden md:block">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--m3-on-surface)]">
              Library
            </h1>
            <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)] tabular-nums">
              {recordings.length} {recordings.length === 1 ? 'file' : 'files'} ·{' '}
              {formatShortDuration(totalDurationMs)} total · {formatFileSize(totalBytes)}
            </p>
          </div>

          <button
            type="button"
            onClick={onStartNewRecording}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--m3-primary-container)] px-5 text-sm font-semibold text-[var(--m3-on-primary-container)] transition-opacity hover:opacity-90 whitespace-nowrap"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>New recording</span>
          </button>
        </div>

        {/* Desktop Search, filter, and View/Sort dropdown bar */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <label htmlFor="recordings-search" className="sr-only">
              Search recordings
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--m3-on-surface-variant)]"
              aria-hidden="true"
            />
            <input
              id="recordings-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, marker, or format"
              className="h-11 w-full rounded-full bg-[var(--m3-surface-low)] pl-10 pr-10 text-sm text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:outline-2 focus:outline-[var(--m3-primary)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label="Filter recordings"
              className="inline-flex items-center rounded-full bg-[var(--m3-surface-container)] p-1"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'starred', label: 'Starred' },
                  { id: 'marked', label: 'Marked' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={filter === opt.id}
                  onClick={() => setFilter(opt.id)}
                  className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    filter === opt.id
                      ? 'bg-[var(--m3-surface-elevated)] text-[var(--m3-on-surface)] shadow-xs'
                      : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative" ref={desktopViewMenuRef}>
              <button
                type="button"
                aria-label="View options"
                aria-haspopup="menu"
                aria-expanded={viewMenuOpen}
                onClick={() => setViewMenuOpen((prev) => !prev)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                  viewMenuOpen
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                    : 'bg-[var(--m3-surface-low)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
                }`}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                <span>View</span>
              </button>

              {viewMenuOpen && renderViewDropdown()}
            </div>
          </div>
        </div>
      </div>

      {viewMode === 'brief' && filteredRecordings.length > 0 && (
        <p className="mb-3 text-xs text-[var(--m3-on-surface-variant)]">
          Tap a recording for details &amp; transcription · Long press for actions.
        </p>
      )}

      {filteredRecordings.length === 0 ? (
        <div className="rounded-3xl bg-[var(--m3-surface-low)] px-6 py-14 text-center">
          <p className="text-base font-semibold text-[var(--m3-on-surface)]">
            {recordings.length === 0
              ? 'No recordings saved yet'
              : 'No recordings match your search'}
          </p>
          <p className="mt-1.5 text-sm text-[var(--m3-on-surface-variant)]">
            {recordings.length === 0
              ? 'Capture your first clip from the Recorder tab.'
              : 'Try clearing the search query or switching the filter to All.'}
          </p>
          {recordings.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="mt-4 inline-flex min-h-[40px] items-center rounded-full bg-[var(--m3-primary)] px-5 text-xs font-semibold text-[var(--m3-on-primary)]"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : viewMode === 'brief' ? (
        <div data-testid="library-brief-list" className="space-y-2">
          {filteredRecordings.map((item) => (
            <BriefRecordingRow
              key={item.id}
              item={item}
              isActive={activePlaybackId === item.id}
              isPlaying={isPlaying}
              onTogglePlay={onTogglePlay}
              onOpenDetail={(recording) => setSelectedDetailId(recording.id)}
              onRename={onRename}
              onDelete={onDelete}
            />
          ))}
        </div>
      ) : (
        <div data-testid="library-expanded-list" className="space-y-3">
          {filteredRecordings.map((item) => (
            <RecordingCard
              key={item.id}
              item={item}
              isActive={activePlaybackId === item.id}
              isPlaying={isPlaying}
              playbackTimeMs={playbackTimeMs}
              playbackRate={playbackRate}
              showTranscribe
              isTranscribing={transcribingId === item.id}
              transcribeProgress={transcribingId === item.id ? transcribeProgress : 0}
              transcribeStatus={transcribingId === item.id ? transcribeStatus : null}
              transcribeError={
                transcribeError?.recordingId === item.id ? transcribeError.message : null
              }
              onTogglePlay={onTogglePlay}
              onSeek={onSeek}
              onCyclePlaybackRate={onCyclePlaybackRate}
              onToggleStar={onToggleStar}
              onRename={onRename}
              onDelete={onDelete}
              onRequestTranscribe={onRequestTranscribe}
              onOpenModelSelector={onOpenModelSelector}
            />
          ))}
        </div>
      )}
    </div>
  );
}
