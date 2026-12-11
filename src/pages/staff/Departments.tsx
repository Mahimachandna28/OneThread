import { useState } from 'react';
import { Building2, EyeOff, Eye, Network } from 'lucide-react';
import { useStore } from '../../store/AppStore';
import { DEPARTMENTS, DEPT_DEFAULT_OWNER, DEPT_META, userById } from '../../data/users';
import { Avatar, Card, CardHeader, EmptyState, PageHeader, PriorityBadge, Progress, StatusBadge, Tabs, Button } from '../../components/ui';
import { ActionRow } from '../../components/case/ActionRow';
import { liveActions } from '../../lib/metrics';
import { cx, daysFromToday } from '../../lib/utils';
import type { Department } from '../../types';
import { RAHUL_CASE_ID } from '../../data/seed';

export function Departments() {
  const s = useStore();
  const [dept, setDept] = useState<Department>('Faculty');
  const live = s.cases.filter((c) => c.status !== 'Closed' && c.actions.some((a) => a.department !== 'Coordinator'));
  const [caseId, setCaseId] = useState(live.find((c) => c.id === RAHUL_CASE_ID)?.id ?? live[0]?.id ?? '');
  const unified = s.cases.find((c) => c.id === caseId);
  const acts = liveActions(s.cases).filter((x) => x.a.department === dept);
  const byCase = Array.from(new Set(acts.map((x) => x.caseId))).map((id) => ({ c: s.cases.find((c) => c.id === id)!, items: acts.filter((x) => x.caseId === id) }));
  const lead = userById(DEPT_DEFAULT_OWNER[dept])!;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Department coordination" title="Every department, one unified case" subtitle="Departments contribute their part to one shared plan. The coordinator sees the whole picture, and each department sees only what it needs." />

      {/* unified case */}
      <Card>
        <CardHeader
          icon={Network}
          title="One case, many contributors"
          subtitle="How each department's work adds up for a single student"
          action={
            <select value={caseId} onChange={(e) => setCaseId(e.target.value)} className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-sm">
              {live.map((c) => <option key={c.id} value={c.id}>{c.id} · {c.studentName}</option>)}
            </select>
          }
        />
        {unified ? (
          <div className="p-5">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <span className="font-display text-lg font-bold text-navy">{unified.studentName}</span>
              <PriorityBadge p={unified.priority} />
              <StatusBadge s={unified.status} />
              <Button size="sm" variant="ghost" onClick={() => s.navigate('case', unified.id, 'plan')}>Open shared plan →</Button>
            </div>
            <div className="relative grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {DEPARTMENTS.map((d) => {
                const a = unified.actions.filter((x) => x.department === d);
                const done = a.filter((x) => x.status === 'Completed').length;
                const involved = a.length > 0;
                return (
                  <div key={d} className={cx('rounded-2xl border p-4 transition', involved ? 'border-transparent' : 'border-dashed border-slate-200 opacity-60')} style={involved ? { background: DEPT_META[d].bg } : undefined}>
                    <div className="flex items-center gap-2">
                      <Avatar userId={DEPT_DEFAULT_OWNER[d]} size={28} />
                      <div>
                        <div className="text-sm font-semibold" style={{ color: DEPT_META[d].color }}>{d}</div>
                        <div className="text-[11px] text-slate-500">{involved ? `${done}/${a.length} actions done` : 'Not involved'}</div>
                      </div>
                    </div>
                    {involved && (
                      <>
                        <Progress value={(done / a.length) * 100} className="mt-3 h-1.5 bg-white" color={DEPT_META[d].color} />
                        <ul className="mt-3 space-y-1">
                          {a.map((x) => (
                            <li key={x.id} className="flex items-start gap-1.5 text-[12.5px] text-slate-700">
                              <span className={x.status === 'Completed' ? 'text-forest' : x.status === 'Blocked' ? 'text-red-600' : 'text-slate-400'}>{x.status === 'Completed' ? '✓' : x.status === 'Blocked' ? '!' : '○'}</span>
                              {x.description}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-navy p-3 text-sm text-white">
              <Avatar userId={unified.coordinator} size={28} />
              <span><b>{userById(unified.coordinator)?.name}</b> coordinates all of these as the student's single point of contact.</span>
            </div>
          </div>
        ) : (
          <EmptyState icon={Network} title="No active plans" />
        )}
      </Card>

      <Tabs tabs={DEPARTMENTS.map((d) => ({ id: d, label: d, count: liveActions(s.cases).filter((x) => x.a.department === d && x.a.status !== 'Completed').length }))} value={dept} onChange={setDept} />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <Avatar userId={lead.id} size={48} />
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: DEPT_META[dept].color }}>{dept}</div>
                <div className="font-display text-lg font-bold text-navy">{lead.name}</div>
                <div className="text-xs text-slate-500">{lead.title}</div>
              </div>
            </div>
            <div className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Services</div>
            <ul className="mt-2 space-y-1.5">
              {DEPT_META[dept].services.map((x) => (
                <li key={x} className="flex items-center gap-2 text-sm text-navy"><span className="h-1.5 w-1.5 rounded-full" style={{ background: DEPT_META[dept].color }} />{x}</li>
              ))}
            </ul>
            <div className="mt-4 rounded-xl bg-slate-50 p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-navy"><Eye size={13} /> What {dept} can see</div>
              <p className="mt-1 text-[12.5px] text-slate-600">{DEPT_META[dept].scope}</p>
              <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-navy"><EyeOff size={13} /> Never shared with {dept}</div>
              <p className="mt-1 text-[12.5px] text-slate-600">Internal coordinator notes{dept !== 'Counselling' ? ', counselling session content' : ''}{dept !== 'Finance' ? ', financial details' : ''} and other departments' working notes.</p>
            </div>
            <Button className="mt-4 w-full" variant="secondary" onClick={() => s.login(lead.id)}>View as {lead.name.split(' ').slice(-2).join(' ')}</Button>
          </Card>
          <Card className="p-5">
            <div className="text-sm font-semibold text-navy">Department summary</div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-2"><div className="font-display text-xl font-bold text-navy">{acts.filter((x) => x.a.status !== 'Completed').length}</div><div className="text-[11px] text-slate-500">Open</div></div>
              <div className="rounded-xl bg-red-50 p-2"><div className="font-display text-xl font-bold text-red-600">{acts.filter((x) => x.a.status !== 'Completed' && daysFromToday(x.a.dueDate) < 0).length}</div><div className="text-[11px] text-slate-500">Overdue</div></div>
              <div className="rounded-xl bg-forest-soft p-2"><div className="font-display text-xl font-bold text-forest">{acts.filter((x) => x.a.status === 'Completed').length}</div><div className="text-[11px] text-slate-500">Done</div></div>
            </div>
          </Card>
        </div>
        <div className="space-y-4 xl:col-span-2">
          {byCase.length === 0 && <Card><EmptyState icon={Building2} title={`No live actions for ${dept}`} /></Card>}
          {byCase.map(({ c, items }) => (
            <Card key={c.id}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
                <button onClick={() => s.navigate('case', c.id, 'plan')} className="flex items-center gap-2 text-left">
                  <span className="font-semibold text-navy hover:underline">{c.studentName}</span>
                  <span className="font-mono text-xs text-slate-500">{c.id}</span>
                </button>
                <div className="flex gap-2"><PriorityBadge p={c.priority} /><StatusBadge s={c.status} /></div>
              </div>
              <div className="space-y-2 p-4">
                {items.map(({ a }) => <ActionRow key={a.id} caseId={c.id} a={a} showDept={false} canEscalate />)}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
