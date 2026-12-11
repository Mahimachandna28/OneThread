import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarPlus, Check, CheckCircle2, Circle, Lock, Plus, Send, Siren, Trash2, X } from 'lucide-react';
import { closureChecks, tasksOf, useStore } from '../store/AppStore';
import { DEPARTMENTS, DEPT_DEFAULT_OWNER, DEPT_META, userName } from '../data/users';
import { Avatar, Button } from '../components/ui';
import { cx, dayOffset, daysFromToday, fmtDateTime, fromInputDate, relDay, timeAgo, toInputDate } from '../lib/utils';
import type { Department, FollowUp, Priority } from '../types';

const PRIOS: { p: Priority; on: string }[] = [
  { p: 'Standard', on: 'bg-slate-700 text-white' },
  { p: 'High', on: 'bg-amber-500 text-white' },
  { p: 'Critical', on: 'bg-red-600 text-white' },
];

const Label = ({ children }: { children: React.ReactNode }) => <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-400">{children}</h3>;

export function CaseDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const s = useStore();
  const c = s.cases.find((x) => x.id === id);
  const [task, setTask] = useState('');
  const [taskDept, setTaskDept] = useState<Department>('Faculty');
  const [date, setDate] = useState(toInputDate(dayOffset(3)));
  const [mode, setMode] = useState<FollowUp['mode']>('Phone call');

  useEffect(() => {
    if (!id) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [id, onClose]);

  if (!c) return null;
  const tasks = tasksOf(c);
  const checks = closureChecks(c);
  const ready = checks.every((k) => k.ok);
  const closed = c.status === 'Closed';
  const depts = c.team.filter((d) => d !== 'Coordinator') as Department[];

  const book = () => {
    const d = new Date(fromInputDate(date));
    d.setHours(14, 0, 0, 0);
    s.scheduleCheckIn(c.id, d.toISOString(), mode);
  };

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 animate-fadeUp bg-navy/30 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-[480px] animate-slideIn flex-col bg-canvas shadow-2xl" role="dialog" aria-label={c.studentName}>
        {/* header */}
        <div className="flex items-start gap-3 bg-white px-6 py-5">
          <Avatar name={c.studentName} size={48} color="#24506F" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-xl font-bold text-navy">{c.studentName}</h2>
            <div className="text-sm text-slate-500">{c.course} · {c.year} · <span className="font-mono">{c.id}</span></div>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-navy" aria-label="Close"><X size={20} /></button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          <blockquote className="rounded-2xl bg-white p-4 text-[15px] leading-relaxed text-slate-700 shadow-card">“{c.description}”</blockquote>

          {/* priority */}
          <div>
            <Label>Priority</Label>
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-white p-1 shadow-card">
              {PRIOS.map(({ p, on }) => (
                <button key={p} disabled={closed} onClick={() => c.priority !== p && s.setPriority(c.id, p)} className={cx('rounded-xl py-2 text-sm font-medium transition', c.priority === p ? on : 'text-slate-500 hover:bg-slate-50')}>{p}</button>
              ))}
            </div>
            {c.priority === 'Critical' && (
              <div className="mt-3 flex gap-3 rounded-2xl bg-red-600 p-4 text-sm text-white">
                <Siren size={18} className="shrink-0" />
                <div>Call the on-call counsellor now and tell the safeguarding lead today. If anyone is in danger, call 112.</div>
              </div>
            )}
          </div>

          {/* team */}
          <div>
            <Label>Who’s helping</Label>
            <div className="grid grid-cols-2 gap-2">
              {DEPARTMENTS.map((d) => {
                const on = c.team.includes(d);
                const locked = c.actions.some((a) => a.department === d && a.status !== 'Not Started');
                return (
                  <button
                    key={d}
                    disabled={closed || (on && locked)}
                    onClick={() => s.toggleDept(c.id, d)}
                    className={cx('flex items-center gap-2.5 rounded-2xl border-2 bg-white p-2.5 text-left transition', on ? 'shadow-card' : 'border-transparent opacity-70 hover:opacity-100')}
                    style={on ? { borderColor: DEPT_META[d].color } : undefined}
                    title={on && locked ? 'Work has started, so this team stays on the case' : undefined}
                  >
                    <Avatar userId={DEPT_DEFAULT_OWNER[d]} size={32} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-navy">{d}</div>
                      <div className="truncate text-xs text-slate-500">{userName(DEPT_DEFAULT_OWNER[d]).replace('Dr. ', '')}</div>
                    </div>
                    <span className={cx('grid h-5 w-5 shrink-0 place-items-center rounded-full', on ? 'bg-forest text-white' : 'border-2 border-slate-200')}>{on && <Check size={12} strokeWidth={3} />}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* tasks */}
          <div>
            <Label>Plan</Label>
            <div className="overflow-hidden rounded-2xl bg-white shadow-card">
              {tasks.length === 0 && <p className="px-4 py-5 text-center text-sm text-slate-500">Pick who’s helping above and their tasks appear here.</p>}
              <ul className="divide-y divide-slate-100">
                {tasks.map((a) => {
                  const late = a.status !== 'Completed' && daysFromToday(a.dueDate) < 0;
                  return (
                    <li key={a.id} className={cx('group flex items-center gap-3 px-4 py-3 transition', s.flash === a.id && 'bg-accent/15')}>
                      <button onClick={() => s.toggleTask(c.id, a.id)} disabled={closed} aria-label="Toggle done" className="shrink-0">
                        {a.status === 'Completed' ? <CheckCircle2 size={22} className="animate-pop text-forest" /> : <Circle size={22} className="text-slate-300 hover:text-forest" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className={cx('text-sm', a.status === 'Completed' ? 'text-slate-400 line-through' : 'text-navy')}>{a.description}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ background: DEPT_META[a.department].color }} />
                          {userName(a.owner).replace('Dr. ', '')}
                          <span className={cx(late && 'font-medium text-red-600')}>· {a.status === 'Completed' ? 'done' : `due ${relDay(a.dueDate).toLowerCase()}`}</span>
                          {a.status === 'In Progress' && <span className="text-blue-600">· started</span>}
                        </div>
                      </div>
                      {a.status === 'Not Started' && !closed && (
                        <button onClick={() => s.removeTask(c.id, a.id)} className="rounded-lg p-1.5 text-slate-300 opacity-0 transition hover:bg-slate-100 hover:text-red-500 group-hover:opacity-100" aria-label="Remove task"><Trash2 size={15} /></button>
                      )}
                    </li>
                  );
                })}
              </ul>
              {!closed && depts.length > 0 && (
                <form
                  className="flex gap-2 border-t border-slate-100 p-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (task.trim()) {
                      s.addTask(c.id, depts.includes(taskDept) ? taskDept : depts[0], task.trim());
                      setTask('');
                    }
                  }}
                >
                  <input value={task} onChange={(e) => setTask(e.target.value)} placeholder="Add a task…" className="h-10 min-w-0 flex-1 rounded-xl px-3 text-sm focus:bg-slate-50 focus:outline-none" />
                  <select value={depts.includes(taskDept) ? taskDept : depts[0]} onChange={(e) => setTaskDept(e.target.value as Department)} className="h-10 rounded-xl border border-slate-200 bg-white pl-2 text-xs">
                    {depts.map((d) => <option key={d}>{d}</option>)}
                  </select>
                  <button type="submit" className="grid h-10 w-10 place-items-center rounded-xl bg-navy text-white" aria-label="Add task"><Plus size={16} /></button>
                </form>
              )}
            </div>
            {!c.planReady && tasks.length > 0 && (
              <Button className="mt-3 w-full" size="lg" icon={Send} onClick={() => s.sharePlan(c.id)}>Send plan to the team</Button>
            )}
            {c.planReady && <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><Lock size={12} /> Each team sees only its own tasks.</p>}
          </div>

          {/* check-ins */}
          {c.planReady && (
            <div>
              <Label>Check-ins</Label>
              <div className="space-y-2">
                {c.followUps.map((f) => (
                  <div key={f.id} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-card">
                    {f.status === 'Completed' ? <CheckCircle2 size={20} className="text-forest" /> : <CalendarPlus size={20} className="text-amber-500" />}
                    <div className="flex-1 text-sm">
                      <div className="text-navy">{f.mode}</div>
                      <div className="text-xs text-slate-500">{fmtDateTime(f.date)}</div>
                    </div>
                    {f.status === 'Scheduled' && !closed && <Button size="sm" variant="subtle" onClick={() => s.completeCheckIn(c.id, f.id)}>Mark done</Button>}
                  </div>
                ))}
                {!closed && (
                  <div className="flex flex-wrap gap-2 rounded-2xl bg-white p-2 shadow-card">
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-10 rounded-xl border border-slate-200 px-2 text-sm" />
                    <select value={mode} onChange={(e) => setMode(e.target.value as FollowUp['mode'])} className="h-10 flex-1 rounded-xl border border-slate-200 bg-white pl-2 text-sm">
                      {(['Phone call', 'In person', 'Video call', 'Email check-in'] as const).map((m) => <option key={m}>{m}</option>)}
                    </select>
                    <Button icon={CalendarPlus} onClick={book}>Book</Button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* feedback + close */}
          {c.planReady && (
            <div>
              <Label>Before closing</Label>
              <div className="rounded-2xl bg-white p-4 shadow-card">
                {c.feedback && (
                  <p className="mb-3 rounded-xl bg-forest-soft/60 p-3 text-sm text-navy">
                    Student says: <b>{c.feedback.supportReceived === 'Yes' ? 'it helped' : c.feedback.supportReceived === 'Partly' ? 'somewhat' : 'not really'}</b>
                    {(c.feedback.unresolved || c.feedback.comments) && <span className="text-slate-600">. “{c.feedback.unresolved || c.feedback.comments}”</span>}
                  </p>
                )}
                <ul className="space-y-2">
                  {checks.map((k) => (
                    <li key={k.label} className={cx('flex items-center gap-2.5 text-sm', k.ok ? 'text-navy' : 'text-slate-400')}>
                      {k.ok ? <CheckCircle2 size={18} className="text-forest" /> : <Circle size={18} />} {k.label}
                    </li>
                  ))}
                </ul>
                {closed ? (
                  <Button className="mt-4 w-full" variant="secondary" onClick={() => s.reopen(c.id)}>Reopen case</Button>
                ) : (
                  <Button className="mt-4 w-full" size="lg" variant="accent" disabled={!ready} onClick={() => s.closeCase(c.id)}>
                    {ready ? 'Close case' : 'Close case (finish the steps above)'}
                  </Button>
                )}
                <p className="mt-2 text-center text-xs text-slate-400">Cases never close on their own.</p>
              </div>
            </div>
          )}

          {/* activity */}
          <div>
            <Label>Activity</Label>
            <ol className="space-y-3">
              {[...c.timeline].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6).map((e) => (
                <li key={e.id} className="flex gap-3 text-sm">
                  <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', e.visibility === 'staff' ? 'bg-slate-300' : 'bg-accent')} />
                  <div className="min-w-0">
                    <span className="text-navy">{e.title}</span>
                    {e.visibility === 'staff' && <span className="ml-1.5 text-xs text-slate-400">(staff only)</span>}
                    <div className="text-xs text-slate-400">{e.actor} · {timeAgo(e.date)}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
