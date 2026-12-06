import { useEffect, useRef } from 'react';
import type { RecordingMarker } from '../utils/audioLogic';

interface WaveformCanvasProps {
  bars: number[];
  isRecording: boolean;
  isPaused: boolean;
  elapsedMs: number;
  markers: RecordingMarker[];
  primaryColor: string;
  recordColor: string;
  outlineColor: string;
}

export function WaveformCanvas({
  bars,
  isRecording,
  isPaused,
  elapsedMs,
  markers,
  primaryColor,
  recordColor,
  outlineColor,
}: WaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(240, Math.floor(rect.width));
    const height = Math.max(120, Math.floor(rect.height));

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const midY = height / 2;

    // Subtle horizontal centerline
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(width, midY);
    ctx.stroke();

    const maxBars = 72;
    const gap = 4;
    const barWidth = Math.max(3, (width - (maxBars - 1) * gap) / maxBars);

    if (bars.length === 0) {
      // Quiet idle baseline ticks
      ctx.fillStyle = outlineColor;
      ctx.globalAlpha = 0.45;
      for (let i = 0; i < maxBars; i += 1) {
        const x = i * (barWidth + gap);
        const h = 6;
        ctx.beginPath();
        ctx.roundRect(x, midY - h / 2, barWidth, h, barWidth / 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    ctx.fillStyle = isRecording ? recordColor : primaryColor;
    ctx.globalAlpha = isPaused ? 0.55 : 0.95;

    for (let i = 0; i < bars.length; i += 1) {
      const amp = Math.max(0.06, Math.min(1, bars[i]));
      const barHeight = Math.max(8, amp * (height - 28));
      const x = width - (bars.length - i) * (barWidth + gap);
      const y = midY - barHeight / 2;
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barHeight, barWidth / 2);
      ctx.fill();
    }

    // Draw markers placed during this recording
    if (markers.length > 0 && elapsedMs > 0) {
      ctx.globalAlpha = 1;
      for (const marker of markers) {
        const ratio = Math.max(0.04, Math.min(0.96, marker.timeMs / elapsedMs));
        const mx = ratio * width;
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(mx, 10);
        ctx.lineTo(mx, height - 10);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = primaryColor;
        ctx.beginPath();
        ctx.arc(mx, 10, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }, [bars, elapsedMs, isPaused, isRecording, markers, outlineColor, primaryColor, recordColor]);

  return (
    <div
      data-testid="waveform-canvas-container"
      data-state={isRecording ? 'recording' : isPaused ? 'paused' : 'idle'}
      className="relative h-40 sm:h-48 w-full overflow-hidden rounded-2xl bg-[var(--m3-surface)] px-3 py-2"
    >
      <canvas
        ref={canvasRef}
        aria-label="Live audio waveform visualizer"
        className="h-full w-full block"
      />
    </div>
  );
}
