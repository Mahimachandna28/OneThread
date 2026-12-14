import { useEffect, useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cx } from '../lib/utils';
import { Face } from './bits';

/** Counts up from 0 when a number first appears or changes. */
export function useCount(target: number, ms = 700) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return setN(target);
    let raf = 0;
    const start = performance.now();
    const from = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      setN(Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return n;
}

export function PageTitle({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[26px] leading-tight">{title}</h1>
        {sub && <p className="mt-1 text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Banner({ title, text, children, face }: { title: string; text: ReactNode; children?: ReactNode; face: { name: string; color?: string } }) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gold px-6 py-6 text-white sm:px-8">
      <svg className="pointer-events-none absolute -right-10 -top-16 opacity-20" width="320" height="320" viewBox="0 0 200 200" aria-hidden>
        <circle cx="100" cy="100" r="80" fill="none" stroke="#fff" strokeWidth="1" />
        <circle cx="100" cy="100" r="58" fill="none" stroke="#fff" strokeWidth="1" />
      </svg>
      <div className="relative flex items-center gap-6">
        <div className="min-w-0 flex-1">
          <h2 className="text-[22px] font-semibold text-white sm:text-2xl">{title}</h2>
          <p className="mt-1 max-w-lg text-[13px] font-medium text-white">{text}</p>
          {children && <div className="mt-5 flex flex-wrap gap-3">{children}</div>}
        </div>
        <div className="hidden shrink-0 rounded-full border-4 border-white/40 p-1.5 sm:block">
          <Face name={face.name} color={face.color} size={92} />
        </div>
      </div>
    </div>
  );
}

export const BannerButton = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button onClick={onClick} className="rounded-xl bg-white px-4 py-2.5 text-[13px] font-semibold text-[#2A2117] shadow-sm transition hover:-translate-y-px hover:shadow">
    {children}
  </button>
);

export function Stat({ icon: Icon, value, label, onClick, tone }: { icon: LucideIcon; value: number | string; label: string; onClick?: () => void; tone?: 'alert' }) {
  const n = useCount(typeof value === 'number' ? value : 0);
  const El = onClick ? 'button' : 'div';
  return (
    <El onClick={onClick} className={cx('flex items-center gap-3.5 rounded-2xl border border-line bg-card px-4 py-4 text-left shadow-soft', onClick && 'transition hover:-translate-y-0.5 hover:border-gold')}>
      <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-xl', tone === 'alert' ? 'bg-clay-soft text-clay' : 'bg-gold-soft text-gold-deep')}>
        <Icon size={19} />
      </span>
      <span className="min-w-0">
        <span className={cx('block font-semibold leading-tight', typeof value === 'number' ? 'text-[22px]' : 'text-[16px]')}>{typeof value === 'number' ? n : value}</span>
        <span className="block text-xs leading-snug text-muted">{label}</span>
      </span>
    </El>
  );
}

export const DEPT_COLOR: Record<string, string> = { Faculty: '#5B8DEF', Finance: '#E5B22F', Counselling: '#6BA539', 'Student Affairs': '#9C6ADE', Coordinator: '#C9A063' };

export const PALETTE = ['#6BA539', '#5B8DEF', '#E5B22F', '#D9503F', '#9C6ADE', '#3FA7A0', '#C9A063'];

export interface Part {
  label: string;
  value: number;
  color: string;
  sub?: string;
  /** optional second bar value, e.g. done of total */
  of?: number;
}

