import { useEffect, useRef } from 'react';

/**
 * Renders either a real-time Web Audio AnalyserNode waveform or an idle/searching editorial wave.
 */
export default function LiveWaveform({
  analyser = null,
  active = false,
  mode = 'bars', // 'bars' | 'idle'
  barCount = 36,
  color = '#C66A45',
  height = 56,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let rafId = null;
    const dataArray = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;

    let phase = 0;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const width = rect.width || 300;
      const h = height;

      if (canvas.width !== width * dpr || canvas.height !== h * dpr) {
        canvas.width = width * dpr;
        canvas.height = h * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, h);

      const gap = width / barCount;
      const barWidth = Math.max(2, gap * 0.45);

      if (analyser && active && dataArray) {
        analyser.getByteFrequencyData(dataArray);
      }

      phase += 0.035;

      for (let i = 0; i < barCount; i += 1) {
        let amplitude = 0.08;

        if (analyser && active && dataArray) {
          const binIndex = Math.min(
            dataArray.length - 1,
            Math.floor((i / barCount) * (dataArray.length * 0.75))
          );
          const raw = dataArray[binIndex] / 255;
          amplitude = Math.max(0.08, raw);
        } else if (mode === 'idle') {
          const wave = Math.sin(phase + i * 0.35) * 0.5 + 0.5;
          const envelope = Math.sin((i / (barCount - 1)) * Math.PI);
          amplitude = 0.14 + wave * envelope * 0.55;
        }

        const barHeight = Math.max(4, amplitude * (h - 8));
        const x = i * gap + (gap - barWidth) / 2;
        const y = (h - barHeight) / 2;

        ctx.fillStyle = color;
        ctx.globalAlpha = analyser && !active ? 0.28 : 0.85;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [analyser, active, mode, barCount, color, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ height: `${height}px` }}
      className="w-full block"
      aria-hidden="true"
    />
  );
}
