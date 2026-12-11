import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  HandHeart,
  Home,
  Info,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Map,
  Menu,
  MessageSquareHeart,
  Play,
  RotateCcw,
  ShieldAlert,
  Users,
  X,
  AlertTriangle,
  type LucideIcon,
} from 'lucide-react';
import { useStore, type Screen } from '../store/AppStore';
import { DEMO_LOGINS, ROLE_DEPARTMENT, ROLE_LABEL, userById } from '../data/users';
import { Wordmark } from './Brand';
import { startDemo } from './DemoGuide';
import { Avatar, Button, Modal } from './ui';
import { cx } from '../lib/utils';

interface NavItem {
  id: Screen;
  label: string;
  icon: LucideIcon;
  badge?: number;
  match?: Screen[];
}

function useNav(): NavItem[] {
  const s = useStore();
  const role = s.user?.role;
  if (role === 'student') {
    return [
      { id: 'student-home', label: 'Home', icon: Home },
      { id: 'student-request', label: 'Request support', icon: HandHeart },
      { id: 'student-journey', label: 'My support journey', icon: Map },
      { id: 'student-team', label: 'My support team', icon: Users },
      { id: 'student-feedback', label: 'Feedback', icon: MessageSquareHeart },
    ];
  }
  if (role === 'coordinator') {
    const newCount = s.cases.filter((c) => c.status === 'New').length;
    return [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'cases', label: 'Case management', icon: ClipboardList, badge: newCount || undefined, match: ['case'] },
      { id: 'departments', label: 'Department coordination', icon: Building2 },
      { id: 'followups', label: 'Follow-up & accountability', icon: CalendarClock },
      { id: 'insights', label: 'Institutional insights', icon: BarChart3 },
      { id: 'safeguarding', label: 'Priority & safeguarding', icon: ShieldAlert },
    ];
  }
  const dept = role ? ROLE_DEPARTMENT[role] : undefined;
  const open = s.cases.flatMap((c) => (c.planReady && c.status !== 'Closed' ? c.actions : [])).filter((a) => a.department === dept && a.status !== 'Completed').length;
  return [
    { id: 'dept-tasks', label: 'My assigned actions', icon: ListChecks, badge: open || undefined },
    { id: 'safeguarding', label: 'Escalation guide', icon: ShieldAlert },
  ];
}

