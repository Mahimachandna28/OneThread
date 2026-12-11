import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, EyeOff, ListChecks, Lock, MessageSquarePlus, PlayCircle, ShieldCheck } from 'lucide-react';
import { useStore } from '../../store/AppStore';
import { DEPT_META, ROLE_DEPARTMENT, userName } from '../../data/users';
import { Avatar, Badge, Button, Card, EmptyState, PageHeader, PriorityBadge, StatCard, inputCls, ACTION_STYLE } from '../../components/ui';
import { liveActions } from '../../lib/metrics';
import { cx, daysFromToday, fmtShort, relDay, timeAgo, fmtDate } from '../../lib/utils';
import type { ActionStatus, Department, SupportAction, SupportCase } from '../../types';
import { CATEGORY_TO_DEPT } from '../../data/users';

export function DeptTasks() {
  const s = useStore();
  const u = s.user!;
  const dept = ROLE_DEPARTMENT[u.role] as Department;
  const [show, setShow] = useState<'open' | 'done'>('open');
  const all = liveActions(s.cases).filter((x) => x.a.department === dept);
  const open = all.filter((x) => x.a.status !== 'Completed');
  const overdue = open.filter((x) => daysFromToday(x.a.dueDate) < 0);
  const week = open.filter((x) => daysFromToday(x.a.dueDate) >= 0 && daysFromToday(x.a.dueDate) <= 7);
  const list = (show === 'open' ? open : all.filter((x) => x.a.status === 'Completed')).sort((a, b) => a.a.dueDate.localeCompare(b.a.dueDate));
  const caseIds = Array.from(new Set(list.map((x) => x.caseId)));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${dept} · ${u.name}`}
        title="My assigned actions"
        subtitle="Actions the OneThread coordinator has assigned to you. Update them here and the coordinator's shared case view updates instantly."
      />
      <div className="flex items-start gap-3 rounded-2xl border p-4" style={{ background: DEPT_META[dept].bg, borderColor: `${DEPT_META[dept].color}55` }}>
        <ShieldCheck size={20} style={{ color: DEPT_META[dept].color }} className="mt-0.5 shrink-0" />
        <div className="text-sm text-navy">
          <b>Need-to-know view.</b> {DEPT_META[dept].scope}
          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-600"><EyeOff size={13} /> Hidden from you: coordinator-only notes{dept !== 'Counselling' && ', counselling session content'}{dept !== 'Finance' && ', financial details'}, other departments' working notes.</div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Open actions" value={open.length} icon={ListChecks} />
        <StatCard label="Due within 7 days" value={week.length} icon={Clock} tone="amber" />
        <StatCard label="Overdue" value={overdue.length} icon={AlertTriangle} tone="red" />
        <StatCard label="Completed" value={all.length - open.length} icon={CheckCircle2} tone="green" />
      </div>

      <div className="flex gap-1">
        {(['open', 'done'] as const).map((t) => (
          <button key={t} onClick={() => setShow(t)} className={cx('rounded-xl px-4 py-2 text-sm font-medium', show === t ? 'bg-navy text-white' : 'text-slate-600 hover:bg-white')}>
            {t === 'open' ? `Open (${open.length})` : `Completed (${all.length - open.length})`}
          </button>
        ))}
      </div>

      {caseIds.length === 0 && (
        <Card><EmptyState icon={CheckCircle2} title={show === 'open' ? 'Nothing open, well done' : 'No completed actions yet'} text="New assignments from the coordinator will appear here." /></Card>
      )}
      <div className="space-y-5">
        {caseIds.map((id) => {
          const c = s.cases.find((x) => x.id === id)!;
          return <DeptCaseCard key={id} c={c} dept={dept} actions={list.filter((x) => x.caseId === id).map((x) => x.a)} />;
        })}
      </div>
    </div>
  );
}

function DeptCaseCard({ c, dept, actions }: { c: SupportCase; dept: Department; actions: SupportAction[] }) {
  const relevant = c.categories.filter((cat) => CATEGORY_TO_DEPT[cat] === dept);
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4 md:flex-row md:items-center">
        <div className="flex flex-1 items-center gap-3">
          <Avatar name={c.studentName} size={40} color="#24506F" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-navy">{c.studentName}</span>
              <span className="font-mono text-xs text-slate-500">{c.id}</span>
              <PriorityBadge p={c.priority} />
            </div>
            <div className="text-xs text-slate-500">{c.course} · {c.year} · Coordinator: {userName(c.coordinator)}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(relevant.length ? relevant : ['Referred by coordinator']).map((r) => <Badge key={r} className="bg-white text-slate-600 ring-1 ring-slate-200">{r}</Badge>)}
          {c.consent.given && <Badge className="bg-forest-soft text-forest"><Lock size={10} /> Consent on file {fmtDate(c.consent.date)}</Badge>}
        </div>
      </div>
      <div className="divide-y divide-slate-100">
        {actions.map((a) => <DeptAction key={a.id} caseId={c.id} a={a} />)}
      </div>
    </Card>
  );
}

function DeptAction({ caseId, a }: { caseId: string; a: SupportAction }) {
  const s = useStore();
  const [note, setNote] = useState('');
  const [adding, setAdding] = useState(false);
  const overdue = a.status !== 'Completed' && daysFromToday(a.dueDate) < 0;
  const set = (st: ActionStatus) => s.updateAction(caseId, a.id, { status: st });
  return (
    <div className={cx('p-5 transition', s.flash === a.id && 'bg-accent/10')}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-navy">{a.description}</span>
            <Badge className={ACTION_STYLE[a.status].cls} dot={ACTION_STYLE[a.status].dot}>{a.status}</Badge>
            {a.escalated && <Badge className="bg-red-50 text-red-700 ring-1 ring-red-200">Escalated by coordinator</Badge>}
          </div>
          <div className={cx('mt-1 text-xs', overdue ? 'font-semibold text-red-600' : 'text-slate-500')}>
            Due {fmtShort(a.dueDate)} ({relDay(a.dueDate)}) · Updated {timeAgo(a.updatedAt)} · Priority {a.priority}
          </div>
          {a.notes && (
            <div className="mt-3 whitespace-pre-line rounded-xl bg-slate-50 p-3 text-[13px] text-slate-700">
              <div className="mb-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Coordinator brief & updates</div>
              {a.notes}
            </div>
          )}
          {adding && (
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input autoFocus className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Update for the coordinator (staff-only)" />
              <Button
                disabled={!note.trim()}
                onClick={() => {
                  const stamp = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
                  s.updateAction(caseId, a.id, { notes: `${a.notes ? a.notes + '\n' : ''}[${stamp}, ${s.user!.name}] ${note.trim()}` });
                  setNote('');
                  setAdding(false);
                }}
              >
                Save
              </Button>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {a.status === 'Not Started' && <Button size="sm" variant="secondary" icon={PlayCircle} onClick={() => set('In Progress')}>Start</Button>}
          {a.status !== 'Completed' && <Button size="sm" icon={CheckCircle2} onClick={() => set('Completed')}>Mark complete</Button>}
          {a.status !== 'Completed' && a.status !== 'Blocked' && <Button size="sm" variant="ghost" onClick={() => set('Blocked')}>Flag blocked</Button>}
          {a.status === 'Completed' && <Button size="sm" variant="secondary" onClick={() => set('In Progress')}>Reopen</Button>}
          <Button size="sm" variant="ghost" icon={MessageSquarePlus} onClick={() => setAdding((v) => !v)}>Add update</Button>
        </div>
      </div>
    </div>
  );
}
