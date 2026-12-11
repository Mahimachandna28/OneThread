import { useState } from 'react';
import { AlertTriangle, ArrowRight, BellRing, CalendarClock, ClipboardList, FolderOpen, Hourglass, Inbox, Siren } from 'lucide-react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import { useStore } from '../../store/AppStore';
import { Avatar, Button, Card, CardHeader, DemoDataTag, PageHeader, PriorityBadge, StatCard, PRIORITY_STYLE } from '../../components/ui';
import { computeMetrics, countBy, deptWorkload } from '../../lib/metrics';
import { applyFilter, CaseTable, FilterBar, filterCounts, type CaseFilter } from './CaseTable';
import { cx, fmtDateTime, daysFromToday } from '../../lib/utils';
import { DEPT_META } from '../../data/users';
import type { CaseStatus, Priority } from '../../types';

const STATUS_COLORS: Record<CaseStatus, string> = {
  New: '#3B82F6',
  'Under Assessment': '#8B5CF6',
  'In Progress': '#246443',
  'Awaiting Follow-up': '#0891B2',
  'Awaiting Review': '#D97706',
  Closed: '#94A3B8',
};

export function Overview() {
  const s = useStore();
  const m = computeMetrics(s.cases);
  const [filter, setFilter] = useState<CaseFilter>('all');
  const [q, setQ] = useState('');
  const rows = applyFilter(s.cases, filter, q).slice(0, 8);
  const active = s.cases.filter((c) => c.status !== 'Closed');
  const prio = countBy(active, (c) => c.priority);
  const prioData = (['Critical', 'High', 'Standard'] as Priority[]).map((p) => ({ name: p, value: prio[p] ?? 0 }));
  const st = countBy(s.cases, (c) => c.status);
  const statusData = (Object.keys(STATUS_COLORS) as CaseStatus[]).map((k) => ({ name: k, value: st[k] ?? 0 }));
  const workload = deptWorkload(s.cases);
  const critical = active.filter((c) => c.priority === 'Critical');

  const go = (f: CaseFilter) => {
    setFilter(f);
    document.getElementById('recent-cases')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${s.user!.name.split(' ')[0]}`}
        title="Coordinator overview"
        subtitle="Every student, every department, every pending action in one shared view."
        actions={<><DemoDataTag text="Sample data · updates live" /><Button icon={ClipboardList} onClick={() => s.navigate('cases')}>Open case management</Button></>}
      />

      {critical.length > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl bg-red-600 p-4 text-white shadow-lift sm:flex-row sm:items-center">
          <Siren size={22} className="shrink-0" />
          <div className="flex-1 text-sm">
            <b>{critical.length} critical case{critical.length > 1 ? 's' : ''} on the immediate-escalation pathway.</b> These never wait for the weekly case meeting.
          </div>
          <Button size="sm" variant="secondary" className="border-0 !text-red-700" onClick={() => s.navigate('case', critical[0].id)}>Open {critical[0].id}</Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total active cases" value={m.active} icon={FolderOpen} onClick={() => go('all')} active={filter === 'all'} />
        <StatCard label="New requests" value={m.newRequests} icon={Inbox} tone="blue" onClick={() => go('new')} active={filter === 'new'} hint={m.newRequests ? 'needs triage' : undefined} />
        <StatCard label="High-priority cases" value={m.highPriority} icon={AlertTriangle} tone="amber" onClick={() => go('high')} active={filter === 'high'} hint={m.critical ? `${m.critical} critical` : undefined} />
        <StatCard label="Pending dept. actions" value={m.pendingDept} icon={Hourglass} tone="violet" onClick={() => s.navigate('departments')} hint={m.overdue.length ? `${m.overdue.length} overdue` : undefined} />
        <StatCard label="Follow-ups due" value={m.followUpsDue.length} icon={BellRing} tone="red" onClick={() => s.navigate('followups')} hint="today / overdue" />
        <StatCard label="Awaiting review" value={m.awaitingReview} icon={CalendarClock} tone="green" onClick={() => go('review')} active={filter === 'review'} />
      </div>

      <Card id="recent-cases">
          <CardHeader icon={ClipboardList} title="Recent cases" subtitle="Click any case to open the shared case view" action={<Button size="sm" variant="ghost" onClick={() => s.navigate('cases')}>View all <ArrowRight size={14} /></Button>} />
          <div className="border-b border-slate-100 px-5 py-3">
            <FilterBar filter={filter} setFilter={setFilter} q={q} setQ={setQ} counts={filterCounts(s.cases, q)} />
          </div>
          <CaseTable rows={rows} />
        </Card>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
          <Card>
            <CardHeader icon={CalendarClock} title="Upcoming follow-ups" action={<Button size="sm" variant="ghost" onClick={() => s.navigate('followups')}>All</Button>} />
            <ul className="divide-y divide-slate-100">
              {m.followUpsUpcoming.slice(0, 5).map(({ c, f }) => {
                const d = daysFromToday(f.date);
                return (
                  <li key={f.id}>
                    <button onClick={() => s.navigate('case', c.id, 'followups')} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-slate-50">
                      <div className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-xl text-center leading-none', d < 0 ? 'bg-red-50 text-red-600' : d === 0 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600')}>
                        {d < 0 ? <span className="text-[10px] font-bold uppercase">Late</span> : d === 0 ? <span className="text-[10px] font-bold uppercase">Today</span> : (
                          <span><span className="block font-display text-base font-bold">{new Date(f.date).getDate()}</span><span className="text-[9px] font-semibold uppercase">{new Date(f.date).toLocaleString('en-IN', { month: 'short' })}</span></span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-navy">{c.studentName}</div>
                        <div className="truncate text-xs text-slate-500">{f.mode} · {fmtDateTime(f.date)}</div>
                      </div>
                      <PriorityBadge p={c.priority} />
                    </button>
                  </li>
                );
              })}
              {m.followUpsUpcoming.length === 0 && <li className="px-5 py-6 text-center text-sm text-slate-500">No follow-ups scheduled.</li>}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Priority distribution" subtitle="Active cases" />
            <div className="flex items-center gap-4 p-5">
              <div className="h-[130px] w-[130px] shrink-0">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={prioData} dataKey="value" innerRadius={40} outerRadius={62} paddingAngle={3} stroke="none" isAnimationActive={false}>
                      {prioData.map((d) => <Cell key={d.name} fill={PRIORITY_STYLE[d.name as Priority].hex} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="flex-1 space-y-2">
                {prioData.map((d) => (
                  <li key={d.name} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PRIORITY_STYLE[d.name as Priority].hex }} />{d.name}</span>
                    <span className="font-semibold text-navy">{d.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        <Card>
          <CardHeader title="Case status distribution" subtitle="All cases in the demo caseload" />
          <div className="h-[260px] p-4">
            <ResponsiveContainer>
              <BarChart data={statusData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12, fill: '#102B42' }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#F4F6F8' }} />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={18} isAnimationActive={false}>
                  {statusData.map((d) => <Cell key={d.name} fill={STATUS_COLORS[d.name as CaseStatus]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="lg:col-span-2 xl:col-span-3">
          <CardHeader title="Department workload" subtitle="Live actions across all open cases" action={<Button size="sm" variant="ghost" onClick={() => s.navigate('departments')}>Details</Button>} />
          <div className="h-[260px] p-4">
            <ResponsiveContainer>
              <BarChart data={workload} margin={{ left: -10, right: 10 }}>
                <XAxis dataKey="dept" tick={{ fontSize: 11, fill: '#102B42' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#F4F6F8' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="done" name="Completed" stackId="a" barSize={64} fill="#83D66C" isAnimationActive={false} />
                <Bar dataKey="open" name="Open" stackId="a" fill="#183B53" isAnimationActive={false} />
                <Bar dataKey="overdue" name="Overdue" stackId="a" fill="#DC2626" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-slate-100 px-5 py-3">
            {workload.map((w) => (
              <span key={w.dept} className="flex items-center gap-1.5 text-xs text-slate-600">
                <Avatar userId={{ Faculty: 'u-arjun', Finance: 'u-priya', Counselling: 'u-neha', 'Student Affairs': 'u-meera' }[w.dept as 'Faculty']} size={18} />
                <span style={{ color: DEPT_META[w.dept].color }} className="font-semibold">{w.dept}</span> {w.open + w.overdue} open
              </span>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
