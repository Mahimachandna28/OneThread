import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store/AppStore';

/** Counts up to a number when it first appears or changes. */
export function Counter({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 700);
      const v = Math.round(a + (value - a) * (1 - Math.pow(1 - k, 3)));
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{shown}</>;
}

/** Circular progress that animates as it fills. */
export function Ring({ value, size = 132, stroke = 12, children }: { value: number; size?: number; stroke?: number; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.12)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#83D66C"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

const COLORS = ['#83D66C', '#246443', '#FDE68A', '#60A5FA', '#F472B6', '#ffffff'];

/** A short burst of confetti whenever a case is closed. */
export function Confetti() {
  const { celebrate } = useStore();
  const [bits, setBits] = useState<{ id: number; x: number; c: string; d: number; r: number }[]>([]);
  useEffect(() => {
    if (!celebrate) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    setBits(Array.from({ length: 70 }, (_, i) => ({ id: celebrate * 100 + i, x: Math.random() * 100, c: COLORS[i % COLORS.length], d: Math.random() * 0.6, r: Math.random() * 360 })));
    const t = setTimeout(() => setBits([]), 2600);
    return () => clearTimeout(t);
  }, [celebrate]);
  if (!bits.length) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden">
      {bits.map((b) => (
        <span key={b.id} className="absolute top-[-12px] h-3 w-2 animate-fall rounded-sm" style={{ left: `${b.x}%`, background: b.c, animationDelay: `${b.d}s`, transform: `rotate(${b.r}deg)` }} />
      ))}
    </div>
  );
}

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[80] flex w-[min(92vw,380px)] -translate-x-1/2 flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className={`animate-fadeUp rounded-2xl px-4 py-3 text-center text-sm font-medium shadow-lift ${t.tone === 'warn' ? 'bg-red-600 text-white' : 'bg-navy text-white'}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}