export function Donut({ parts, center, caption }: { parts: Part[]; center: ReactNode; caption?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOn(true), 60);
    return () => clearTimeout(t);
  }, []);
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const r = 62;
  const C = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="relative mx-auto h-[180px] w-[180px] shrink-0">
      <svg viewBox="0 0 160 160" className="-rotate-90" width="180" height="180" role="img" aria-label={caption}>
        <circle cx="80" cy="80" r={r} fill="none" strokeWidth="24" className="stroke-bubble" />
        {parts.map((p) => {
          const len = (p.value / total) * C;
          const el = (
            <circle
              key={p.label}
              cx="80"
              cy="80"
              r={r}
              fill="none"
              stroke={p.color}
              strokeWidth="24"
              strokeDasharray={`${on ? len : 0} ${C}`}
              strokeDashoffset={-acc}
              style={{ transition: 'stroke-dasharray .9s cubic-bezier(.2,.8,.2,1)' }}
            >
              <title>{`${p.label}: ${p.value}`}</title>
            </circle>
          );
          acc += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{center}</div>
    </div>
  );
}

export function Legend({ parts, max }: { parts: Part[]; max?: number }) {
  const top = max ?? Math.max(1, ...parts.map((p) => p.of ?? p.value));
  return (
    <ul className="w-full space-y-4">
      {parts.map((p) => (
        <li key={p.label}>
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className="flex min-w-0 items-center gap-2 font-medium">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: p.color }} />
              <span className="truncate">{p.label}</span>
              {p.sub && <span className="truncate font-normal text-muted">{p.sub}</span>}
            </span>
            <span className="font-semibold">{p.of !== undefined ? `${p.value}/${p.of}` : p.value}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-bubble">
            <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${(p.value / (p.of ?? top)) * 100}%`, background: p.color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ChartCard({ title, right, parts, legend, center, caption, max }: { title: string; right?: ReactNode; parts: Part[]; legend?: Part[]; center: ReactNode; caption: string; max?: number }) {
  return (
    <div className="panel">
      <div className="mb-5 flex items-baseline justify-between gap-3">
        <h2 className="text-[15px]">{title}</h2>
        {right && <span className="text-[15px] font-semibold">{right}</span>}
      </div>
      {parts.length === 0 ? (
        <p className="py-10 text-center text-muted">Nothing to show yet.</p>
      ) : (
        <div className="flex flex-col items-center gap-8 sm:flex-row">
          <Donut parts={parts} center={center} caption={caption} />
          <Legend parts={legend ?? parts} max={max} />
        </div>
      )}
    </div>
  );
}

/* ---------- right-hand activity column ---------- */

export function ActivityGroup({ title, onAll, children, empty }: { title: string; onAll?: () => void; children: ReactNode; empty?: string }) {
  const has = Array.isArray(children) ? children.filter(Boolean).length > 0 : !!children;
  return (
    <section className="mb-7">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[13px] font-semibold">{title}</h3>
        {onAll && (
          <button onClick={onAll} className="text-xs font-medium text-gold-deep hover:underline">
            View all
          </button>
        )}
      </div>
      <div className="space-y-2.5">{has ? children : <p className="rounded-xl bg-card/60 px-3 py-3 text-xs text-muted">{empty ?? 'Nothing here yet.'}</p>}</div>
    </section>
  );
}

export function DateTile({ iso }: { iso: string }) {
  const d = new Date(iso);
  return (
    <span className="grid h-11 w-10 shrink-0 place-items-center rounded-xl border border-line bg-paper leading-none">
      <span className="text-[15px] font-semibold">{d.getDate()}</span>
      <span className="-mt-2 text-[9px] uppercase tracking-wide text-muted">{d.toLocaleDateString('en-IN', { month: 'short' })}</span>
    </span>
  );
}

export function ActivityCard({ lead, title, sub, onClick, dot }: { lead: ReactNode; title: ReactNode; sub: ReactNode; onClick?: () => void; dot?: boolean }) {
  const El = onClick ? 'button' : 'div';
  return (
    <El onClick={onClick} className={cx('flex w-full animate-in items-center gap-3 rounded-2xl bg-card px-3 py-2.5 text-left shadow-soft', onClick && 'transition hover:-translate-y-0.5')}>
      <span className="relative">
        {lead}
        {dot && <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-[#4CAF50]" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium">{title}</span>
        <span className="block truncate text-[11px] text-muted">{sub}</span>
      </span>
    </El>
  );
}
