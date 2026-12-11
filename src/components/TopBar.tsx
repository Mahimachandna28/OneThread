import { useEffect, useRef, useState } from 'react';
import { Bell, Check, ChevronDown, LogOut, RotateCcw } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { DEMO_LOGINS, ROLE_LABEL, userById } from '../data/users';
import { notesFor } from '../lib/notify';
import { cx, dayOffset, timeAgo } from '../lib/utils';
import { Avatar } from './ui';
import { LogoMark } from './Brand';

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && close();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open, close]);
  return ref;
}

export function TopBar() {
  const s = useStore();
  const u = s.user!;
  const [bell, setBell] = useState(false);
  const [roles, setRoles] = useState(false);
  const bellRef = useOutside(bell, () => setBell(false));
  const roleRef = useOutside(roles, () => setRoles(false));
  const notes = notesFor(u, s.cases);
  const seen = s.seen[u.id] ?? dayOffset(-2);
  const unread = notes.filter((n) => n.date > seen).length;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <button onClick={() => s.login(null)} className="flex items-center gap-2" aria-label="Back to start">
          <LogoMark size={32} />
          <span className="font-display text-lg font-bold tracking-tight text-navy">
            One<span className="text-forest">Thread</span>
          </span>
        </button>
        <span className="ml-2 hidden items-center gap-2 rounded-full bg-forest-soft px-2.5 py-1 text-xs font-medium text-forest sm:flex">
          <span className="h-2 w-2 animate-pulseDot rounded-full bg-accent" /> Live
        </span>
        <div className="flex-1" />

        {/* notifications */}
        <div className="relative" ref={bellRef}>
          <button
            onClick={() => {
              setBell((b) => !b);
              if (!bell) setTimeout(s.markSeen, 1500);
            }}
            className="relative grid h-10 w-10 place-items-center rounded-full text-navy hover:bg-slate-100"
            aria-label={`Notifications, ${unread} unread`}
          >
            <Bell size={19} />
            {unread > 0 && <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 animate-pop place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
          </button>
          {bell && (
            <div className="fixed inset-x-3 top-16 animate-pop sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift">
              <div className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-navy">Notifications</div>
              <ul className="max-h-96 overflow-y-auto">
                {notes.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">You’re all caught up.</li>}
                {notes.map((n) => (
                  <li key={n.id} className={cx('flex gap-3 px-4 py-3', n.date > seen && 'bg-forest-soft/50')}>
                    <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.date > seen ? 'bg-accent' : 'bg-slate-200')} />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-navy">{n.title}</div>
                      <div className="truncate text-xs text-slate-500">{n.detail}</div>
                      <div className="text-[11px] text-slate-400">{timeAgo(n.date)}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* role switcher */}
        <div className="relative" ref={roleRef}>
          <button onClick={() => setRoles((r) => !r)} className="flex h-10 items-center gap-2 rounded-full border border-slate-200 bg-white pl-1 pr-3 text-sm font-medium text-navy hover:border-slate-300">
            <Avatar userId={u.id} size={30} />
            <span className="hidden sm:inline">{u.name.startsWith('Dr.') ? u.name.split(' ').slice(0, 2).join(' ') : u.name.split(' ')[0]}</span>
            <ChevronDown size={15} className="text-slate-400" />
          </button>
          {roles && (
            <div className="absolute right-0 top-12 w-64 animate-pop rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lift">
              <div className="px-3 pb-1 pt-2 text-xs font-medium text-slate-400">Switch view</div>
              {DEMO_LOGINS.map(({ userId }) => {
                const d = userById(userId)!;
                return (
                  <button
                    key={userId}
                    onClick={() => {
                      s.login(userId);
                      setRoles(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-slate-50"
                  >
                    <Avatar userId={userId} size={28} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-navy">{d.name}</div>
                      <div className="text-xs text-slate-500">{ROLE_LABEL[d.role]}</div>
                    </div>
                    {userId === u.id && <Check size={16} className="text-forest" />}
                  </button>
                );
              })}
              <div className="my-1 border-t border-slate-100" />
              <button onClick={() => { s.reset(); setRoles(false); }} className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-sm text-slate-600 hover:bg-slate-50">
                <RotateCcw size={16} /> Reset demo
              </button>
              <button onClick={() => s.login(null)} className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-sm text-slate-600 hover:bg-slate-50">
                <LogOut size={16} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
