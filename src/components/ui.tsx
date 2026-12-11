import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X, type LucideIcon } from 'lucide-react';
import { cx } from '../lib/utils';
import type { ActionStatus, CaseStatus, Department, Priority } from '../types';
import { DEPT_META, userById } from '../data/users';

/* ---------------- Card ---------------- */
export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('rounded-2xl border border-slate-200/70 bg-white shadow-card', className)} {...rest}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, icon: Icon, action }: { title: ReactNode; subtitle?: ReactNode; icon?: LucideIcon; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-forest-soft text-forest">
            <Icon size={16} />
          </div>
        )}
        <div className="min-w-0">
          <h3 className="font-display text-[15px] font-semibold text-navy">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

/* ---------------- Button ---------------- */
type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'subtle';
export function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; icon?: LucideIcon }) {
  const v: Record<Variant, string> = {
    primary: 'bg-navy text-white hover:bg-navy-2 shadow-sm',
    accent: 'bg-accent text-navy hover:brightness-95 shadow-sm font-semibold',
    secondary: 'bg-white text-navy border border-slate-200 hover:bg-slate-50 hover:border-slate-300',
    ghost: 'text-slate-600 hover:bg-slate-100 hover:text-navy',
    danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
    subtle: 'bg-forest-soft text-forest hover:bg-[#d4e8dc]',
  };
  const s = { sm: 'h-8 px-3 text-xs gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-12 px-6 text-[15px] gap-2' }[size];
  return (
    <button
      className={cx(
        'inline-flex select-none items-center justify-center whitespace-nowrap rounded-xl font-medium transition-all active:scale-[.98] disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
        v[variant],
        s,
        className,
      )}
      {...rest}
    >
      {Icon && <Icon size={size === 'sm' ? 14 : 16} />}
      {children}
    </button>
  );
}

/* ---------------- Badges ---------------- */
export function Badge({ children, className, dot }: { children: ReactNode; className?: string; dot?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold', className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full" style={{ background: dot }} />}
      {children}
    </span>
  );
}

