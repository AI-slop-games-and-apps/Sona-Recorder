import type { RecordingTranscript } from './whisperLogic';

export type AudioFormatId = 'wav' | 'opus' | 'm4a';
export type SampleRateHz = 16000 | 44100 | 48000;
export type TargetPlatform = 'debian' | 'android';
export type RecordingFilter = 'all' | 'starred' | 'marked';
export type RecordingSort = 'newest' | 'longest' | 'name';

export interface RecordingMarker {
  id: string;
  timeMs: number;
  label: string;
}

export interface RecordingItem {
  id: string;
  title: string;
  createdAt: string; // ISO string
  durationMs: number;
  format: AudioFormatId;
  sampleRate: SampleRateHz;
  sizeBytes: number;
  starred: boolean;
  platform: TargetPlatform;
  peaks: number[]; // Normalized 0..1 waveform envelope for preview/scrubber
  markers: RecordingMarker[];
  audioUrl?: string; // Object URL for playback/download
  audioMimeType?: string; // Actual MIME type of captured blob (e.g. audio/wav, audio/webm;codecs=opus)
  audioExtension?: string; // Actual file extension for download (e.g. wav, webm, ogg, m4a)
  transcript?: RecordingTranscript;
}

export interface AudioFormatInfo {
  id: AudioFormatId;
  label: string;
  shortLabel: string;
  extension: string;
  qtMediaFormat: string;
  qtCodec: string;
  description: string;
}

export const AUDIO_FORMATS: Record<AudioFormatId, AudioFormatInfo> = {
  wav: {
    id: 'wav',
    label: 'WAV (Uncompressed PCM)',
    shortLabel: 'WAV',
    extension: 'wav',
    qtMediaFormat: 'QMediaFormat::Wave',
    qtCodec: 'QMediaFormat::AudioCodec::Wave',
    description: 'Lossless 16-bit PCM. Ideal for editing on Debian and Android.',
  },
  opus: {
    id: 'opus',
    label: 'OGG Opus (Voice)',
    shortLabel: 'OGG',
    extension: 'ogg',
    qtMediaFormat: 'QMediaFormat::Ogg',
    qtCodec: 'QMediaFormat::AudioCodec::Opus',
    description: 'Compact speech & field recording via libopus / PipeWire.',
  },
  m4a: {
    id: 'm4a',
    label: 'M4A (AAC)',
    shortLabel: 'M4A',
    extension: 'm4a',
    qtMediaFormat: 'QMediaFormat::Mpeg4Audio',
    qtCodec: 'QMediaFormat::AudioCodec::AAC',
    description: 'Broad Android and mobile sharing compatibility.',
  },
};

