import { useEffect, useState } from 'react';
import { Check, Cpu, Download, ShieldCheck, X } from 'lucide-react';
import {
  WHISPER_MODELS,
  WHISPER_MODEL_ORDER,
  type WhisperModelId,
} from '../utils/whisperLogic';

interface WhisperModelModalProps {
  open: boolean;
  mode?: 'transcribe' | 'live-setup' | 'settings';
  targetTitle?: string;
  installedModels: WhisperModelId[];
  activeModel: WhisperModelId | null;
  downloadingModel: WhisperModelId | null;
  downloadProgress: number;
  downloadStatus?: string | null;
  downloadError?: string | null;
  onConfirmModel: (modelId: WhisperModelId) => void;
  onClose: () => void;
}

export function WhisperModelModal({
  open,
  mode = 'transcribe',
  targetTitle,
  installedModels,
  activeModel,
  downloadingModel,
  downloadProgress,
  downloadStatus,
  downloadError,
  onConfirmModel,
  onClose,
}: WhisperModelModalProps) {
  const [selectedId, setSelectedId] = useState<WhisperModelId>(activeModel ?? 'tiny');

  useEffect(() => {
    if (open) {
      setSelectedId(activeModel ?? 'tiny');
    }
  }, [open, activeModel]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !downloadingModel) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, downloadingModel, onClose]);

  if (!open) return null;

  const selectedModel = WHISPER_MODELS[selectedId];
  const isSelectedInstalled = installedModels.includes(selectedId);
  const isDownloading = downloadingModel !== null;
  const activeDownloadSpec = downloadingModel ? WHISPER_MODELS[downloadingModel] : null;
  const downloadedMb = activeDownloadSpec
    ? Math.round((activeDownloadSpec.sizeMb * downloadProgress) / 100)
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="whisper-modal-title"
      onClick={() => {
        if (!isDownloading) onClose();
      }}
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-[28px] sm:rounded-[28px] bg-[var(--m3-surface)] px-5 pb-6 pt-3 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto"
      >
        {/* Mobile grab handle */}
        <div
          aria-hidden="true"
          className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--m3-outline-variant)] sm:hidden"
        />

        {/* Header */}
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="whisper-modal-title"
              className="text-xl font-bold tracking-tight text-[var(--m3-on-surface)]"
            >
              On-Device Speech to Text
            </h2>
            <p className="mt-1 text-xs sm:text-sm leading-snug text-[var(--m3-on-surface-variant)]">
              {mode === 'live-setup'
                ? 'Enable live on-device speech-to-text while recording (Whisper Tiny recommended)'
                : mode === 'settings'
                  ? 'Choose or switch your local Whisper model for on-device transcription'
                  : targetTitle
                    ? `Transcribe "${targetTitle}" offline with Whisper`
                    : 'Choose a local Whisper model for offline transcription'}
            </p>
          </div>
          <button
            type="button"
            disabled={isDownloading}
            onClick={onClose}
            aria-label="Close Whisper model setup"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)] disabled:opacity-40"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Privacy & Fully Local Details Card */}
        <div className="mb-4 rounded-2xl bg-[var(--m3-primary-container)]/55 p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--m3-on-primary-container)]"
              aria-hidden="true"
            />
            <div className="min-w-0 text-xs leading-relaxed text-[var(--m3-on-primary-container)]">
              <p className="font-semibold text-sm">
                100% Local · No Audio Cloud Upload
              </p>
              <p className="mt-1 opacity-90">
                Runs completely locally inside your browser via <span className="font-mono-tabular">ONNX WebAssembly</span> (and <span className="font-mono-tabular">whisper.cpp</span> on Debian/Android). Your audio never leaves your device—only the one-time open-source Whisper model is downloaded and cached offline.
              </p>
            </div>
          </div>
        </div>

        {/* Model Selection Radio List */}
        <div className="mb-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold text-[var(--m3-on-surface)]">
              Select Whisper Model
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-[var(--m3-on-surface-variant)]">
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Offline ONNX</span>
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label="Whisper local models"
            className="space-y-2"
          >
            {WHISPER_MODEL_ORDER.map((id) => {
              const model = WHISPER_MODELS[id];
              const isSelected = selectedId === id;
              const isInstalled = installedModels.includes(id);

              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isDownloading}
                  onClick={() => setSelectedId(id)}
                  className={`flex w-full items-start gap-3 rounded-2xl p-3.5 text-left transition-colors disabled:opacity-60 ${
                    isSelected
                      ? 'bg-[var(--m3-primary-container)]/75 ring-1 ring-[var(--m3-primary)]'
                      : 'bg-[var(--m3-surface-low)] hover:bg-[var(--m3-surface-container)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                      isSelected
                        ? 'border-[var(--m3-primary)] bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                        : 'border-[var(--m3-outline)]'
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--m3-on-surface)]">
                        {model.name}
                      </span>
                      <span className="font-mono-tabular text-xs font-medium text-[var(--m3-on-surface-variant)]">
                        {model.sizeLabel} · {model.speedLabel}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-[var(--m3-on-surface-variant)] leading-snug">
                      {model.description}
                    </p>

                    <div className="mt-1.5 flex items-center gap-2 text-[11px] font-medium">
                      <span className="font-mono-tabular text-[var(--m3-on-surface-variant)]">
                        {model.hfModelId}
                      </span>
                      {isInstalled ? (
                        <span className="text-[var(--m3-primary)] font-semibold">
                          · Cached locally
                        </span>
                      ) : model.recommended ? (
                        <span className="text-[var(--m3-primary)] font-semibold">
                          · Recommended
                        </span>
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Download Error Alert */}
        {downloadError && !isDownloading && (
          <p
            role="alert"
            data-testid="whisper-download-error"
            className="mb-4 rounded-2xl bg-[var(--m3-record-container)] px-4 py-3 text-xs font-medium leading-relaxed text-[var(--m3-on-record-container)]"
          >
            {downloadError}
          </p>
        )}

        {/* Download Progress Indicator */}
        {isDownloading && activeDownloadSpec && (
          <div
            aria-live="polite"
            data-testid="whisper-download-progress"
            className="mb-4 rounded-2xl bg-[var(--m3-surface-low)] p-3.5"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--m3-on-surface)]">
              <span className="truncate">
                {downloadStatus || `Downloading ${activeDownloadSpec.name}…`}
              </span>
              <span className="font-mono-tabular shrink-0">
                {downloadProgress}% ({downloadedMb} / {activeDownloadSpec.sizeMb} MB)
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--m3-surface-high)]">
              <div
                style={{ width: `${downloadProgress}%` }}
                className="h-full rounded-full bg-[var(--m3-primary)] transition-[width] duration-150"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--m3-on-surface-variant)]">
              {mode === 'live-setup'
                ? 'Caching locally in browser storage · live transcript enables automatically when ready'
                : mode === 'settings'
                  ? 'Caching locally in browser storage · active model updates automatically when ready'
                  : 'Caching locally in browser storage · transcription starts automatically when ready'}
            </p>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={isDownloading}
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full px-4 text-sm font-medium text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] disabled:opacity-40"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isDownloading}
            onClick={() => onConfirmModel(selectedId)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--m3-primary)] px-5 text-sm font-semibold text-[var(--m3-on-primary)] transition-opacity hover:opacity-92 disabled:opacity-60 whitespace-nowrap"
          >
            {isDownloading ? (
              <span>Downloading… {downloadProgress}%</span>
            ) : isSelectedInstalled ? (
              <span>
                {mode === 'live-setup'
                  ? `Enable with ${selectedModel.name}`
                  : mode === 'settings'
                    ? `Switch to ${selectedModel.name}`
                    : `Transcribe with ${selectedModel.name}`}
              </span>
            ) : (
              <>
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {mode === 'live-setup'
                    ? `Download & Enable (${selectedModel.sizeLabel})`
                    : mode === 'settings'
                      ? `Download & Switch (${selectedModel.sizeLabel})`
                      : `Download & Transcribe (${selectedModel.sizeLabel})`}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
