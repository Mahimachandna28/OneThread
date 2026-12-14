import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ChevronsUpDown, LogOut, Menu, Moon, RotateCcw, Sun, X } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { DEMO_LOGINS, ROLE_LABEL, userById } from '../data/users';
import { cx } from '../lib/utils';
import { Face, Mark, firstName } from './bits';

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

export function Shell({ nav, page, go, children, aside }: { nav: NavItem[]; page: string; go: (id: string) => void; children: ReactNode; aside?: ReactNode }) {
  const { user, login, reset, theme, setTheme } = useStore();
  const [open, setOpen] = useState(false);
  const [who, setWho] = useState(false);
  const whoRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => whoRef.current && !whoRef.current.contains(e.target as Node) && setWho(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
    setOpen(false);
  }, [page]);

  if (!user) return null;

  const sidebar = (
    <div className="flex h-full flex-col px-4 py-6 text-white">
      <div className="flex items-center justify-between px-2">
        <button onClick={() => login(null)} className="flex items-center gap-2.5" title="Back to the start">
          <Mark size={32} />
          <span className="text-[19px] font-bold tracking-tight">OneThread</span>
        </button>
        <button onClick={() => setOpen(false)} className="rounded-lg p-1 text-white/60 lg:hidden" aria-label="Close menu">
          <X size={20} />
        </button>
      </div>

      <nav className="mt-10 space-y-1.5" aria-label="Main">
        {nav.map((n) => {
          const on = n.id === page;
          return (
            <button
              key={n.id}
              onClick={() => go(n.id)}
              aria-current={on ? 'page' : undefined}
              className={cx(
                'flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] transition',
                on ? 'bg-gold font-semibold text-[#21180B] shadow-[0_6px_18px_-6px_rgba(201,160,99,.6)]' : 'text-white/60 hover:bg-white/5 hover:text-white',
              )}
            >
              <n.icon size={17} />
              <span className="flex-1 text-left">{n.label}</span>
              {!!n.badge && (
                <span className={cx('grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[10px] font-bold', on ? 'bg-[#21180B] text-gold' : 'bg-gold text-[#21180B]')}>{n.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3 pt-8">
        <div className="relative" ref={whoRef}>
          {who && (
            <div className="absolute bottom-full left-0 right-0 mb-2 animate-in overflow-hidden rounded-2xl border border-white/10 bg-[#222228] p-1.5 shadow-2xl">
              <p className="px-2.5 pb-1 pt-1.5 text-[10px] font-medium uppercase tracking-wider text-white/40">Switch person</p>
              {DEMO_LOGINS.map(({ userId }) => {
                const u = userById(userId)!;
                return (
                  <button
                    key={userId}
                    onClick={() => {
                      login(userId);
                      setWho(false);
                    }}
                    className={cx('flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] hover:bg-white/5', u.id === user.id && 'bg-white/5')}
                  >
                    <Face name={u.name} color={u.color} size={26} />
                    <span className="min-w-0 flex-1 truncate">{u.name}</span>
                    <span className="text-[10px] text-white/40">{ROLE_LABEL[u.role]}</span>
                  </button>
                );
              })}
              <div className="my-1 h-px bg-white/10" />
              <button onClick={reset} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] text-white/70 hover:bg-white/5">
                <RotateCcw size={15} /> Reset the demo
              </button>
              <button onClick={() => login(null)} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] text-white/70 hover:bg-white/5">
                <LogOut size={15} /> Sign out
              </button>
            </div>
          )}
          <button
            onClick={() => setWho((w) => !w)}
            className="flex w-full items-center gap-3 rounded-2xl border border-white/10 px-3 py-2.5 text-left transition hover:border-white/25"
            aria-label="Switch person"
            aria-expanded={who}
          >
            <span className="relative">
              <Face name={user.name} color={user.color} size={36} />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-side bg-[#4CAF50]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold">{firstName(user.name)}</span>
              <span className="block text-[11px] text-white/50">{ROLE_LABEL[user.role]}</span>
            </span>
            <ChevronsUpDown size={15} className="text-white/50" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white/5 p-1" role="radiogroup" aria-label="Colour theme">
          {(
            [
              ['light', 'Light', Sun],
              ['dark', 'Dark', Moon],
            ] as const
          ).map(([k, label, Icon]) => (
            <button
              key={k}
              role="radio"
              aria-checked={theme === k}
              onClick={() => setTheme(k)}
              className={cx('flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs transition', theme === k ? 'bg-gold font-semibold text-[#21180B]' : 'text-white/60 hover:text-white')}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-side lg:flex lg:h-screen lg:gap-3 lg:p-3">
      {/* sidebar: fixed drawer on small screens */}
      <aside className={cx('fixed inset-y-0 left-0 z-40 w-64 bg-side transition-transform lg:static lg:w-60 lg:shrink-0 lg:translate-x-0', open ? 'translate-x-0' : '-translate-x-full')}>{sidebar}</aside>
      {open && <button className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu" />}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col overflow-hidden bg-paper lg:min-h-0 lg:flex-row lg:rounded-[28px]">
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-card px-4 py-3 lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg p-1.5" aria-label="Open menu">
            <Menu size={21} />
          </button>
          <span className="flex items-center gap-2 font-bold">
            <Mark size={24} /> OneThread
          </span>
          <Face name={user.name} color={user.color} size={30} />
        </div>
        <main ref={mainRef} className="min-w-0 flex-1 bg-card px-5 py-7 sm:px-8 lg:overflow-y-auto lg:py-8">
          <div key={page} className="mx-auto max-w-4xl animate-in">
            {children}
          </div>
        </main>
        {aside && <aside className="shrink-0 border-t border-line bg-cream px-5 py-8 lg:w-[330px] lg:overflow-y-auto lg:border-t-0">{aside}</aside>}
      </div>
    </div>
  );
}
