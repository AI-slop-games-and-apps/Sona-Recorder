import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type AudioFormatId,
  type RecordingItem,
  type RecordingMarker,
  type SampleRateHz,
  type TargetPlatform,
  classifyMicrophoneError,
  computeRmsDb,
  dbToNormalizedAmplitude,
  downsamplePeaks,
  encodePcm16Wav,
  extensionFromMimeType,
  hasNonSilentPcm,
  selectSupportedRecorderMimeType,
  synthesizeDemoAudio,
} from '../utils/audioLogic';

export type RecorderStatus = 'idle' | 'recording' | 'paused';
export type InputSourceMode = 'auto' | 'demo';
export type RecorderNoticeTone = 'info' | 'error';

interface UseAudioRecorderOptions {
  format: AudioFormatId;
  sampleRate: SampleRateHz;
  platform: TargetPlatform;
  inputMode: InputSourceMode;
  onRecordingSaved: (item: RecordingItem) => void;
}

export interface LivePcmSnapshot {
  chunks: Float32Array[];
  sampleRate: number;
  elapsedMs: number;
  isDemo: boolean;
}

export interface UseAudioRecorderResult {
  status: RecorderStatus;
  elapsedMs: number;
  currentDb: number;
  liveBars: number[];
  markers: RecordingMarker[];
  activeSourceLabel: string;
  notice: string | null;
  noticeTone: RecorderNoticeTone;
  startRecording: () => Promise<void>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopAndSave: (customTitle?: string) => Promise<void>;
  discardRecording: () => void;
  addMarker: (label?: string) => void;
  getLivePcmSnapshot: () => LivePcmSnapshot;
}

const MAX_LIVE_BARS = 72;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

function mixAudioBufferToMono(audioBuffer: AudioBuffer): Float32Array {
  const { length, numberOfChannels } = audioBuffer;
  if (numberOfChannels <= 1) {
    return new Float32Array(audioBuffer.getChannelData(0));
  }
  const mixed = new Float32Array(length);
  for (let ch = 0; ch < numberOfChannels; ch += 1) {
    const channelData = audioBuffer.getChannelData(ch);
    for (let i = 0; i < length; i += 1) {
      mixed[i] += channelData[i] / numberOfChannels;
    }
  }
  return mixed;
}

