import { cx } from '../lib/utils';

export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden>
      <rect width="40" height="40" rx="11" fill="#183B53" />
      {/* three strands joining into one thread */}
      <path d="M9 12c6 0 8 8 11 8" stroke="#83D66C" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity=".55" />
      <path d="M9 28c6 0 8-8 11-8" stroke="#83D66C" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity=".55" />
      <path d="M9 20h22" stroke="#83D66C" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="31" cy="20" r="3.4" fill="#83D66C" />
    </svg>
  );
}

export function Wordmark({ light, className, sub = true }: { light?: boolean; className?: string; sub?: boolean }) {
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <LogoMark />
      <div className="leading-tight">
        <div className={cx('font-display text-[17px] font-bold tracking-tight', light ? 'text-white' : 'text-navy')}>
          One<span className="text-accent">Thread</span>
        </div>
        {sub && <div className={cx('text-[10.5px] font-medium', light ? 'text-white/55' : 'text-slate-500')}>Joined-up student support</div>}
      </div>
    </div>
  );
}

export const TAGLINE = 'One Student. One Coordinator. One Connected Team.';
export const PROMISE = 'No student should be left wondering what happens next.';
