import { useEffect, useRef, useState } from 'react';

// Draw one DSL step onto a 2d context (logical canvas 760 x 460).
export function drawStep(ctx, step) {
  ctx.save();
  ctx.strokeStyle = '#1f2937';
  ctx.fillStyle = '#1f2937';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.font = `${step.size || 18}px system-ui, sans-serif`;
  const s = step.s || 1;
  switch (step.t) {
    case 'label': {
      // Labels are left-aligned at x by default; step.a === 'c' centers the
      // text on x (used for labels above arrows). Safety net: measure the
      // text and clamp it inside the canvas so no label can be clipped or
      // overlap the edge — this also protects Groq-generated steps.
      const size = step.size || 18;
      ctx.font = `${size}px system-ui, sans-serif`;
      const w = ctx.measureText(step.text).width;
      let x = step.x;
      let y = step.y;
      if (step.a === 'c') {
        ctx.textAlign = 'center';
        x = Math.min(Math.max(x, 4 + w / 2), 756 - w / 2);
      } else {
        if (x + w > 756) x = 756 - w;
        if (x < 4) x = 4;
      }
      if (y < size) y = size;
      if (y > 452) y = 452;
      ctx.fillText(step.text, x, y);
      break;
    }
    case 'circle':
      ctx.beginPath();
      ctx.arc(step.x, step.y, step.r, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'rect':
      ctx.strokeRect(step.x, step.y, step.w, step.h);
      break;
    case 'line':
      ctx.beginPath();
      ctx.moveTo(step.x1, step.y1);
      ctx.lineTo(step.x2, step.y2);
      ctx.stroke();
      break;
    case 'arrow': {
      ctx.beginPath();
      ctx.moveTo(step.x1, step.y1);
      ctx.lineTo(step.x2, step.y2);
      ctx.stroke();
      const ang = Math.atan2(step.y2 - step.y1, step.x2 - step.x1);
      const hl = 14;
      ctx.beginPath();
      ctx.moveTo(step.x2, step.y2);
      ctx.lineTo(step.x2 - hl * Math.cos(ang - 0.45), step.y2 - hl * Math.sin(ang - 0.45));
      ctx.moveTo(step.x2, step.y2);
      ctx.lineTo(step.x2 - hl * Math.cos(ang + 0.45), step.y2 - hl * Math.sin(ang + 0.45));
      ctx.stroke();
      break;
    }
    case 'stick': {
      const { x, y } = step;
      // head
      ctx.beginPath(); ctx.arc(x, y - 34 * s, 12 * s, 0, Math.PI * 2); ctx.stroke();
      // body
      ctx.beginPath(); ctx.moveTo(x, y - 22 * s); ctx.lineTo(x, y + 18 * s); ctx.stroke();
      // arms
      ctx.beginPath(); ctx.moveTo(x - 18 * s, y - 8 * s); ctx.lineTo(x + 18 * s, y - 8 * s); ctx.stroke();
      // legs
      ctx.beginPath(); ctx.moveTo(x, y + 18 * s); ctx.lineTo(x - 14 * s, y + 44 * s); ctx.moveTo(x, y + 18 * s); ctx.lineTo(x + 14 * s, y + 44 * s); ctx.stroke();
      break;
    }
    case 'coil': {
      const { x, y, w, h } = step;
      ctx.beginPath();
      const turns = 6;
      const stepW = w / turns;
      ctx.moveTo(x, y + h / 2);
      for (let i = 0; i < turns; i++) {
        ctx.lineTo(x + stepW * (i + 0.25), y);
        ctx.lineTo(x + stepW * (i + 0.75), y + h);
      }
      ctx.lineTo(x + w, y + h / 2);
      ctx.stroke();
      break;
    }
    case 'drop': {
      const { x, y } = step;
      ctx.beginPath();
      ctx.moveTo(x, y - 22 * s);
      ctx.quadraticCurveTo(x + 16 * s, y + 2 * s, x + 10 * s, y + 14 * s);
      ctx.quadraticCurveTo(x, y + 24 * s, x - 10 * s, y + 14 * s);
      ctx.quadraticCurveTo(x - 16 * s, y + 2 * s, x, y - 22 * s);
      ctx.stroke();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

// Animated whiteboard: draws steps one at a time, with Play / Replay / Next.
export function Whiteboard({ steps, autoPlay = true }) {
  const canvasRef = useRef(null);
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    setShown(0);
    setPlaying(false);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [steps]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < shown; i++) drawStep(ctx, steps[i]);
  }, [shown, steps]);

  useEffect(() => {
    if (!playing) return;
    if (shown >= steps.length) { setPlaying(false); return; }
    timerRef.current = setTimeout(() => setShown((n) => n + 1), 900);
    return () => clearTimeout(timerRef.current);
  }, [playing, shown, steps.length]);

  useEffect(() => {
    if (autoPlay && steps.length > 0) setPlaying(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps]);

  const replay = () => { setShown(0); setPlaying(true); };
  const next = () => { setPlaying(false); setShown((n) => Math.min(n + 1, steps.length)); };

  return (
    <div>
      <div className="rounded-xl border-2 border-slate-700 bg-[#fffdf5] overflow-hidden shadow-sm">
        <canvas ref={canvasRef} width={760} height={460} className="w-full h-auto block" />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button onClick={() => setPlaying(!playing)} className="btn-primary" disabled={shown >= steps.length && !playing}>
          {playing ? 'Pause' : shown >= steps.length ? 'Finished' : 'Play'}
        </button>
        <button onClick={next} className="btn-secondary" disabled={shown >= steps.length}>Next step</button>
        <button onClick={replay} className="btn-secondary">Replay</button>
        <span className="text-sm text-slate-500 ml-1">Step {Math.min(shown, steps.length)} of {steps.length}</span>
        <div className="flex-1" />
        <div className="h-2 w-40 bg-slate-200 rounded-full overflow-hidden">
          <div className="h-full bg-amber-500 transition-all" style={{ width: `${steps.length ? (shown / steps.length) * 100 : 0}%` }} />
        </div>
      </div>
    </div>
  );
}