export function formatTimerMs(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.floor(safe / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((safe % 1000) / 100);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${tenths}`;
}

export function formatShortDuration(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const totalSeconds = Math.floor(safe / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function computeRmsDb(samples: Float32Array): number {
  if (samples.length === 0) return -60;
  let sumSquares = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    sumSquares += s * s;
  }
  const rms = Math.sqrt(sumSquares / samples.length);
  if (rms <= 1e-6) return -60;
  const db = 20 * Math.log10(rms);
  return Math.max(-60, Math.min(0, db));
}

export function dbToNormalizedAmplitude(db: number): number {
  const clamped = Math.max(-60, Math.min(0, db));
  return Number(((clamped + 60) / 60).toFixed(4));
}

export function downsamplePeaks(rawPeaks: number[], targetBins: number): number[] {
  if (targetBins <= 0) return [];
  if (rawPeaks.length === 0) return Array.from({ length: targetBins }, () => 0.08);
  if (rawPeaks.length <= targetBins) {
    const result: number[] = [];
    for (let i = 0; i < targetBins; i += 1) {
      const idx = Math.min(rawPeaks.length - 1, Math.floor((i / targetBins) * rawPeaks.length));
      result.push(Math.max(0.06, Math.min(1, rawPeaks[idx])));
    }
    return result;
  }
  const blockSize = rawPeaks.length / targetBins;
  const result: number[] = [];
  for (let i = 0; i < targetBins; i += 1) {
    const start = Math.floor(i * blockSize);
    const end = Math.max(start + 1, Math.floor((i + 1) * blockSize));
    let maxVal = 0;
    for (let j = start; j < end && j < rawPeaks.length; j += 1) {
      if (rawPeaks[j] > maxVal) maxVal = rawPeaks[j];
    }
    result.push(Math.max(0.06, Math.min(1, maxVal)));
  }
  return result;
}

export function encodePcm16Wav(samples: Float32Array, sampleRate: number): Uint8Array<ArrayBuffer> {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
    view.setInt16(offset, int16, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

/**
 * Synthesizes a clean, pleasant, deterministic acoustic tone phrase (warm harmonic chords
 * with speech-like cadence envelope) so seeded clips and demo-mic recordings are genuinely
 * playable WAV files even in environments without physical microphone hardware.
 */
export function synthesizeDemoAudio(
  durationSec: number,
  sampleRate: number,
  seed = 1
): { samples: Float32Array; peaks: number[] } {
  const totalSamples = Math.max(1, Math.floor(durationSec * sampleRate));
  const samples = new Float32Array(totalSamples);
  const baseFreqs = seed % 2 === 0 ? [220, 277.18, 329.63, 440] : [196, 246.94, 293.66, 392];

  for (let i = 0; i < totalSamples; i += 1) {
    const t = i / sampleRate;
    // Phrase cadence envelope (simulating spoken syllables / gentle field acoustic pulse)
    const syllableRate = 2.6 + (seed % 3) * 0.45;
    const envelope =
      0.22 +
      0.55 * Math.pow(Math.abs(Math.sin(Math.PI * t * syllableRate + seed)), 1.6) *
        (0.65 + 0.35 * Math.sin(t * 1.4 + seed * 0.7));

    // Fade in and out cleanly
    const fadeIn = Math.min(1, t / 0.08);
    const fadeOut = Math.min(1, Math.max(0, (durationSec - t) / 0.12));
    const gain = 0.24 * envelope * fadeIn * fadeOut;

    const noteIdx = Math.floor(t * 1.2 + seed) % baseFreqs.length;
    const freq = baseFreqs[noteIdx];
    const value =
      0.58 * Math.sin(2 * Math.PI * freq * t) +
      0.26 * Math.sin(2 * Math.PI * freq * 2 * t + 0.3) +
      0.16 * Math.sin(2 * Math.PI * freq * 3 * t + 1.1);

    samples[i] = value * gain;
  }

  const binCount = 64;
  const binSize = Math.max(1, Math.floor(totalSamples / binCount));
  const peaks: number[] = [];
  for (let b = 0; b < binCount; b += 1) {
    let maxAmp = 0;
    const start = b * binSize;
    const end = Math.min(totalSamples, start + binSize);
    for (let j = start; j < end; j += 1) {
      const a = Math.abs(samples[j]);
      if (a > maxAmp) maxAmp = a;
    }
    peaks.push(Math.max(0.08, Math.min(1, maxAmp * 3.6)));
  }

  return { samples, peaks };
}

export function filterAndSortRecordings(
  items: RecordingItem[],
  query: string,
  filter: RecordingFilter,
  sort: RecordingSort
): RecordingItem[] {
  const trimmed = query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (filter === 'starred' && !item.starred) return false;
    if (filter === 'marked' && item.markers.length === 0) return false;
    if (!trimmed) return true;
    const matchesTitle = item.title.toLowerCase().includes(trimmed);
    const matchesFormat = AUDIO_FORMATS[item.format].shortLabel.toLowerCase().includes(trimmed);
    const matchesMarker = item.markers.some((m) => m.label.toLowerCase().includes(trimmed));
    const matchesTranscript = item.transcript?.text.toLowerCase().includes(trimmed) ?? false;
    return matchesTitle || matchesFormat || matchesMarker || matchesTranscript;
  });

  return [...filtered].sort((a, b) => {
    if (sort === 'longest') return b.durationMs - a.durationMs;
    if (sort === 'name') return a.title.localeCompare(b.title);
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function sanitizeFilename(title: string, extension: string): string {
  const cleaned = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const base = cleaned || 'recording';
  return `${base}.${extension}`;
}

export function detectRuntimePlatform(
  userAgent?: string,
  viewportWidth?: number,
  hasCoarsePointer?: boolean
): TargetPlatform {
  const ua =
    userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (/android/i.test(ua)) {
    return 'android';
  }
  if (/iphone|ipad|ipod|mobile/i.test(ua)) {
    return 'android';
  }
  const coarse =
    hasCoarsePointer ??
    (typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false);
  const width =
    viewportWidth ??
    (typeof window !== 'undefined' ? window.innerWidth : 1280);
  if (coarse && width < 768) {
    return 'android';
  }
  return 'debian';
}

export function createSeedRecordings(): RecordingItem[] {
  const sample1 = synthesizeDemoAudio(6.4, 22050, 1);
  const wav1 = encodePcm16Wav(sample1.samples, 22050);

  const sample2 = synthesizeDemoAudio(4.8, 22050, 2);
  const wav2 = encodePcm16Wav(sample2.samples, 22050);

  const createUrl = (bytes: Uint8Array<ArrayBuffer>): string | undefined => {
    if (typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      return undefined;
    }
    return URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
  };

  return [
    {
      id: 'seed-voice-memo-1',
      title: 'Debian PipeWire Sound Check',
      createdAt: '2026-12-06T09:15:00.000Z',
      durationMs: 6400,
      format: 'wav',
      sampleRate: 48000,
      sizeBytes: wav1.byteLength,
      starred: true,
      platform: 'debian',
      peaks: sample1.peaks,
      markers: [
        { id: 'm-1', timeMs: 1800, label: 'Mic gain check' },
        { id: 'm-2', timeMs: 4400, label: 'Room noise floor' },
      ],
      audioUrl: createUrl(wav1),
      audioMimeType: 'audio/wav',
      audioExtension: 'wav',
    },
    {
      id: 'seed-voice-memo-2',
      title: 'Android Field Note',
      createdAt: '2026-12-05T18:40:00.000Z',
      durationMs: 4800,
      format: 'opus',
      sampleRate: 44100,
      sizeBytes: wav2.byteLength,
      starred: false,
      platform: 'android',
      peaks: sample2.peaks,
      markers: [{ id: 'm-3', timeMs: 2100, label: 'Key takeaway' }],
      audioUrl: createUrl(wav2),
      audioMimeType: 'audio/wav',
      audioExtension: 'wav',
    },
  ];
}

export function selectSupportedRecorderMimeType(
  isTypeSupported: (mime: string) => boolean,
  preferredFormat: AudioFormatId
): string | undefined {
  const candidatesByFormat: Record<AudioFormatId, string[]> = {
    wav: [
      'audio/webm;codecs=opus',
      'audio/ogg;codecs=opus',
      'audio/mp4',
      'audio/webm',
    ],
    opus: [
      'audio/ogg;codecs=opus',
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
    ],
    m4a: [
      'audio/mp4;codecs=mp4a.40.2',
      'audio/mp4',
      'audio/webm;codecs=opus',
      'audio/ogg;codecs=opus',
      'audio/webm',
    ],
  };

  const candidates = candidatesByFormat[preferredFormat];
  for (const mime of candidates) {
    try {
      if (isTypeSupported(mime)) {
        return mime;
      }
    } catch {
      // Ignore browser quirks from isTypeSupported
    }
  }
  return undefined;
}

export function extensionFromMimeType(mimeType: string | undefined): string {
  const lower = (mimeType ?? '').toLowerCase();
  if (lower.includes('wav')) return 'wav';
  if (lower.includes('ogg')) return 'ogg';
  if (lower.includes('mp4') || lower.includes('aac') || lower.includes('m4a')) return 'm4a';
  if (lower.includes('webm')) return 'webm';
  return 'webm';
}

export function hasNonSilentPcm(chunks: Float32Array[]): boolean {
  for (const chunk of chunks) {
    for (let i = 0; i < chunk.length; i += 1) {
      if (Math.abs(chunk[i]) > 1e-6) {
        return true;
      }
    }
  }
  return false;
}

export function classifyMicrophoneError(
  error: unknown,
  isSecureContext: boolean
): string {
  if (!isSecureContext) {
    return 'Microphone access requires HTTPS (or localhost). Open the app over HTTPS, or switch to Acoustic Test Signal in Settings.';
  }

  const errObj =
    typeof error === 'object' && error !== null
      ? (error as { name?: string; message?: string })
      : {};
  const name = errObj.name ?? '';
  const message = (errObj.message ?? '').toLowerCase();

  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    name === 'SecurityError' ||
    message.includes('permission') ||
    message.includes('denied')
  ) {
    return 'Microphone permission was blocked. Allow microphone access for this page (and browser frame) and try again, or choose Acoustic Test Signal in Settings.';
  }

  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No microphone was detected on this device. Connect or enable a microphone, or switch to Acoustic Test Signal in Settings.';
  }

  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Your microphone is currently busy or unavailable to the browser. Close other apps using the mic and try again.';
  }

  if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
    return 'Your microphone could not satisfy the audio constraints. Please try again or check your system input device.';
  }

  if (name === 'UnsupportedMediaDevices') {
    return 'This browser does not expose microphone recording APIs here. Open in Chrome/Firefox over HTTPS, or use Acoustic Test Signal in Settings.';
  }

  return 'Unable to access your microphone. Check browser microphone permissions and system input settings, or switch to Acoustic Test Signal in Settings.';
}