export function useAudioRecorder({
  format,
  sampleRate,
  platform,
  inputMode,
  onRecordingSaved,
}: UseAudioRecorderOptions): UseAudioRecorderResult {
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [currentDb, setCurrentDb] = useState(-60);
  const [liveBars, setLiveBars] = useState<number[]>([]);
  const [markers, setMarkers] = useState<RecordingMarker[]>([]);
  const [activeSourceLabel, setActiveSourceLabel] = useState(
    inputMode === 'demo' ? 'Acoustic Test Signal' : 'Live Microphone'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<RecorderNoticeTone>('info');

  const statusRef = useRef<RecorderStatus>('idle');
  const isSavingRef = useRef(false);
  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const allPeaksRef = useRef<number[]>([]);
  const usingDemoRef = useRef(false);
  const demoSeedRef = useRef(3);

  // Real Web Audio + MediaRecorder capture refs
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const muteGainRef = useRef<GainNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaChunksRef = useRef<Blob[]>([]);
  const chosenMimeRef = useRef<string | undefined>(undefined);
  const pcmChunksRef = useRef<Float32Array[]>([]);
  const actualSampleRateRef = useRef<number>(sampleRate);
  const lastBarPushRef = useRef<number>(0);

  // Keep source label in sync with Settings while idle
  useEffect(() => {
    if (statusRef.current === 'idle') {
      setActiveSourceLabel(inputMode === 'demo' ? 'Acoustic Test Signal' : 'Live Microphone');
      setNotice(null);
      setNoticeTone('info');
    }
  }, [inputMode]);

  const stopMediaRecorderGracefully = useCallback(async (): Promise<Blob | null> => {
    const mr = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (!mr) {
      return mediaChunksRef.current.length > 0
        ? new Blob(mediaChunksRef.current, { type: chosenMimeRef.current || 'audio/webm' })
        : null;
    }

    const mimeType = mr.mimeType || chosenMimeRef.current || 'audio/webm';

    if (mr.state === 'inactive') {
      return mediaChunksRef.current.length > 0
        ? new Blob(mediaChunksRef.current, { type: mimeType })
        : null;
    }

    await new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        resolve();
      };
      const timeoutId = setTimeout(finish, 1500);

      mr.onstop = () => {
        finish();
      };
      mr.onerror = () => {
        finish();
      };

      try {
        if (mr.state === 'recording' && typeof mr.requestData === 'function') {
          try {
            mr.requestData();
          } catch {
            // Some browsers throw if requestData is called right before stop
          }
        }
        mr.stop();
      } catch {
        finish();
      }
    });

    if (mediaChunksRef.current.length === 0) {
      return null;
    }
    return new Blob(mediaChunksRef.current, { type: mimeType });
  }, []);

  const cleanupAudioGraph = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaRecorderRef.current) {
      const mr = mediaRecorderRef.current;
      mediaRecorderRef.current = null;
      mr.ondataavailable = null;
      mr.onstop = null;
      mr.onerror = null;
      if (mr.state !== 'inactive') {
        try {
          mr.stop();
        } catch {
          // Ignore stop errors during cleanup
        }
      }
    }
    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      processorRef.current = null;
    }
    if (muteGainRef.current) {
      try {
        muteGainRef.current.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      muteGainRef.current = null;
    }
    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      analyserRef.current = null;
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      sourceNodeRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupAudioGraph();
    };
  }, [cleanupAudioGraph]);

  const startAnimationLoop = useCallback(() => {
    lastTickRef.current = performance.now();
    lastBarPushRef.current = performance.now();

    const tick = (now: number) => {
      if (statusRef.current !== 'recording') {
        rafRef.current = null;
        return;
      }

      const prev = lastTickRef.current ?? now;
      const dt = Math.min(250, Math.max(0, now - prev));
      lastTickRef.current = now;
      elapsedRef.current += dt;

      if (now - lastBarPushRef.current >= 65) {
        lastBarPushRef.current = now;

        let amp = 0.08;
        let db = -55;

        if (!usingDemoRef.current && analyserRef.current) {
          const buf = new Float32Array(analyserRef.current.fftSize);
          analyserRef.current.getFloatTimeDomainData(buf);
          db = computeRmsDb(buf);
          amp = dbToNormalizedAmplitude(db);
        } else {
          const t = elapsedRef.current / 1000;
          const speech =
            0.18 +
            0.62 *
              Math.pow(Math.abs(Math.sin(t * 3.1 + demoSeedRef.current)), 1.4) *
              (0.55 + 0.45 * Math.sin(t * 1.9 + 0.5)) +
            0.12 * Math.abs(Math.sin(t * 11.3));
          amp = Math.max(0.08, Math.min(0.96, speech));
          db = -60 + amp * 54;
        }

        setElapsedMs(elapsedRef.current);
        setCurrentDb(Math.round(db));
        allPeaksRef.current.push(amp);
        setLiveBars((prevBars) => {
          const next = prevBars.length >= MAX_LIVE_BARS ? prevBars.slice(1) : [...prevBars];
          next.push(amp);
          return next;
        });
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const requestMicrophoneStream = useCallback(async (): Promise<MediaStream> => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      const err = new Error('navigator.mediaDevices.getUserMedia is not available');
      err.name = 'UnsupportedMediaDevices';
      throw err;
    }

    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
    } catch (firstErr) {
      const errName =
        typeof firstErr === 'object' && firstErr !== null
          ? (firstErr as { name?: string }).name ?? ''
          : '';
      // Retry with minimal constraints when a device rejects specific audio constraints
      if (
        errName === 'OverconstrainedError' ||
        errName === 'ConstraintNotSatisfiedError' ||
        errName === 'TypeError' ||
        errName === 'NotSupportedError'
      ) {
        return await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      }
      throw firstErr;
    }
  }, []);

  const startRecording = useCallback(async () => {
    if (statusRef.current !== 'idle' || isSavingRef.current) return;
    cleanupAudioGraph();

    setNotice(null);
    setNoticeTone('info');
    elapsedRef.current = 0;
    allPeaksRef.current = [];
    pcmChunksRef.current = [];
    mediaChunksRef.current = [];
    chosenMimeRef.current = undefined;
    setElapsedMs(0);
    setLiveBars([]);
    setMarkers([]);
    setCurrentDb(-54);
    demoSeedRef.current += 1;

    // Explicit Acoustic Test Signal mode (only when user selects it in Settings)
    if (inputMode === 'demo') {
      usingDemoRef.current = true;
      actualSampleRateRef.current = 22050;
      setActiveSourceLabel('Acoustic Test Signal');
      statusRef.current = 'recording';
      setStatus('recording');
      startAnimationLoop();
      return;
    }

    // Live Microphone mode — create & unlock AudioContext synchronously inside user gesture
    const AudioCtx = getAudioContextConstructor();
    let ctx: AudioContext | null = null;
    if (AudioCtx) {
      try {
        ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
      } catch {
        ctx = null;
      }
    }

    let stream: MediaStream;
    try {
      stream = await requestMicrophoneStream();
    } catch (err) {
      if (ctx) {
        ctx.close().catch(() => {});
      }
      const isSecure = typeof window === 'undefined' ? true : window.isSecureContext;
      setNotice(classifyMicrophoneError(err, isSecure));
      setNoticeTone('error');
      setActiveSourceLabel('Live Microphone');
      return;
    }

    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0 || audioTracks[0].readyState === 'ended') {
      stream.getTracks().forEach((t) => t.stop());
      if (ctx) {
        ctx.close().catch(() => {});
      }
      setNotice(
        'Microphone stream started with no active audio track. Check your input device and try again.'
      );
      setNoticeTone('error');
      return;
    }

    streamRef.current = stream;

    // Set up Web Audio metering + zero-gain PCM capture
    if (ctx) {
      try {
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.6;
        source.connect(analyser);

        audioCtxRef.current = ctx;
        sourceNodeRef.current = source;
        analyserRef.current = analyser;
        actualSampleRateRef.current = ctx.sampleRate;

        // Route ScriptProcessorNode through a muted GainNode(0) to avoid feedback while capturing PCM
        if (typeof ctx.createScriptProcessor === 'function') {
          const processor = ctx.createScriptProcessor(2048, 1, 1);
          const muteGain = ctx.createGain();
          muteGain.gain.value = 0;

          processor.onaudioprocess = (event) => {
            if (statusRef.current !== 'recording') return;
            const channelData = event.inputBuffer.getChannelData(0);
            pcmChunksRef.current.push(new Float32Array(channelData));
          };

          analyser.connect(processor);
          processor.connect(muteGain);
          muteGain.connect(ctx.destination);

          processorRef.current = processor;
          muteGainRef.current = muteGain;
        }
      } catch {
        // Continue with MediaRecorder even if Web Audio graph setup fails on a restricted device
      }
    }

    // Set up native MediaRecorder as the primary, mobile-reliable real-microphone capture engine
    let mediaRecorderStarted = false;
    if (typeof MediaRecorder !== 'undefined') {
      try {
        const mimeType = selectSupportedRecorderMimeType(
          (mime) => MediaRecorder.isTypeSupported(mime),
          format
        );
        chosenMimeRef.current = mimeType;
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);

        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            mediaChunksRef.current.push(event.data);
          }
        };

        recorder.start(250);
        mediaRecorderRef.current = recorder;
        mediaRecorderStarted = true;
      } catch {
        mediaRecorderStarted = false;
      }
    }

    if (!mediaRecorderStarted && !processorRef.current) {
      cleanupAudioGraph();
      setNotice(
        'This browser could not start an audio capture pipeline for your microphone. Try Chrome or Firefox over HTTPS.'
      );
      setNoticeTone('error');
      return;
    }

    const firstTrack = audioTracks[0];
    setActiveSourceLabel(firstTrack?.label || 'System Microphone');
    usingDemoRef.current = false;
    statusRef.current = 'recording';
    setStatus('recording');
    startAnimationLoop();
  }, [cleanupAudioGraph, format, inputMode, requestMicrophoneStream, startAnimationLoop]);

  const pauseRecording = useCallback(() => {
    if (statusRef.current !== 'recording') return;
    statusRef.current = 'paused';
    setStatus('paused');
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.pause();
      } catch {
        // Some browsers do not support pause on certain codecs
      }
    }
  }, []);

  const resumeRecording = useCallback(() => {
    if (statusRef.current !== 'paused') return;
    statusRef.current = 'recording';
    setStatus('recording');
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      try {
        mediaRecorderRef.current.resume();
      } catch {
        // Ignore resume errors
      }
    }
    startAnimationLoop();
  }, [startAnimationLoop]);

  const resetState = useCallback(() => {
    cleanupAudioGraph();
    statusRef.current = 'idle';
    setStatus('idle');
    elapsedRef.current = 0;
    allPeaksRef.current = [];
    pcmChunksRef.current = [];
    mediaChunksRef.current = [];
    chosenMimeRef.current = undefined;
    setElapsedMs(0);
    setLiveBars([]);
    setMarkers([]);
    setCurrentDb(-60);
    setActiveSourceLabel(inputMode === 'demo' ? 'Acoustic Test Signal' : 'Live Microphone');
  }, [cleanupAudioGraph, inputMode]);

  const discardRecording = useCallback(() => {
    resetState();
    setNotice('Recording discarded.');
    setNoticeTone('info');
  }, [resetState]);

  const addMarker = useCallback((label?: string) => {
    if (statusRef.current === 'idle') return;
    setMarkers((prev) => [
      ...prev,
      {
        id: `mk-${Date.now()}-${prev.length + 1}`,
        timeMs: elapsedRef.current,
        label: label?.trim() || `Marker ${prev.length + 1}`,
      },
    ]);
  }, []);

  const stopAndSave = useCallback(
    async (customTitle?: string) => {
      if (statusRef.current === 'idle' || isSavingRef.current) return;
      isSavingRef.current = true;

      // Freeze UI timer & RAF immediately while flushing recorded audio
      statusRef.current = 'paused';
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      try {
        const finalDurationMs = Math.max(500, elapsedRef.current);
        const savedMarkers = [...markers];
        const recordedPeaks = [...allPeaksRef.current];
        const capturedPcm = [...pcmChunksRef.current];
        const capturedRate = actualSampleRateRef.current;
        const wasDemo = usingDemoRef.current;

        let finalBlob: Blob | null = null;
        let finalMimeType = 'audio/wav';
        let finalExtension = 'wav';
        let finalPeaks: number[] = downsamplePeaks(recordedPeaks, 64);

        if (wasDemo) {
          // Only synthesize demo audio when the user explicitly chose Acoustic Test Signal mode
          const synth = synthesizeDemoAudio(finalDurationMs / 1000, 22050, demoSeedRef.current);
          const wavBytes = encodePcm16Wav(synth.samples, 22050);
          finalBlob = new Blob([wavBytes], { type: 'audio/wav' });
          finalMimeType = 'audio/wav';
          finalExtension = 'wav';
          finalPeaks =
            recordedPeaks.length > 4 ? downsamplePeaks(recordedPeaks, 64) : synth.peaks;
        } else {
          // Real microphone path: flush MediaRecorder and NEVER fall back to synthetic tones
          const mediaBlob = await stopMediaRecorderGracefully();
          const hasRealPcm = capturedPcm.length > 0 && hasNonSilentPcm(capturedPcm);

          if (format === 'wav') {
            if (hasRealPcm) {
              const totalLength = capturedPcm.reduce((sum, c) => sum + c.length, 0);
              const merged = new Float32Array(totalLength);
              let offset = 0;
              for (const chunk of capturedPcm) {
                merged.set(chunk, offset);
                offset += chunk.length;
              }
              const wavBytes = encodePcm16Wav(merged, capturedRate);
              finalBlob = new Blob([wavBytes], { type: 'audio/wav' });
              finalMimeType = 'audio/wav';
              finalExtension = 'wav';
            } else if (mediaBlob && mediaBlob.size > 0) {
              // Convert real MediaRecorder blob to 16-bit PCM WAV when ScriptProcessor was silent/throttled
              let convertedWav: Blob | null = null;
              const decodeCtx = audioCtxRef.current;
              if (decodeCtx && typeof decodeCtx.decodeAudioData === 'function') {
                try {
                  const arrayBuffer = await mediaBlob.arrayBuffer();
                  const decoded = await decodeCtx.decodeAudioData(arrayBuffer.slice(0));
                  const mono = mixAudioBufferToMono(decoded);
                  const wavBytes = encodePcm16Wav(mono, decoded.sampleRate);
                  convertedWav = new Blob([wavBytes], { type: 'audio/wav' });
                } catch {
                  convertedWav = null;
                }
              }

              if (convertedWav) {
                finalBlob = convertedWav;
                finalMimeType = 'audio/wav';
                finalExtension = 'wav';
              } else {
                finalBlob = mediaBlob;
                finalMimeType = mediaBlob.type || 'audio/webm';
                finalExtension = extensionFromMimeType(finalMimeType);
              }
            } else if (capturedPcm.length > 0) {
              // Quiet room recording captured valid PCM buffers
              const totalLength = capturedPcm.reduce((sum, c) => sum + c.length, 0);
              const merged = new Float32Array(totalLength);
              let offset = 0;
              for (const chunk of capturedPcm) {
                merged.set(chunk, offset);
                offset += chunk.length;
              }
              const wavBytes = encodePcm16Wav(merged, capturedRate);
              finalBlob = new Blob([wavBytes], { type: 'audio/wav' });
              finalMimeType = 'audio/wav';
              finalExtension = 'wav';
            }
          } else {
            // Compressed format (OGG Opus / M4A): prefer the native MediaRecorder blob directly
            if (mediaBlob && mediaBlob.size > 0) {
              finalBlob = mediaBlob;
              finalMimeType = mediaBlob.type || 'audio/webm';
              finalExtension = extensionFromMimeType(finalMimeType);
            } else if (capturedPcm.length > 0) {
              const totalLength = capturedPcm.reduce((sum, c) => sum + c.length, 0);
              const merged = new Float32Array(totalLength);
              let offset = 0;
              for (const chunk of capturedPcm) {
                merged.set(chunk, offset);
                offset += chunk.length;
              }
              const wavBytes = encodePcm16Wav(merged, capturedRate);
              finalBlob = new Blob([wavBytes], { type: 'audio/wav' });
              finalMimeType = 'audio/wav';
              finalExtension = 'wav';
            }
          }

          if (!finalBlob || finalBlob.size === 0) {
            resetState();
            setNotice(
              'No microphone audio was captured. Verify your microphone is not muted and has browser permission.'
            );
            setNoticeTone('error');
            return;
          }
        }

        const audioUrl =
          typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
            ? URL.createObjectURL(finalBlob)
            : undefined;

        const now = new Date();
        const defaultTitle = `Recording ${now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })}`;

        const item: RecordingItem = {
          id: `rec-${Date.now()}`,
          title: customTitle?.trim() || defaultTitle,
          createdAt: now.toISOString(),
          durationMs: finalDurationMs,
          format,
          sampleRate,
          sizeBytes: finalBlob.size,
          starred: false,
          platform,
          peaks: finalPeaks,
          markers: savedMarkers,
          audioUrl,
          audioMimeType: finalMimeType,
          audioExtension: finalExtension,
        };

        resetState();
        setNotice(null);
        setNoticeTone('info');
        onRecordingSaved(item);
      } finally {
        isSavingRef.current = false;
      }
    },
    [
      format,
      markers,
      onRecordingSaved,
      platform,
      resetState,
      sampleRate,
      stopMediaRecorderGracefully,
    ]
  );

  const getLivePcmSnapshot = useCallback((): LivePcmSnapshot => {
    if (usingDemoRef.current) {
      const durationSec = Math.max(0.5, Math.min(10, elapsedRef.current / 1000));
      const synth = synthesizeDemoAudio(durationSec, 16000, demoSeedRef.current);
      return {
        chunks: [synth.samples],
        sampleRate: 16000,
        elapsedMs: elapsedRef.current,
        isDemo: true,
      };
    }
    return {
      chunks: pcmChunksRef.current.slice(),
      sampleRate: actualSampleRateRef.current,
      elapsedMs: elapsedRef.current,
      isDemo: false,
    };
  }, []);

  return {
    status,
    elapsedMs,
    currentDb,
    liveBars,
    markers,
    activeSourceLabel,
    notice,
    noticeTone,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopAndSave,
    discardRecording,
    addMarker,
    getLivePcmSnapshot,
  };
}