export const PRIORITY_STYLE: Record<Priority, { cls: string; dot: string; hex: string }> = {
  Critical: { cls: 'bg-red-50 text-red-700 ring-1 ring-red-200', dot: '#DC2626', hex: '#DC2626' },
  High: { cls: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200', dot: '#D97706', hex: '#F59E0B' },
  Standard: { cls: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200', dot: '#64748B', hex: '#64748B' },
};
export const PriorityBadge = ({ p }: { p: Priority }) => (
  <Badge className={PRIORITY_STYLE[p].cls} dot={PRIORITY_STYLE[p].dot}>
    {p}
  </Badge>
);

export const STATUS_STYLE: Record<CaseStatus, string> = {
  New: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
  'Under Assessment': 'bg-violet-50 text-violet-700 ring-1 ring-violet-200',
  'In Progress': 'bg-forest-soft text-forest ring-1 ring-[#bcd9c8]',
  'Awaiting Follow-up': 'bg-cyan-50 text-cyan-800 ring-1 ring-cyan-200',
  'Awaiting Review': 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  Closed: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
};
export const StatusBadge = ({ s }: { s: CaseStatus }) => <Badge className={STATUS_STYLE[s]}>{s}</Badge>;

export const ACTION_STYLE: Record<ActionStatus, { cls: string; dot: string }> = {
  'Not Started': { cls: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200', dot: '#94A3B8' },
  'In Progress': { cls: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200', dot: '#2563EB' },
  Blocked: { cls: 'bg-red-50 text-red-700 ring-1 ring-red-200', dot: '#DC2626' },
  Completed: { cls: 'bg-forest-soft text-forest ring-1 ring-[#bcd9c8]', dot: '#246443' },
};
export const ActionBadge = ({ s }: { s: ActionStatus }) => (
  <Badge className={ACTION_STYLE[s].cls} dot={ACTION_STYLE[s].dot}>
    {s}
  </Badge>
);

export const DeptBadge = ({ d }: { d: Department }) => (
  <Badge className="ring-1 ring-black/5" dot={DEPT_META[d].color}>
    <span style={{ color: DEPT_META[d].color }}>{d}</span>
  </Badge>
);

/* ---------------- Avatar ---------------- */
export function Avatar({ userId, name, size = 32, color }: { userId?: string; name?: string; size?: number; color?: string }) {
  const u = userId ? userById(userId) : undefined;
  const label = u?.initials ?? (name ?? '?').replace('Dr. ', '').split(' ').map((s) => s[0]).slice(0, 2).join('');
  const bg = u?.color ?? color ?? '#183B53';
  return (
    <div
      className="grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-white"
      style={{ width: size, height: size, background: bg, fontSize: size * 0.36 }}
      aria-hidden
    >
      {label}
    </div>
  );
}

/* ---------------- Stat card ---------------- */
export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'navy',
  hint,
  onClick,
  active,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: 'navy' | 'green' | 'amber' | 'red' | 'blue' | 'violet';
  hint?: ReactNode;
  onClick?: () => void;
  active?: boolean;
}) {
  const tones = {
    navy: 'bg-navy/5 text-navy',
    green: 'bg-forest-soft text-forest',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-600',
    blue: 'bg-blue-50 text-blue-600',
    violet: 'bg-violet-50 text-violet-600',
  };
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      onClick={onClick}
      className={cx(
        'group rounded-2xl border bg-white p-4 text-left shadow-card transition-all',
        onClick && 'hover:-translate-y-0.5 hover:shadow-lift',
        active ? 'border-accent ring-2 ring-accent/40' : 'border-slate-200/70',
      )}
    >
      <div className="flex items-center justify-between">
        <div className={cx('grid h-9 w-9 place-items-center rounded-xl', tones[tone])}>
          <Icon size={18} />
        </div>
        {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
      </div>
      <div className="mt-3 font-display text-[28px] font-bold leading-none text-navy">{value}</div>
      <div className="mt-1.5 text-xs font-medium text-slate-500">{label}</div>
    </Comp>
  );
}

/* ---------------- Modal ---------------- */
export function Modal({ open, onClose, title, subtitle, children, footer, wide }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-navy/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal
        aria-label={title}
        className={cx('flex max-h-[92vh] w-full animate-pop flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-navy">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/* ---------------- Form fields ---------------- */
export function Field({ label, hint, error, children, required, group }: { label: string; hint?: string; error?: string; children: ReactNode; required?: boolean; group?: boolean }) {
  const Tag = group ? 'div' : 'label';
  return (
    <Tag className="block" {...(group ? { role: 'group', 'aria-label': label } : {})}>
      <span className="mb-1.5 block text-[13px] font-medium text-navy">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
    </Tag>
  );
}

export const inputCls =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy placeholder:text-slate-400 transition focus:border-forest focus:outline-none focus:ring-2 focus:ring-accent/40 disabled:bg-slate-50 disabled:text-slate-500';

/* ---------------- Progress ---------------- */
export function Progress({ value, className, color = '#83D66C' }: { value: number; className?: string; color?: string }) {
  return (
    <div className={cx('h-2 w-full overflow-hidden rounded-full bg-slate-100', className)}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
    </div>
  );
}

/* ---------------- Misc ---------------- */
export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
        <Icon size={22} />
      </div>
      <p className="mt-3 font-medium text-navy">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-forest">{eyebrow}</div>}
        <h1 className="font-display text-2xl font-bold tracking-tight text-navy md:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function DemoDataTag({ text = 'Illustrative demo data' }: { text?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 ring-1 ring-amber-200">
      {text}
    </span>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number; icon?: LucideIcon }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            'flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition',
            value === t.id ? 'bg-navy text-white shadow-sm' : 'text-slate-600 hover:bg-white hover:text-navy',
          )}
        >
          {t.icon && <t.icon size={15} />}
          {t.label}
          {t.count !== undefined && (
            <span className={cx('rounded-full px-1.5 text-[11px]', value === t.id ? 'bg-white/20' : 'bg-slate-200/70 text-slate-600')}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="flex items-center gap-3 text-left">
      <span className={cx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-forest' : 'bg-slate-300')}>
        <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </span>
      <span className="text-sm text-navy">{label}</span>
    </button>
  );
}
