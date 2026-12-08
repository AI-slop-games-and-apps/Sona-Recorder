import { env, pipeline } from '@huggingface/transformers';
import {
  type FileDownloadProgressEntry,
  WHISPER_MODELS,
  type WhisperModelId,
  type WhisperRawOutput,
  computeAggregateDownloadProgress,
} from '../utils/whisperLogic';

// Always fetch quantized ONNX models from Hugging Face CDN and cache locally in browser Cache API
env.allowLocalModels = false;
env.useBrowserCache = true;

interface LoadMessage {
  type: 'load';
  requestId: number;
  modelId: WhisperModelId;
}

interface TranscribeMessage {
  type: 'transcribe';
  requestId: number;
  modelId: WhisperModelId;
  audio: Float32Array;
}

interface TranscribeLiveMessage {
  type: 'transcribe-live';
  requestId: number;
  modelId: WhisperModelId;
  audio: Float32Array;
}

type WorkerInMessage = LoadMessage | TranscribeMessage | TranscribeLiveMessage;

type AsrPipeline = (
  audio: Float32Array,
  options: Record<string, unknown>
) => Promise<WhisperRawOutput | WhisperRawOutput[]>;

let loadedModelId: WhisperModelId | null = null;
let asrPipeline: AsrPipeline | null = null;

async function ensureModelLoaded(
  modelId: WhisperModelId,
  requestId: number
): Promise<AsrPipeline> {
  if (asrPipeline && loadedModelId === modelId) {
    return asrPipeline;
  }

  const spec = WHISPER_MODELS[modelId];
  const fileProgress: Record<string, FileDownloadProgressEntry> = {};

  self.postMessage({
    type: 'progress',
    requestId,
    phase: 'download',
    modelId,
    percent: 2,
    statusText: `Preparing ${spec.name}…`,
  });

  const created = await pipeline('automatic-speech-recognition', spec.hfModelId, {
    device: 'wasm',
    dtype: 'q8',
    progress_callback: (info: {
      status?: string;
      file?: string;
      loaded?: number;
      total?: number;
      progress?: number;
    }) => {
      const fileName = info.file || 'model';
      if (info.status === 'initiate') {
        if (!fileProgress[fileName]) {
          fileProgress[fileName] = { loaded: 0, total: info.total ?? 0, done: false };
        }
      } else if (info.status === 'progress' || info.status === 'download') {
        const prev = fileProgress[fileName] ?? { loaded: 0, total: 0, done: false };
        const total = typeof info.total === 'number' && info.total > 0 ? info.total : prev.total;
        const loaded =
          typeof info.loaded === 'number'
            ? info.loaded
            : typeof info.progress === 'number' && total > 0
              ? Math.round((info.progress / 100) * total)
              : prev.loaded;
        fileProgress[fileName] = { loaded, total, done: false };
      } else if (info.status === 'done') {
        const prev = fileProgress[fileName] ?? { loaded: 1, total: 1, done: true };
        fileProgress[fileName] = {
          loaded: prev.total > 0 ? prev.total : prev.loaded || 1,
          total: prev.total > 0 ? prev.total : prev.loaded || 1,
          done: true,
        };
      }

      const agg = computeAggregateDownloadProgress(fileProgress);
      const shortFile = fileName.split('/').pop() || fileName;
      self.postMessage({
        type: 'progress',
        requestId,
        phase: 'download',
        modelId,
        percent: Math.max(2, Math.min(99, agg.percent)),
        loadedBytes: agg.loadedBytes,
        totalBytes: agg.totalBytes,
        statusText:
          info.status === 'ready'
            ? `${spec.name} ready`
            : `Downloading ${shortFile}…`,
      });
    },
  });

  asrPipeline = created as unknown as AsrPipeline;
  loadedModelId = modelId;

  self.postMessage({
    type: 'progress',
    requestId,
    phase: 'download',
    modelId,
    percent: 100,
    statusText: `${spec.name} ready`,
  });

  return asrPipeline;
}

self.addEventListener('message', async (event: MessageEvent<WorkerInMessage>) => {
  const msg = event.data;
  if (!msg) return;

  try {
    if (msg.type === 'load') {
      await ensureModelLoaded(msg.modelId, msg.requestId);
      self.postMessage({
        type: 'loaded',
        requestId: msg.requestId,
        modelId: msg.modelId,
      });
      return;
    }

    if (msg.type === 'transcribe') {
      const transcriber = await ensureModelLoaded(msg.modelId, msg.requestId);

      self.postMessage({
        type: 'progress',
        requestId: msg.requestId,
        phase: 'transcribe',
        modelId: msg.modelId,
        percent: 35,
        statusText: `Transcribing with ${WHISPER_MODELS[msg.modelId].name}…`,
      });

      const startedAt = performance.now();
      const output = await transcriber(msg.audio, {
        chunk_length_s: 30,
        stride_length_s: 5,
        task: 'transcribe',
        return_timestamps: true,
      });
      const processingMs = Math.max(1, Math.round(performance.now() - startedAt));

      self.postMessage({
        type: 'result',
        requestId: msg.requestId,
        modelId: msg.modelId,
        output,
        processingMs,
      });
      return;
    }

    if (msg.type === 'transcribe-live') {
      const transcriber = await ensureModelLoaded(msg.modelId, msg.requestId);
      const startedAt = performance.now();
      const rawOutput = await transcriber(msg.audio, {
        chunk_length_s: 15,
        stride_length_s: 2,
        task: 'transcribe',
        return_timestamps: false,
      });
      const processingMs = Math.max(1, Math.round(performance.now() - startedAt));
      const firstOutput = Array.isArray(rawOutput) ? rawOutput[0] : rawOutput;

      self.postMessage({
        type: 'live-result',
        requestId: msg.requestId,
        modelId: msg.modelId,
        text: (firstOutput?.text ?? '').trim(),
        processingMs,
      });
    }
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : typeof err === 'string'
          ? err
          : 'Local Whisper transcription failed.';
    self.postMessage({
      type: 'error',
      requestId: msg.requestId,
      message,
    });
  }
});
