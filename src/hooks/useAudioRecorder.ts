import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type AudioFormatId,
  type RecordingItem,
  type RecordingMarker,
  type SampleRateHz,
  type TargetPlatform,
  computeRmsDb,
  dbToNormalizedAmplitude,
  downsamplePeaks,
  encodePcm16Wav,
  synthesizeDemoAudio,
} from '../utils/audioLogic';

export type RecorderStatus = 'idle' | 'recording' | 'paused';
export type InputSourceMode = 'auto' | 'demo';

interface UseAudioRecorderOptions {
  format: AudioFormatId;
  sampleRate: SampleRateHz;
  platform: TargetPlatform;
  inputMode: InputSourceMode;
  onRecordingSaved: (item: RecordingItem) => void;
}

export interface UseAudioRecorderResult {
  status: RecorderStatus;
  elapsedMs: number;
  currentDb: number;
  liveBars: number[];
  markers: RecordingMarker[];
  activeSourceLabel: string;
  notice: string | null;
  startRecording: () => Promise<void>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopAndSave: (customTitle?: string) => void;
  discardRecording: () => void;
  addMarker: (label?: string) => void;
}

const MAX_LIVE_BARS = 72;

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
    inputMode === 'demo' ? 'Simulated Acoustic Input' : 'Default Microphone'
  );
  const [notice, setNotice] = useState<string | null>(null);

  const statusRef = useRef<RecorderStatus>('idle');
  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const allPeaksRef = useRef<number[]>([]);
  const usingDemoRef = useRef(false);
  const demoSeedRef = useRef(3);

  // Real Web Audio capture refs
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const pcmChunksRef = useRef<Float32Array[]>([]);
  const actualSampleRateRef = useRef<number>(sampleRate);
  const lastBarPushRef = useRef<number>(0);

  const cleanupAudioGraph = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (analyserRef.current) {
      analyserRef.current.disconnect();
      analyserRef.current = null;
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
      setElapsedMs(elapsedRef.current);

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

      setCurrentDb(Math.round(db));

      if (now - lastBarPushRef.current >= 65) {
        lastBarPushRef.current = now;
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

  const startRecording = useCallback(async () => {
    if (statusRef.current !== 'idle') return;
    cleanupAudioGraph();

    setNotice(null);
    elapsedRef.current = 0;
    allPeaksRef.current = [];
    pcmChunksRef.current = [];
    setElapsedMs(0);
    setLiveBars([]);
    setMarkers([]);
    setCurrentDb(-54);
    demoSeedRef.current += 1;

    let startedRealMic = false;
    if (
      inputMode === 'auto' &&
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            channelCount: 1,
          },
        });
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;

        const processor = ctx.createScriptProcessor(2048, 1, 1);
        processor.onaudioprocess = (event) => {
          if (statusRef.current !== 'recording') return;
          const channelData = event.inputBuffer.getChannelData(0);
          pcmChunksRef.current.push(new Float32Array(channelData));
        };

        source.connect(analyser);
        analyser.connect(processor);
        processor.connect(ctx.destination);

        streamRef.current = stream;
        audioCtxRef.current = ctx;
        analyserRef.current = analyser;
        processorRef.current = processor;
        actualSampleRateRef.current = ctx.sampleRate;

        const firstTrack = stream.getAudioTracks()[0];
        setActiveSourceLabel(firstTrack?.label || 'System Microphone');
        usingDemoRef.current = false;
        startedRealMic = true;
      } catch {
        startedRealMic = false;
      }
    }

    if (!startedRealMic) {
      usingDemoRef.current = true;
      actualSampleRateRef.current = 22050;
      setActiveSourceLabel('Simulated Acoustic Input');
      if (inputMode === 'auto') {
        setNotice('Microphone unavailable in this environment — capturing synthesized acoustic test signal.');
      }
    }

    statusRef.current = 'recording';
    setStatus('recording');
    startAnimationLoop();
  }, [cleanupAudioGraph, inputMode, startAnimationLoop]);

  const pauseRecording = useCallback(() => {
    if (statusRef.current !== 'recording') return;
    statusRef.current = 'paused';
    setStatus('paused');
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const resumeRecording = useCallback(() => {
    if (statusRef.current !== 'paused') return;
    statusRef.current = 'recording';
    setStatus('recording');
    startAnimationLoop();
  }, [startAnimationLoop]);

  const resetState = useCallback(() => {
    cleanupAudioGraph();
    statusRef.current = 'idle';
    setStatus('idle');
    elapsedRef.current = 0;
    allPeaksRef.current = [];
    pcmChunksRef.current = [];
    setElapsedMs(0);
    setLiveBars([]);
    setMarkers([]);
    setCurrentDb(-60);
  }, [cleanupAudioGraph]);

  const discardRecording = useCallback(() => {
    resetState();
    setNotice('Recording discarded.');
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
    (customTitle?: string) => {
      if (statusRef.current === 'idle') return;

      const finalDurationMs = Math.max(500, elapsedRef.current);
      const savedMarkers = [...markers];
      let wavBytes: Uint8Array<ArrayBuffer>;
      let finalPeaks: number[];

      if (!usingDemoRef.current && pcmChunksRef.current.length > 0) {
        const totalLength = pcmChunksRef.current.reduce((sum, c) => sum + c.length, 0);
        const merged = new Float32Array(totalLength);
        let offset = 0;
        for (const chunk of pcmChunksRef.current) {
          merged.set(chunk, offset);
          offset += chunk.length;
        }
        wavBytes = encodePcm16Wav(merged, actualSampleRateRef.current);
        finalPeaks = downsamplePeaks(allPeaksRef.current, 64);
      } else {
        const synth = synthesizeDemoAudio(finalDurationMs / 1000, 22050, demoSeedRef.current);
        wavBytes = encodePcm16Wav(synth.samples, 22050);
        finalPeaks =
          allPeaksRef.current.length > 4
            ? downsamplePeaks(allPeaksRef.current, 64)
            : synth.peaks;
      }

      const audioUrl =
        typeof Blob !== 'undefined' && typeof URL !== 'undefined'
          ? URL.createObjectURL(new Blob([wavBytes], { type: 'audio/wav' }))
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
        sizeBytes: wavBytes.byteLength,
        starred: false,
        platform,
        peaks: finalPeaks,
        markers: savedMarkers,
        audioUrl,
      };

      resetState();
      setNotice(null);
      onRecordingSaved(item);
    },
    [format, markers, onRecordingSaved, platform, resetState, sampleRate]
  );

  return {
    status,
    elapsedMs,
    currentDb,
    liveBars,
    markers,
    activeSourceLabel,
    notice,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopAndSave,
    discardRecording,
    addMarker,
  };
}
