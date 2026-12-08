export type WhisperModelId = 'tiny' | 'base' | 'small';

export interface WhisperModelSpec {
  id: WhisperModelId;
  name: string;
  fileName: string;
  hfModelId: string;
  sizeMb: number;
  sizeLabel: string;
  speedLabel: string;
  description: string;
  recommended?: boolean;
  downloadUrl: string;
}

export interface TranscriptSegment {
  startMs: number;
  endMs: number;
  text: string;
}

export interface RecordingTranscript {
  text: string;
  segments: TranscriptSegment[];
  modelId: WhisperModelId;
  language: string;
  completedAt: string;
  processingMs: number;
  isLiveDraft?: boolean;
}

export interface WhisperRawChunk {
  timestamp?: [number | null, number | null];
  text?: string;
}

export interface WhisperRawOutput {
  text?: string;
  chunks?: WhisperRawChunk[];
}

export interface FileDownloadProgressEntry {
  loaded: number;
  total: number;
  done?: boolean;
}

export const WHISPER_MODELS: Record<WhisperModelId, WhisperModelSpec> = {
  tiny: {
    id: 'tiny',
    name: 'Whisper Tiny',
    fileName: 'ggml-tiny.bin',
    hfModelId: 'onnx-community/whisper-tiny',
    sizeMb: 65,
    sizeLabel: '~65 MB',
    speedLabel: 'Fastest',
    description: 'Best for quick voice notes in browser, Android phones, and older Debian hardware.',
    recommended: true,
    downloadUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.bin',
  },
  base: {
    id: 'base',
    name: 'Whisper Base',
    fileName: 'ggml-base.bin',
    hfModelId: 'onnx-community/whisper-base',
    sizeMb: 120,
    sizeLabel: '~120 MB',
    speedLabel: 'Balanced',
    description: 'Strong accuracy and fast on-device inference across ~99 languages.',
    downloadUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin',
  },
  small: {
    id: 'small',
    name: 'Whisper Small',
    fileName: 'ggml-small.bin',
    hfModelId: 'onnx-community/whisper-small',
    sizeMb: 280,
    sizeLabel: '~280 MB',
    speedLabel: 'Highest accuracy',
    description: 'Improved punctuation and noise resilience for meetings or field audio.',
    downloadUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin',
  },
};

export const WHISPER_MODEL_ORDER: WhisperModelId[] = ['tiny', 'base', 'small'];

const INSTALLED_MODELS_KEY = 'sona_whisper_onnx_installed_v2';
const ACTIVE_MODEL_KEY = 'sona_whisper_onnx_active_v2';
const LIVE_TRANSCRIPT_KEY = 'sona_live_transcript_enabled_v1';

export function loadLiveTranscriptEnabled(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return window.localStorage.getItem(LIVE_TRANSCRIPT_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveLiveTranscriptEnabled(enabled: boolean): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LIVE_TRANSCRIPT_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function loadInstalledWhisperModels(): WhisperModelId[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(INSTALLED_MODELS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (id): id is WhisperModelId => id === 'tiny' || id === 'base' || id === 'small'
    );
  } catch {
    return [];
  }
}

export function saveInstalledWhisperModels(models: WhisperModelId[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const unique = Array.from(new Set(models));
    window.localStorage.setItem(INSTALLED_MODELS_KEY, JSON.stringify(unique));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function loadActiveWhisperModel(): WhisperModelId | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_MODEL_KEY);
    if (raw === 'tiny' || raw === 'base' || raw === 'small') return raw;
    return null;
  } catch {
    return null;
  }
}

