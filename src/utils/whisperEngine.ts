import {
  type RecordingTranscript,
  type WhisperModelId,
  type WhisperRawOutput,
  cleanLiveWhisperText,
  parseWhisperOutputToTranscript,
  resampleTo16kMono,
} from './whisperLogic';

export interface WhisperProgressEvent {
  phase: 'download' | 'transcribe';
  modelId: WhisperModelId;
  percent: number;
  loadedBytes?: number;
  totalBytes?: number;
  statusText?: string;
}

interface WorkerOutMessage {
  type: 'progress' | 'loaded' | 'result' | 'live-result' | 'error';
  requestId: number;
  phase?: 'download' | 'transcribe';
  modelId?: WhisperModelId;
  percent?: number;
  loadedBytes?: number;
  totalBytes?: number;
  statusText?: string;
  output?: WhisperRawOutput | WhisperRawOutput[];
  text?: string;
  processingMs?: number;
  message?: string;
}

interface PendingRequest {
  onProgress?: (event: WhisperProgressEvent) => void;
  resolve: (value: WorkerOutMessage) => void;
  reject: (err: Error) => void;
}

let workerInstance: Worker | null = null;
let nextRequestId = 1;
const pendingRequests = new Map<number, PendingRequest>();

function getOrCreateWorker(): Worker {
  if (workerInstance) return workerInstance;
  const worker = new Worker(new URL('../workers/whisperWorker.ts', import.meta.url), {
    type: 'module',
  });

  worker.addEventListener('message', (event: MessageEvent<WorkerOutMessage>) => {
    const data = event.data;
    if (!data || typeof data.requestId !== 'number') return;
    const req = pendingRequests.get(data.requestId);
    if (!req) return;

    if (data.type === 'progress') {
      req.onProgress?.({
        phase: data.phase ?? 'download',
        modelId: data.modelId ?? 'tiny',
        percent: data.percent ?? 0,
        loadedBytes: data.loadedBytes,
        totalBytes: data.totalBytes,
        statusText: data.statusText,
      });
      return;
    }

    pendingRequests.delete(data.requestId);
    if (data.type === 'error') {
      req.reject(new Error(data.message || 'Local Whisper worker failed.'));
    } else {
      req.resolve(data);
    }
  });

  worker.addEventListener('error', (event) => {
    const err = new Error(event.message || 'Whisper Web Worker crashed.');
    for (const req of pendingRequests.values()) {
      req.reject(err);
    }
    pendingRequests.clear();
    worker.terminate();
    workerInstance = null;
  });

  workerInstance = worker;
  return worker;
}

function sendWorkerRequest(
  payload: Record<string, unknown>,
  transfer: Transferable[],
  onProgress?: (event: WhisperProgressEvent) => void
): Promise<WorkerOutMessage> {
  const worker = getOrCreateWorker();
  const requestId = nextRequestId++;

  return new Promise<WorkerOutMessage>((resolve, reject) => {
    pendingRequests.set(requestId, { onProgress, resolve, reject });
    worker.postMessage({ ...payload, requestId }, transfer);
  });
}

async function decodeAudioUrlTo16kPcm(audioUrl: string): Promise<{
  samples: Float32Array;
  durationMs: number;
}> {
  const response = await fetch(audioUrl);
  if (!response.ok) {
    throw new Error('Could not read recorded audio data for transcription.');
  }
  const arrayBuffer = await response.arrayBuffer();

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API is unavailable in this browser.');
  }

  const audioCtx = new AudioCtx();
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    const channels: Float32Array[] = [];
    for (let ch = 0; ch < decoded.numberOfChannels; ch += 1) {
      channels.push(decoded.getChannelData(ch));
    }
    const samples = resampleTo16kMono(channels, decoded.sampleRate, 16000);
    const durationMs = Math.round(decoded.duration * 1000);
    return { samples, durationMs };
  } finally {
    await audioCtx.close().catch(() => {});
  }
}

export async function preloadWhisperModelInBrowser(
  modelId: WhisperModelId,
  onProgress?: (event: WhisperProgressEvent) => void
): Promise<void> {
  await sendWorkerRequest({ type: 'load', modelId }, [], onProgress);
}

export async function transcribeRecordingInBrowser(
  audioUrl: string,
  modelId: WhisperModelId,
  fallbackDurationMs: number,
  onProgress?: (event: WhisperProgressEvent) => void
): Promise<RecordingTranscript> {
  onProgress?.({
    phase: 'transcribe',
    modelId,
    percent: 10,
    statusText: 'Decoding audio to 16 kHz PCM…',
  });

  const { samples, durationMs } = await decodeAudioUrlTo16kPcm(audioUrl);
  if (samples.length === 0) {
    throw new Error('Recorded audio buffer is empty.');
  }

  onProgress?.({
    phase: 'transcribe',
    modelId,
    percent: 22,
    statusText: 'Running local Whisper model…',
  });

  const response = await sendWorkerRequest(
    {
      type: 'transcribe',
      modelId,
      audio: samples,
    },
    [samples.buffer],
    onProgress
  );

  return parseWhisperOutputToTranscript(
    response.output,
    modelId,
    durationMs || fallbackDurationMs,
    response.processingMs ?? 1000
  );
}

/**
 * Feeds a live mono PCM window copy into the local Whisper Web Worker without interrupting
 * active microphone recording.
 */
export async function transcribeLivePcmInBrowser(
  monoSamples: Float32Array,
  sourceSampleRate: number,
  modelId: WhisperModelId
): Promise<{ text: string; processingMs: number }> {
  if (monoSamples.length === 0 || sourceSampleRate <= 0) {
    return { text: '', processingMs: 0 };
  }

  const samples16k = resampleTo16kMono([monoSamples], sourceSampleRate, 16000);
  if (samples16k.length < 4000) {
    return { text: '', processingMs: 0 };
  }

  const response = await sendWorkerRequest(
    {
      type: 'transcribe-live',
      modelId,
      audio: samples16k,
    },
    [samples16k.buffer]
  );

  return {
    text: cleanLiveWhisperText(response.text ?? ''),
    processingMs: response.processingMs ?? 0,
  };
}

