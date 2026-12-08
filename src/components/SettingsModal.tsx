import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight, Cpu, Download, ShieldCheck, X } from 'lucide-react';
import type { InputSourceMode } from '../hooks/useAudioRecorder';
import { GPLV3_LICENSE_TEXT } from '../qt/licenseText';
import { MATERIAL_THEME_SEEDS, type ThemeSeedId } from '../qt/themeTokens';
import {
  AUDIO_FORMATS,
  type AudioFormatId,
  type SampleRateHz,
} from '../utils/audioLogic';
import { WHISPER_MODELS, type WhisperModelId } from '../utils/whisperLogic';

type SettingsTab = 'audio' | 'appearance' | 'about';
type AboutSubpage = null | 'storage' | 'about-app' | 'license';

interface SettingsModalProps {
  open: boolean;
  format: AudioFormatId;
  sampleRate: SampleRateHz;
  inputMode: InputSourceMode;
  seedId: ThemeSeedId;
  isDark: boolean;
  followSystemTheme: boolean;
  systemAccentHex: string | null;
  activeWhisperModel: WhisperModelId | null;
  installedWhisperModels: WhisperModelId[];
  suppressEscape?: boolean;
  onChangeFormat: (format: AudioFormatId) => void;
  onChangeSampleRate: (rate: SampleRateHz) => void;
  onChangeInputMode: (mode: InputSourceMode) => void;
  onChangeSeedId: (seed: ThemeSeedId) => void;
  onToggleDark: () => void;
  onToggleFollowSystemTheme: () => void;
  onOpenWhisperModelSwitch: () => void;
  onOpenQtCode: () => void;
  onOpenBuildGuide: () => void;
  onExportZip: () => void;
  onClose: () => void;
}

const SAMPLE_RATES: SampleRateHz[] = [16000, 44100, 48000];

const SETTINGS_TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: 'audio', label: 'Audio' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'about', label: 'About' },
];