export function saveActiveWhisperModel(modelId: WhisperModelId | null): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    if (modelId === null) {
      window.localStorage.removeItem(ACTIVE_MODEL_KEY);
    } else {
      window.localStorage.setItem(ACTIVE_MODEL_KEY, modelId);
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Pure mono downmix + linear resampler to 16 kHz Float32 PCM required by Whisper.
 */
export function resampleTo16kMono(
  channels: Float32Array[],
  sourceSampleRate: number,
  targetSampleRate = 16000
): Float32Array {
  if (channels.length === 0 || channels[0].length === 0 || sourceSampleRate <= 0) {
    return new Float32Array(0);
  }

  const inputLength = channels[0].length;
  const mono = new Float32Array(inputLength);
  if (channels.length === 1) {
    mono.set(channels[0]);
  } else {
    const invCh = 1 / channels.length;
    for (let ch = 0; ch < channels.length; ch += 1) {
      const data = channels[ch];
      for (let i = 0; i < inputLength; i += 1) {
        mono[i] += data[i] * invCh;
      }
    }
  }

  if (sourceSampleRate === targetSampleRate) {
    return mono;
  }

  const ratio = sourceSampleRate / targetSampleRate;
  const outputLength = Math.max(1, Math.round(inputLength / ratio));
  const output = new Float32Array(outputLength);

  for (let i = 0; i < outputLength; i += 1) {
    const srcPos = i * ratio;
    const idx0 = Math.min(inputLength - 1, Math.floor(srcPos));
    const idx1 = Math.min(inputLength - 1, idx0 + 1);
    const frac = srcPos - idx0;
    output[i] = mono[idx0] * (1 - frac) + mono[idx1] * frac;
  }

  return output;
}

/**
 * Aggregates multi-file ONNX model download progress into a single 0..100 integer percentage.
 */
export function computeAggregateDownloadProgress(
  files: Record<string, FileDownloadProgressEntry>
): { percent: number; loadedBytes: number; totalBytes: number } {
  const entries = Object.values(files);
  if (entries.length === 0) {
    return { percent: 0, loadedBytes: 0, totalBytes: 0 };
  }

  let loadedBytes = 0;
  let totalBytes = 0;
  let doneCount = 0;

  for (const entry of entries) {
    if (entry.done) doneCount += 1;
    if (entry.total > 0) {
      totalBytes += entry.total;
      loadedBytes += Math.min(entry.total, Math.max(0, entry.loaded));
    }
  }

  if (totalBytes <= 0) {
    const percent = Math.round((doneCount / entries.length) * 100);
    return { percent: Math.max(0, Math.min(100, percent)), loadedBytes: 0, totalBytes: 0 };
  }

  const percent = Math.round((loadedBytes / totalBytes) * 100);
  return {
    percent: Math.max(0, Math.min(100, percent)),
    loadedBytes,
    totalBytes,
  };
}

/**
 * Normalizes raw @huggingface/transformers Whisper ASR output into clean timestamped segments.
 */
export function parseWhisperOutputToTranscript(
  raw: WhisperRawOutput | WhisperRawOutput[] | null | undefined,
  modelId: WhisperModelId,
  durationMs: number,
  processingMs: number
): RecordingTranscript {
  const safeDurationMs = Math.max(500, Math.round(durationMs));
  const output = Array.isArray(raw) ? raw[0] : raw;
  const rawChunks = Array.isArray(output?.chunks) ? output.chunks : [];

  const segments: TranscriptSegment[] = [];
  for (let i = 0; i < rawChunks.length; i += 1) {
    const chunk = rawChunks[i];
    const cleanText = (chunk?.text ?? '').trim();
    if (!cleanText) continue;

    const startSec = chunk?.timestamp?.[0];
    const endSec = chunk?.timestamp?.[1];
    const nextStartSec = rawChunks[i + 1]?.timestamp?.[0];

    const startMs =
      typeof startSec === 'number' && Number.isFinite(startSec)
        ? Math.max(0, Math.min(safeDurationMs, Math.round(startSec * 1000)))
        : segments.length > 0
          ? segments[segments.length - 1].endMs
          : 0;

    let endMs: number;
    if (typeof endSec === 'number' && Number.isFinite(endSec)) {
      endMs = Math.max(startMs, Math.min(safeDurationMs, Math.round(endSec * 1000)));
    } else if (typeof nextStartSec === 'number' && Number.isFinite(nextStartSec)) {
      endMs = Math.max(startMs, Math.min(safeDurationMs, Math.round(nextStartSec * 1000)));
    } else {
      endMs = safeDurationMs;
    }

    segments.push({ startMs, endMs, text: cleanText });
  }

  const fallbackText = (output?.text ?? '').trim();

  if (segments.length === 0) {
    const finalText = fallbackText || '[No speech detected in audio]';
    segments.push({
      startMs: 0,
      endMs: safeDurationMs,
      text: finalText,
    });
  }

  const joinedText = segments.map((s) => s.text).join(' ').trim();

  return {
    text: joinedText,
    segments,
    modelId,
    language: 'Auto-detected',
    completedAt: new Date().toISOString(),
    processingMs: Math.max(1, Math.round(processingMs)),
    isLiveDraft: false,
  };
}

/**
 * Strips common Whisper silence/non-speech hallucination markers from live streaming windows.
 */
export function cleanLiveWhisperText(rawText: string): string {
  const cleaned = rawText
    .replace(/\[(?:BLANK_AUDIO|NO_SPEECH|MUSIC|SILENCE|APPLAUSE|INAUDIBLE|No speech detected in audio)\]/gi, ' ')
    .replace(/\((?:silence|music|applause|blank audio|inaudible|background noise)\)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned;
}

function normalizeWordForOverlap(word: string): string {
  return word.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '');
}

/**
 * Merges a newly transcribed sliding window onto an existing live transcript by matching
 * the longest suffix/prefix word overlap so overlapping audio windows do not duplicate words.
 */
export function mergeLiveTranscriptWindow(previousText: string, windowText: string): string {
  const prev = previousText.trim();
  const next = cleanLiveWhisperText(windowText);
  if (!next) return prev;
  if (!prev) return next;

  const prevWords = prev.split(/\s+/);
  const nextWords = next.split(/\s+/);

  if (prev.toLowerCase().endsWith(next.toLowerCase())) {
    return prev;
  }
  if (next.toLowerCase().startsWith(prev.toLowerCase())) {
    return next;
  }

  const maxOverlap = Math.min(prevWords.length, nextWords.length, 16);
  for (let overlap = maxOverlap; overlap >= 1; overlap -= 1) {
    let matches = true;
    for (let i = 0; i < overlap; i += 1) {
      const a = normalizeWordForOverlap(prevWords[prevWords.length - overlap + i]);
      const b = normalizeWordForOverlap(nextWords[i]);
      if (!a || !b || a !== b) {
        matches = false;
        break;
      }
    }
    if (matches) {
      const tail = nextWords.slice(overlap);
      if (tail.length === 0) return prev;
      return `${prev} ${tail.join(' ')}`.trim();
    }
  }

  return `${prev} ${next}`.trim();
}

/**
 * Copies the trailing `maxWindowSeconds` of mono Float32 PCM chunks without mutating
 * the recorder's buffer, returning total sample count and RMS energy in dBFS for VAD gating.
 */
export function extractRecentPcmWindow(
  chunks: Float32Array[],
  sampleRate: number,
  maxWindowSeconds = 10
): { samples: Float32Array; totalSamples: number; rmsDb: number } {
  let totalSamples = 0;
  for (const chunk of chunks) {
    totalSamples += chunk.length;
  }
  if (totalSamples === 0 || sampleRate <= 0) {
    return { samples: new Float32Array(0), totalSamples: 0, rmsDb: -60 };
  }

  const maxSamples = Math.max(1, Math.round(sampleRate * maxWindowSeconds));
  const sliceLength = Math.min(totalSamples, maxSamples);
  const startOffset = totalSamples - sliceLength;
  const output = new Float32Array(sliceLength);

  let cursor = 0;
  let outPos = 0;
  for (const chunk of chunks) {
    const chunkEnd = cursor + chunk.length;
    if (chunkEnd > startOffset) {
      const copyStart = Math.max(0, startOffset - cursor);
      const copyCount = chunk.length - copyStart;
      output.set(chunk.subarray(copyStart, copyStart + copyCount), outPos);
      outPos += copyCount;
    }
    cursor = chunkEnd;
  }

  let sumSq = 0;
  for (let i = 0; i < output.length; i += 1) {
    sumSq += output[i] * output[i];
  }
  const rms = Math.sqrt(sumSq / output.length);
  const rmsDb = rms <= 1e-5 ? -60 : Math.max(-60, Math.min(0, 20 * Math.log10(rms)));

  return { samples: output, totalSamples, rmsDb };
}

/**
 * Builds an immediate draft RecordingTranscript from live-captured text while the final
 * full-audio refinement pass runs after Stop & Save.
 */
export function buildLiveDraftTranscript(
  liveText: string,
  modelId: WhisperModelId,
  durationMs: number
): RecordingTranscript | undefined {
  const cleaned = cleanLiveWhisperText(liveText);
  if (!cleaned) return undefined;
  const safeDurationMs = Math.max(500, Math.round(durationMs));
  return {
    text: cleaned,
    segments: [
      {
        startMs: 0,
        endMs: safeDurationMs,
        text: cleaned,
      },
    ],
    modelId,
    language: 'Auto-detected',
    completedAt: new Date().toISOString(),
    processingMs: 1,
    isLiveDraft: true,
  };
}

