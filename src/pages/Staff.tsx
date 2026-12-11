import { useState } from 'react';
import { CheckCircle2, Circle, Lock, PlayCircle, PartyPopper } from 'lucide-react';
import { tasksOf, useStore } from '../store/AppStore';
import { DEPT_META, ROLE_DEPARTMENT, userName } from '../data/users';
import { Avatar } from '../components/ui';
import { Counter } from '../components/Fx';
import { cx, daysFromToday, relDay } from '../lib/utils';
import type { Department } from '../types';

export function Staff() {
  const s = useStore();
  const u = s.user!;
  const dept = ROLE_DEPARTMENT[u.role] as Department;
  const [tab, setTab] = useState<'open' | 'done'>('open');
  const all = s.cases
    .filter((c) => c.planReady && c.status !== 'Closed')
    .flatMap((c) => tasksOf(c).filter((a) => a.department === dept).map((a) => ({ c, a })))
    .sort((x, y) => x.a.dueDate.localeCompare(y.a.dueDate));
  const open = all.filter((x) => x.a.status !== 'Completed');
  const list = tab === 'open' ? open : all.filter((x) => x.a.status === 'Completed');
  const first = u.name.startsWith('Dr.') ? u.name.split(' ').slice(0, 2).join(' ') : u.name.split(' ')[0];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="flex items-center gap-4">
        <Avatar userId={u.id} size={56} />
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-navy">Hi {first}</h1>
          <p className="text-slate-500">
            <b className="text-navy"><Counter value={open.length} /></b> {open.length === 1 ? 'task needs' : 'tasks need'} you · <span style={{ color: DEPT_META[dept].color }}>{dept}</span>
          </p>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm" style={{ background: DEPT_META[dept].bg }}>
        <Lock size={15} style={{ color: DEPT_META[dept].color }} />
        <span className="text-slate-700">You only see what you need for your tasks. Other teams’ notes stay private.</span>
      </div>

      <div className="mt-6 inline-flex rounded-full bg-white p-1 shadow-card">
        {(['open', 'done'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cx('rounded-full px-5 py-2 text-sm font-medium transition', tab === t ? 'bg-navy text-white' : 'text-slate-500')}>
            {t === 'open' ? `To do (${open.length})` : `Done (${all.length - open.length})`}
          </button>
        ))}
      </div>

      <ul className="mt-4 space-y-3">
        {list.length === 0 && (
          <li className="rounded-3xl bg-white p-10 text-center shadow-card">
            <PartyPopper size={32} className="mx-auto text-forest" />
            <p className="mt-2 font-medium text-navy">{tab === 'open' ? 'All clear. Nice work.' : 'Nothing finished yet'}</p>
            <p className="text-sm text-slate-500">New tasks from the coordinator show up here.</p>
          </li>
        )}
        {list.map(({ c, a }, i) => {
          const late = a.status !== 'Completed' && daysFromToday(a.dueDate) < 0;
          return (
            <li key={a.id} className={cx('flex animate-fadeUp items-center gap-4 rounded-3xl bg-white p-5 shadow-card transition', s.flash === a.id && 'ring-2 ring-accent')} style={{ animationDelay: `${i * 50}ms` }}>
              <button onClick={() => s.toggleTask(c.id, a.id)} aria-label={a.status === 'Completed' ? 'Mark not done' : 'Mark done'} className="shrink-0">
                {a.status === 'Completed' ? <CheckCircle2 size={30} className="animate-pop text-forest" /> : <Circle size={30} className="text-slate-300 transition hover:text-forest" />}
              </button>
              <div className="min-w-0 flex-1">
                <div className={cx('font-medium', a.status === 'Completed' ? 'text-slate-400 line-through' : 'text-navy')}>{a.description}</div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-slate-500">
                  <span>{c.studentName}</span>
                  <span>·</span>
                  <span className={cx(late && 'font-medium text-red-600')}>{a.status === 'Completed' ? 'done' : late ? `overdue (${relDay(a.dueDate).toLowerCase()})` : `due ${relDay(a.dueDate).toLowerCase()}`}</span>
                  {c.priority !== 'Standard' && <span className={cx('rounded-full px-2 text-xs font-semibold', c.priority === 'Critical' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700')}>{c.priority}</span>}
                </div>
                <div className="mt-1 text-xs text-slate-400">From {userName(c.coordinator)}</div>
              </div>
              {a.status === 'Not Started' && (
                <button onClick={() => s.startTask(c.id, a.id)} className="flex shrink-0 items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-2 text-sm font-medium text-navy hover:bg-slate-200">
                  <PlayCircle size={16} /> Start
                </button>
              )}
              {a.status === 'In Progress' && <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600">In progress</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