export function Layout({ children }: { children: ReactNode }) {
  const s = useStore();
  const nav = useNav();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const u = s.user!;

  useEffect(() => setMobileOpen(false), [s.screen]);

  const Sidebar = (
    <aside className="flex h-full w-[260px] flex-col bg-navy text-white">
      <div className="px-5 pb-4 pt-5">
        <Wordmark light />
      </div>
      <div className="mx-4 mb-3 rounded-xl bg-white/[.06] p-3">
        <div className="flex items-center gap-2.5">
          <Avatar userId={u.id} size={34} />
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{u.name}</div>
            <div className="truncate text-[11px] text-white/55">{u.title}</div>
          </div>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
        <div className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[.14em] text-white/35">{u.role === 'student' ? 'Student portal' : 'Staff portal'}</div>
        {nav.map((n) => {
          const active = s.screen === n.id || n.match?.includes(s.screen);
          return (
            <button
              key={n.id}
              onClick={() => s.navigate(n.id)}
              className={cx(
                'group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-medium transition',
                active ? 'bg-white/[.12] text-white' : 'text-white/65 hover:bg-white/[.06] hover:text-white',
              )}
            >
              <n.icon size={17} className={active ? 'text-accent' : 'text-white/50 group-hover:text-white/80'} />
              <span className="flex-1">{n.label}</span>
              {n.badge !== undefined && <span className="rounded-full bg-accent px-1.5 text-[11px] font-bold text-navy">{n.badge}</span>}
            </button>
          );
        })}
      </nav>
      <div className="space-y-1 border-t border-white/10 p-3">
        <button onClick={() => setConfirmReset(true)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] text-white/60 hover:bg-white/[.06] hover:text-white">
          <RotateCcw size={16} /> Reset demo data
        </button>
        <button onClick={s.logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] text-white/60 hover:bg-white/[.06] hover:text-white">
          <LogOut size={16} /> Back to role selection
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-canvas">
      {/* desktop sidebar */}
      <div className="fixed inset-y-0 left-0 z-30 hidden lg:block">{Sidebar}</div>
      {/* mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 animate-fadeUp">{Sidebar}</div>
          <button className="absolute left-[270px] top-4 rounded-full bg-white p-2 text-navy" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>
      )}

      <div className="lg:pl-[260px]">
        <Topbar onMenu={() => setMobileOpen(true)} onReset={() => setConfirmReset(true)} />
        <main key={s.screen + (s.caseId ?? '')} className="mx-auto max-w-[1400px] animate-fadeUp px-4 pb-28 pt-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset the demo?"
        subtitle="Restores Rahul's case and all sample cases to their original state."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
            <Button
              icon={RotateCcw}
              onClick={() => {
                s.resetDemo();
                setConfirmReset(false);
              }}
            >
              Reset demo
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">Any requests, actions, follow-ups or feedback created during this session will be removed. You'll stay signed in as {u.name}.</p>
      </Modal>
    </div>
  );
}

function Topbar({ onMenu, onReset }: { onMenu: () => void; onReset: () => void }) {
  const s = useStore();
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button className="rounded-lg p-2 text-navy hover:bg-slate-100 lg:hidden" onClick={onMenu} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <div className="hidden items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200 sm:flex">
          <Info size={13} /> Prototype · fictional sample data
        </div>
        <div className="flex-1" />
        <button onClick={onReset} className="hidden h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-navy md:flex" title="Reset demo">
          <RotateCcw size={15} /> Reset
        </button>
        <RoleSwitcher />
        <Button variant="accent" size="sm" className="h-9 px-3.5" icon={Play} onClick={() => startDemo(s)}>
          <span className="hidden sm:inline">START LIVE DEMO</span>
          <span className="sm:hidden">Demo</span>
        </Button>
      </div>
    </header>
  );
}

export function RoleSwitcher({ dark }: { dark?: boolean }) {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const u = s.user;
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={cx(
          'flex h-9 items-center gap-2 rounded-xl border pl-1.5 pr-2.5 text-sm font-medium transition',
          dark ? 'border-white/15 bg-white/10 text-white hover:bg-white/15' : 'border-slate-200 bg-white text-navy hover:border-slate-300',
        )}
      >
        {u ? <Avatar userId={u.id} size={26} /> : <Users size={16} />}
        <span className="hidden max-w-[140px] truncate md:inline">{u ? ROLE_LABEL[u.role] : 'Switch role'}</span>
        <ChevronDown size={15} className="opacity-60" />
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-50 w-72 animate-pop rounded-2xl border border-slate-200 bg-white p-2 shadow-lift">
          <div className="px-2.5 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Demo role switcher</div>
          {DEMO_LOGINS.map(({ userId }) => {
            const du = userById(userId)!;
            const active = u?.id === userId;
            return (
              <button
                key={userId}
                onClick={() => {
                  s.login(userId);
                  setOpen(false);
                  s.toast(`Now viewing as ${du.name} (${ROLE_LABEL[du.role]})`, 'info');
                }}
                className={cx('flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-slate-50', active && 'bg-forest-soft/60')}
              >
                <Avatar userId={userId} size={30} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-navy">{du.name}</div>
                  <div className="truncate text-xs text-slate-500">{ROLE_LABEL[du.role]}</div>
                </div>
                {active && <CheckCircle2 size={16} className="text-forest" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Toaster() {
  const { toasts } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-[80] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2">
      {toasts.slice(-3).map((t) => (
        <div
          key={t.id}
          className={cx(
            'pointer-events-auto flex animate-fadeUp items-start gap-2.5 rounded-xl px-4 py-3 text-sm font-medium shadow-lift',
            t.tone === 'success' && 'bg-navy text-white',
            t.tone === 'info' && 'bg-white text-navy ring-1 ring-slate-200',
            t.tone === 'warn' && 'bg-red-600 text-white',
          )}
        >
          {t.tone === 'success' ? <CheckCircle2 size={17} className="mt-px shrink-0 text-accent" /> : t.tone === 'warn' ? <AlertTriangle size={17} className="mt-px shrink-0" /> : <Activity size={17} className="mt-px shrink-0 text-forest" />}
          {t.text}
        </div>
      ))}
    </div>
  );
}