export function SettingsModal({
  open,
  format,
  sampleRate,
  inputMode,
  seedId,
  isDark,
  followSystemTheme,
  systemAccentHex,
  activeWhisperModel,
  installedWhisperModels,
  suppressEscape = false,
  onChangeFormat,
  onChangeSampleRate,
  onChangeInputMode,
  onChangeSeedId,
  onToggleDark,
  onToggleFollowSystemTheme,
  onOpenWhisperModelSwitch,
  onOpenQtCode,
  onOpenBuildGuide,
  onExportZip,
  onClose,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('audio');
  const [aboutSubpage, setAboutSubpage] = useState<AboutSubpage>(null);

  useEffect(() => {
    if (!open) {
      setAboutSubpage(null);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !suppressEscape) {
        if (aboutSubpage) {
          setAboutSubpage(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [aboutSubpage, open, onClose, suppressEscape]);

  if (!open) return null;

  const handleDownloadLicense = () => {
    const blob = new Blob([GPLV3_LICENSE_TEXT], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'LICENSE';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-dialog-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-[28px] sm:rounded-[28px] bg-[var(--m3-surface)] px-5 pb-6 pt-3 sm:p-6 shadow-xl max-h-[88vh] overflow-y-auto"
      >
        {/* Mobile bottom-sheet grab handle */}
        <div
          aria-hidden="true"
          className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--m3-outline-variant)] sm:hidden"
        />

        {/* Header */}
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2
              id="settings-dialog-title"
              className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--m3-on-surface)]"
            >
              Recorder Settings
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[var(--m3-on-surface-variant)]">
              Customize audio format, theme, storage, and source details
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Material 3 Rounded Pill Tab Strip */}
        <div
          role="tablist"
          aria-label="Settings sections"
          className="mb-5 grid grid-cols-3 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] p-1"
        >
          {SETTINGS_TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setActiveTab(tab.id);
                  setAboutSubpage(null);
                }}
                className={`min-h-[40px] rounded-full px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-semibold'
                    : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Audio */}
        {activeTab === 'audio' && (
          <div className="space-y-5">
            <div>
              <label
                htmlFor="settings-audio-format"
                className="block text-sm font-semibold text-[var(--m3-on-surface)]"
              >
                Audio Format
              </label>
              <select
                id="settings-audio-format"
                value={format}
                onChange={(e) => onChangeFormat(e.target.value as AudioFormatId)}
                className="mt-2 h-11 w-full rounded-2xl bg-[var(--m3-surface-low)] px-4 text-sm font-medium text-[var(--m3-on-surface)] focus:outline-2 focus:outline-[var(--m3-primary)]"
              >
                {(Object.keys(AUDIO_FORMATS) as AudioFormatId[]).map((id) => (
                  <option key={id} value={id}>
                    {AUDIO_FORMATS[id].label}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-[var(--m3-on-surface-variant)]">
                {AUDIO_FORMATS[format].description}
              </p>
            </div>

            <div>
              <p className="text-sm font-semibold text-[var(--m3-on-surface)]">Sample Rate</p>
              <div
                role="group"
                aria-label="Sample rate"
                className="mt-2 grid grid-cols-3 gap-2"
              >
                {SAMPLE_RATES.map((rate) => {
                  const active = sampleRate === rate;
                  return (
                    <button
                      key={rate}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeSampleRate(rate)}
                      className={`min-h-[44px] rounded-2xl text-sm font-semibold tabular-nums transition-colors ${
                        active
                          ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                          : 'bg-[var(--m3-surface-low)] text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]'
                      }`}
                    >
                      {rate === 44100 ? '44.1 kHz' : `${rate / 1000} kHz`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-[var(--m3-on-surface)]">
                Browser Input Mode
              </p>
              <div
                role="group"
                aria-label="Browser input source"
                className="mt-2 grid grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  aria-pressed={inputMode === 'auto'}
                  onClick={() => onChangeInputMode('auto')}
                  className={`min-h-[44px] rounded-2xl px-3 text-xs font-semibold transition-colors ${
                    inputMode === 'auto'
                      ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                      : 'bg-[var(--m3-surface-low)] text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]'
                  }`}
                >
                  Live Microphone
                </button>
                <button
                  type="button"
                  aria-pressed={inputMode === 'demo'}
                  onClick={() => onChangeInputMode('demo')}
                  className={`min-h-[44px] rounded-2xl px-3 text-xs font-semibold transition-colors ${
                    inputMode === 'demo'
                      ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                      : 'bg-[var(--m3-surface-low)] text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]'
                  }`}
                >
                  Acoustic Test Signal
                </button>
              </div>
              <p className="mt-1.5 text-xs text-[var(--m3-on-surface-variant)]">
                Live Microphone records real device audio only. Choose Acoustic Test Signal to test playback without a mic.
              </p>
            </div>

            {/* On-Device Whisper Model Section */}
            <div className="border-t border-[var(--m3-outline-variant)]/55 pt-4">
              <p className="text-sm font-semibold text-[var(--m3-on-surface)]">
                Whisper Model
              </p>
              <p className="mt-1 flex items-start gap-1.5 text-xs leading-snug text-[var(--m3-on-surface-variant)]">
                <ShieldCheck
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--m3-primary)]"
                  aria-hidden="true"
                />
                <span>
                  Running completely on-device. No audio or transcript data leaves your device.
                </span>
              </p>

              <div className="mt-2.5 flex items-center justify-between gap-3 rounded-2xl bg-[var(--m3-surface-low)] px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]"
                  >
                    <Cpu className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-tight text-[var(--m3-on-surface)]">
                      {activeWhisperModel
                        ? WHISPER_MODELS[activeWhisperModel].name
                        : 'Not downloaded'}
                    </p>
                    <p className="mt-0.5 text-xs leading-snug text-[var(--m3-on-surface-variant)]">
                      {activeWhisperModel
                        ? `${WHISPER_MODELS[activeWhisperModel].sizeLabel} · ${WHISPER_MODELS[activeWhisperModel].speedLabel} · Local`
                        : installedWhisperModels.length > 0
                          ? `${installedWhisperModels.length} local model ready`
                          : 'Local offline speech-to-text'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onOpenWhisperModelSwitch}
                  className="inline-flex min-h-[38px] shrink-0 items-center rounded-full bg-[var(--m3-primary-container)] px-3.5 text-xs font-semibold text-[var(--m3-on-primary-container)] transition-opacity hover:opacity-90 whitespace-nowrap"
                >
                  {activeWhisperModel ? 'Switch' : 'Choose'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Appearance */}
        {activeTab === 'appearance' && (
          <div className="space-y-4">
            {/* Follow System Theme & Accent Palette */}
            <div className="rounded-2xl bg-[var(--m3-surface-low)] px-4 py-3.5">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--m3-on-surface)]">
                    Follow System Theme &amp; Accent
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--m3-on-surface-variant)] leading-snug">
                    Uses Debian (xdg-desktop-portal) or Android (Material You) theme &amp; accent palette
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={followSystemTheme}
                  aria-label="Follow system theme and accent"
                  onClick={onToggleFollowSystemTheme}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                    followSystemTheme
                      ? 'bg-[var(--m3-primary)]'
                      : 'bg-[var(--m3-outline-variant)]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-[var(--m3-surface)] transition-transform ${
                      followSystemTheme ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {followSystemTheme && (
                <div className="mt-3 flex items-center gap-2 border-t border-[var(--m3-outline-variant)]/60 pt-2.5 text-xs text-[var(--m3-on-surface-variant)]">
                  <span
                    aria-hidden="true"
                    style={{
                      backgroundColor:
                        systemAccentHex ?? MATERIAL_THEME_SEEDS[seedId].swatch,
                    }}
                    className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-black/10"
                  />
                  <span>
                    Synced to System {isDark ? 'Dark' : 'Light'}
                    {systemAccentHex ? ` · Accent ${systemAccentHex}` : ' · OS Palette'}
                  </span>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--m3-on-surface)]">
                  Material 3 Color Seed
                </p>
                {followSystemTheme && (
                  <span className="text-xs text-[var(--m3-on-surface-variant)]">
                    Tap any swatch for manual palette
                  </span>
                )}
              </div>
              <div
                role="group"
                aria-label="Material 3 color seed"
                className={`mt-2 grid grid-cols-2 gap-2 transition-opacity ${
                  followSystemTheme ? 'opacity-75' : 'opacity-100'
                }`}
              >
                {(Object.keys(MATERIAL_THEME_SEEDS) as ThemeSeedId[]).map((id) => {
                  const seed = MATERIAL_THEME_SEEDS[id];
                  const active = !followSystemTheme && seedId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeSeedId(id)}
                      className={`flex min-h-[44px] items-center gap-2.5 rounded-2xl px-3.5 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-semibold'
                          : 'bg-[var(--m3-surface-low)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: seed.swatch }}
                        className="h-4 w-4 shrink-0 rounded-full"
                      />
                      <span>{seed.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl bg-[var(--m3-surface-low)] px-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-[var(--m3-on-surface)]">Dark Theme</p>
                <p className="text-xs text-[var(--m3-on-surface-variant)]">
                  {followSystemTheme
                    ? 'Following system color scheme (toggle to override)'
                    : 'Updates MaterialTheme.qml default appearance'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isDark}
                aria-label="Toggle dark theme"
                onClick={onToggleDark}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                  isDark ? 'bg-[var(--m3-primary)]' : 'bg-[var(--m3-outline-variant)]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-[var(--m3-surface)] transition-transform ${
                    isDark ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        )}

        {/* Tab 3: About (grouped Material 3 list matching reference screenshot) */}
        {activeTab === 'about' && aboutSubpage === null && (
          <div className="overflow-hidden rounded-3xl bg-[var(--m3-surface-low)] divide-y divide-[var(--m3-outline-variant)]/60">
            <button
              type="button"
              onClick={() => setAboutSubpage('storage')}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--m3-surface-container)]/75"
            >
              <div className="min-w-0">
                <p className="text-base font-semibold text-[var(--m3-on-surface)]">
                  Storage Policy
                </p>
                <p className="mt-0.5 text-sm text-[var(--m3-on-surface-variant)] leading-snug">
                  Web keeps clips in session memory; Android &amp; Debian save into dedicated folders.
                </p>
              </div>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-[var(--m3-on-surface-variant)]"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => setAboutSubpage('about-app')}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--m3-surface-container)]/75"
            >
              <div className="min-w-0">
                <p className="text-base font-semibold text-[var(--m3-on-surface)]">
                  About Sona Recorder
                </p>
                <p className="mt-0.5 text-sm text-[var(--m3-on-surface-variant)] leading-snug">
                  Cross-platform Material 3 audio recorder for Debian and Android.
                </p>
              </div>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-[var(--m3-on-surface-variant)]"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => setAboutSubpage('license')}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--m3-surface-container)]/75"
            >
              <div className="min-w-0">
                <p className="text-base font-semibold text-[var(--m3-on-surface)]">
                  License
                </p>
                <p className="mt-0.5 text-sm text-[var(--m3-on-surface-variant)] leading-snug">
                  GNU General Public License v3.0 (GPLv3)
                </p>
              </div>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-[var(--m3-on-surface-variant)]"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQtCode();
              }}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--m3-surface-container)]/75"
            >
              <div className="min-w-0">
                <p className="text-base font-semibold text-[var(--m3-on-surface)]">
                  Qt QML Sources
                </p>
                <p className="mt-0.5 text-sm text-[var(--m3-on-surface-variant)] leading-snug">
                  Browse and export the Qt 6 / QML &amp; C++ project source files.
                </p>
              </div>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-[var(--m3-on-surface-variant)]"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBuildGuide();
              }}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--m3-surface-container)]/75"
            >
              <div className="min-w-0">
                <p className="text-base font-semibold text-[var(--m3-on-surface)]">
                  Build Guide
                </p>
                <p className="mt-0.5 text-sm text-[var(--m3-on-surface-variant)] leading-snug">
                  Step-by-step Debian (.deb) and Android (.apk) build instructions.
                </p>
              </div>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-[var(--m3-on-surface-variant)]"
                aria-hidden="true"
              />
            </button>
          </div>
        )}

        {/* About Subpage: Storage Policy */}
        {activeTab === 'about' && aboutSubpage === 'storage' && (
          <div className="rounded-3xl bg-[var(--m3-surface-low)] p-5">
            <button
              type="button"
              onClick={() => setAboutSubpage(null)}
              className="mb-3 inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--m3-primary)] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to About</span>
            </button>

            <h3 className="text-base font-semibold text-[var(--m3-on-surface)]">
              Storage Policy
            </h3>
            <div className="mt-3 space-y-3 text-sm text-[var(--m3-on-surface-variant)] leading-relaxed">
              <p>
                <strong className="font-semibold text-[var(--m3-on-surface)]">Browser preview:</strong>{' '}
                Audio clips are kept locally in browser session memory and can be downloaded as WAV files at any time. No recordings leave your device.
              </p>
              <p>
                <strong className="font-semibold text-[var(--m3-on-surface)]">Debian Linux (.deb):</strong>{' '}
                Qt Multimedia writes captured files directly into <span className="font-mono-tabular">~/Music/SonaRecorder</span>.
              </p>
              <p>
                <strong className="font-semibold text-[var(--m3-on-surface)]">Android (.apk):</strong>{' '}
                Recordings are saved privately inside <span className="font-mono-tabular">AppDataLocation/recordings</span> after runtime microphone permission approval.
              </p>
            </div>
          </div>
        )}

        {/* About Subpage: About Sona Recorder */}
        {activeTab === 'about' && aboutSubpage === 'about-app' && (
          <div className="rounded-3xl bg-[var(--m3-surface-low)] p-5">
            <button
              type="button"
              onClick={() => setAboutSubpage(null)}
              className="mb-3 inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--m3-primary)] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to About</span>
            </button>

            <h3 className="text-base font-semibold text-[var(--m3-on-surface)]">
              Sona Recorder · Version 1.0.0
            </h3>
            <p className="mt-2 text-sm text-[var(--m3-on-surface-variant)] leading-relaxed">
              A focused, open-source Material 3 audio recorder designed with Qt 6 QML and Qt Multimedia for Debian desktops (PipeWire / PulseAudio) and Android devices (AAudio / Oboe).
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBuildGuide();
                }}
                className="inline-flex min-h-[40px] items-center rounded-full bg-[var(--m3-surface-container)] px-4 text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-high)]"
              >
                Debian &amp; Android Build Guide
              </button>
              <button
                type="button"
                onClick={onExportZip}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--m3-primary-container)] px-4 text-xs font-semibold text-[var(--m3-on-primary-container)] hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export Qt Zip</span>
              </button>
            </div>
          </div>
        )}

        {/* About Subpage: GPLv3 License */}
        {activeTab === 'about' && aboutSubpage === 'license' && (
          <div className="rounded-3xl bg-[var(--m3-surface-low)] p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setAboutSubpage(null)}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--m3-primary)] hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to About</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadLicense}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--m3-surface-container)] px-3.5 text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-high)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download LICENSE</span>
              </button>
            </div>

            <h3 className="text-base font-semibold text-[var(--m3-on-surface)]">
              GNU General Public License v3.0 (GPLv3)
            </h3>

            <pre className="mt-3 max-h-64 overflow-auto rounded-2xl bg-[var(--m3-surface)] p-4 font-mono-tabular text-xs leading-relaxed text-[var(--m3-on-surface)] whitespace-pre-wrap">
              {GPLV3_LICENSE_TEXT}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
