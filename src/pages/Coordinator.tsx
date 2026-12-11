import { useMemo, useRef, useState } from 'react';
import { AlertTriangle, BellRing, FolderOpen, Inbox, Plus, Search, Siren } from 'lucide-react';
import { closureChecks, columnOf, tasksOf, useStore, type Column } from '../store/AppStore';
import { DEPT_META } from '../data/users';
import { Avatar } from '../components/ui';
import { Counter } from '../components/Fx';
import { CaseDrawer } from './CaseDrawer';
import { cx, daysFromToday, nextFollowUp, relDay } from '../lib/utils';
import { SHORT } from './short';
import type { SupportCase } from '../types';

const COLUMNS: { id: Column; label: string; dot: string }[] = [
  { id: 'new', label: 'New', dot: '#3B82F6' },
  { id: 'planning', label: 'Planning', dot: '#8B5CF6' },
  { id: 'active', label: 'In progress', dot: '#246443' },
  { id: 'followup', label: 'Check-in & review', dot: '#D97706' },
  { id: 'closed', label: 'Closed', dot: '#94A3B8' },
];

const PRIO_DOT = { Critical: '#DC2626', High: '#F59E0B', Standard: '#CBD5E1' };

export function Coordinator() {
  const s = useStore();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [over, setOver] = useState<Column | null>(null);
  const [shake, setShake] = useState<string | null>(null);
  const dragging = useRef<string | null>(null);

  const cases = useMemo(() => {
    const qq = q.trim().toLowerCase();
    const rank = { Critical: 0, High: 1, Standard: 2 };
    return s.cases
      .filter((c) => !qq || c.studentName.toLowerCase().includes(qq) || c.id.toLowerCase().includes(qq))
      .sort((a, b) => rank[a.priority] - rank[b.priority] || b.updatedAt.localeCompare(a.updatedAt));
  }, [s.cases, q]);

  const live = s.cases.filter((c) => c.status !== 'Closed');
  const due = live.filter((c) => c.followUps.some((f) => f.status === 'Scheduled' && daysFromToday(f.date) <= 0)).length;
  const overdue = live.filter((c) => c.planReady).flatMap(tasksOf).filter((a) => a.status !== 'Completed' && daysFromToday(a.dueDate) < 0).length;
  const critical = live.find((c) => c.priority === 'Critical');

  const refuse = (c: SupportCase, msg: string) => {
    s.toast(msg, 'warn');
    setShake(c.id);
    setTimeout(() => setShake(null), 800);
    setOpen(c.id);
  };

  const drop = (to: Column, id: string) => {
    setOver(null);
    const c = s.cases.find((x) => x.id === id);
    if (!c || columnOf(c) === to) return;
    if (to === 'new') return refuse(c, 'A case can’t go back to New');
    if (to === 'planning') {
      if (!c.assessed) s.review(c.id);
      else s.setStatus(c.id, 'Under Assessment');
      return;
    }
    if (to === 'active') {
      if (!tasksOf(c).length) return refuse(c, 'Add a department first');
      if (!c.planReady) s.sharePlan(c.id);
      else s.setStatus(c.id, 'In Progress');
      return;
    }
    if (to === 'followup') {
      if (!c.planReady) return refuse(c, 'Share the plan first');
      if (!c.followUps.length) return refuse(c, 'Book a check-in first');
      return s.setStatus(c.id, c.feedback ? 'Awaiting Review' : 'Awaiting Follow-up');
    }
    if (to === 'closed') {
      const missing = closureChecks(c).filter((k) => !k.ok);
      if (missing.length) return refuse(c, `Not ready to close: ${missing[0].label.toLowerCase()} is missing`);
      s.closeCase(c.id);
    }
  };

  const stats = [
    { label: 'Open cases', value: live.length, icon: FolderOpen, tone: 'bg-navy/5 text-navy' },
    { label: 'New requests', value: live.filter((c) => c.status === 'New').length, icon: Inbox, tone: 'bg-blue-50 text-blue-600' },
    { label: 'Check-ins due', value: due, icon: BellRing, tone: 'bg-amber-50 text-amber-600' },
    { label: 'Overdue tasks', value: overdue, icon: AlertTriangle, tone: 'bg-red-50 text-red-600' },
  ];

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-navy">Good to see you, {s.user!.name.split(' ')[0]}</h1>
          <p className="mt-1 text-slate-500">Drag a case to move it along. Click it to open.</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search students" className="h-11 w-56 rounded-full border border-slate-200 bg-white pl-10 pr-4 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-accent/40" />
          </div>
          <button onClick={s.simulateRequest} className="flex h-11 items-center gap-2 rounded-full border border-dashed border-slate-300 bg-white px-4 text-sm font-medium text-slate-600 hover:border-forest hover:text-forest" title="Add a sample incoming request">
            <Plus size={16} /> Simulate request
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((k) => (
          <div key={k.label} className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-card">
            <div className={cx('grid h-11 w-11 place-items-center rounded-2xl', k.tone)}><k.icon size={20} /></div>
            <div>
              <div className="font-display text-3xl font-bold leading-none text-navy"><Counter value={k.value} /></div>
              <div className="mt-1 text-sm text-slate-500">{k.label}</div>
            </div>
          </div>
        ))}
      </div>

      {critical && (
        <button onClick={() => setOpen(critical.id)} className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-red-600 px-5 py-3 text-left text-sm text-white shadow-lift hover:bg-red-700">
          <Siren size={18} className="shrink-0" />
          <span className="flex-1"><b>{critical.studentName}</b> is a critical case. Escalate today, don’t wait for the weekly meeting.</span>
          <span className="font-semibold">Open →</span>
        </button>
      )}

      <div className="no-scrollbar -mx-4 mt-6 flex gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
        {COLUMNS.map((col) => {
          const list = cases.filter((c) => columnOf(c) === col.id);
          return (
            <section
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(col.id);
              }}
              onDragLeave={() => setOver((o) => (o === col.id ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                const id = dragging.current || e.dataTransfer.getData('text/plain');
                dragging.current = null;
                drop(col.id, id);
              }}
              className={cx('flex w-[272px] shrink-0 flex-col rounded-3xl p-2.5 transition-colors xl:w-auto xl:min-w-0 xl:flex-1', over === col.id ? 'bg-accent/20 ring-2 ring-accent' : 'bg-slate-200/50')}
            >
              <div className="flex items-center gap-2 px-2 pb-3 pt-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: col.dot }} />
                <span className="text-sm font-semibold text-navy">{col.label}</span>
                <span className="ml-auto rounded-full bg-white px-2 text-xs font-semibold text-slate-500">{list.length}</span>
              </div>
              <div className="flex min-h-[120px] flex-col gap-2.5">
                {list.map((c) => <CaseCard key={c.id} c={c} onOpen={() => setOpen(c.id)} shake={shake === c.id} onDrag={(on) => (dragging.current = on ? c.id : null)} />)}
                {list.length === 0 && <div className="grid flex-1 place-items-center rounded-2xl border-2 border-dashed border-slate-300/70 py-8 text-xs text-slate-400">Drop here</div>}
              </div>
            </section>
          );
        })}
      </div>

      <CaseDrawer id={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function CaseCard({ c, onOpen, shake, onDrag }: { c: SupportCase; onOpen: () => void; shake: boolean; onDrag: (on: boolean) => void }) {
  const s = useStore();
  const t = tasksOf(c);
  const done = t.filter((a) => a.status === 'Completed').length;
  const fu = nextFollowUp(c);
  const fuDue = fu && daysFromToday(fu.date) <= 0;
  const depts = c.team.filter((d) => d !== 'Coordinator');
  return (
    <button
      draggable
      data-id={c.id}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', c.id);
        onDrag(true);
      }}
      onDragEnd={() => setTimeout(() => onDrag(false), 0)}
      onClick={onOpen}
      className={cx(
        'group w-full cursor-grab rounded-2xl bg-white p-3.5 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-lift active:cursor-grabbing',
        s.flash === c.id && 'ring-2 ring-accent',
        shake && 'animate-shake ring-2 ring-red-400',
        c.status === 'Closed' && 'opacity-70',
      )}
    >
      <div className="flex items-start gap-2">
        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: PRIO_DOT[c.priority] }} title={c.priority} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold text-navy">{c.studentName}</div>
          <div className="truncate text-xs text-slate-500">{c.categories.map((x) => SHORT[x]).join(' · ')}</div>
        </div>
        {c.priority !== 'Standard' && <span className={cx('rounded-full px-2 py-0.5 text-[10px] font-semibold', c.priority === 'Critical' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700')}>{c.priority}</span>}
      </div>
      {t.length > 0 && (
        <div className="mt-3 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${(done / t.length) * 100}%` }} />
          </div>
          <span className="text-[11px] text-slate-400">{done}/{t.length}</span>
        </div>
      )}
      <div className="mt-3 flex items-center justify-between">
        <div className="flex -space-x-2">
          {depts.slice(0, 4).map((d) => (
            <span key={d} className="h-6 w-6 rounded-full ring-2 ring-white" style={{ background: DEPT_META[d].color }} title={d} />
          ))}
          {depts.length === 0 && <Avatar userId={c.coordinator} size={24} />}
        </div>
        {fu && c.status !== 'Closed' && <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-medium', fuDue ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500')}>{relDay(fu.date)}</span>}
        {c.feedback && c.status !== 'Closed' && <span className="rounded-full bg-forest-soft px-2 py-0.5 text-[11px] font-medium text-forest">Feedback in</span>}
      </div>
    </button>
  );
}
