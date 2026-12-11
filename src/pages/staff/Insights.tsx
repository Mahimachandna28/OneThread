import { BarChart3, CheckCircle2, Clock, EyeOff, HeartHandshake, ListChecks, Smile, TriangleAlert } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../../store/AppStore';
import { Card, CardHeader, DemoDataTag, PageHeader, PRIORITY_STYLE } from '../../components/ui';
import { countBy, SHORT_CAT } from '../../lib/metrics';
import type { Category, Priority } from '../../types';

// Illustrative term trend (not computed from the demo caseload).
const TREND = [
  { m: 'Jul', requests: 18, firstResponse: 4.1 },
  { m: 'Aug', requests: 26, firstResponse: 3.2 },
  { m: 'Sep', requests: 34, firstResponse: 2.4 },
  { m: 'Oct', requests: 41, firstResponse: 1.8 },
  { m: 'Nov', requests: 38, firstResponse: 1.4 },
  { m: 'Dec', requests: 29, firstResponse: 1.2 },
];

export function Insights() {
  const s = useStore();
  const cases = s.cases;
  const cats = countBy(cases, (c) => c.categories);
  const catData = (Object.keys(SHORT_CAT) as Category[])
    .map((k) => ({ name: SHORT_CAT[k], value: cats[k] ?? 0 }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);
  const prio = countBy(cases, (c) => c.priority);
  const prioData = (['Critical', 'High', 'Standard'] as Priority[]).map((p) => ({ name: p, value: prio[p] ?? 0 }));

  const allActs = cases.flatMap((c) => c.actions);
  const planRate = allActs.length ? Math.round((allActs.filter((a) => a.status === 'Completed').length / allActs.length) * 100) : 0;
  const fus = cases.flatMap((c) => c.followUps).filter((f) => f.status !== 'Scheduled' || new Date(f.date) < new Date());
  const fuRate = fus.length ? Math.round((fus.filter((f) => f.status === 'Completed').length / fus.length) * 100) : 0;
  const fbs = cases.map((c) => c.feedback).filter(Boolean) as NonNullable<(typeof cases)[number]['feedback']>[];
  const heard = fbs.length ? (fbs.reduce((n, f) => n + f.feltHeard, 0) / fbs.length).toFixed(1) : '—';
  const clear = fbs.length ? (fbs.reduce((n, f) => n + f.processClear, 0) / fbs.length).toFixed(1) : '—';
  const met = fbs.length ? Math.round((fbs.filter((f) => f.supportReceived === 'Yes').length / fbs.length) * 100) : 0;
  const unresolved = cases.filter((c) => (c.feedback && (c.feedback.unresolved.trim() || c.feedback.supportReceived !== 'Yes')) || c.closure?.outcome === 'Kept open').length;
  const unresolvedThemes = [
    { t: 'Fee instalment decisions taking > 2 weeks', n: 4 },
    { t: 'Peer-support / mock-interview capacity', n: 3 },
    { t: 'Hostel availability mid-semester', n: 3 },
    { t: 'Evening counselling slots', n: 2 },
  ];

  const kpis = [
    { label: 'Avg. first response', value: '1.2 days', sub: 'vs 6.8 days before (illustrative)', icon: Clock },
    { label: 'Support-plan completion', value: `${planRate}%`, sub: 'actions completed · live', icon: ListChecks },
    { label: 'Follow-up completion', value: `${fuRate}%`, sub: 'of due follow-ups held · live', icon: CheckCircle2 },
    { label: 'Felt heard (avg.)', value: `${heard}/5`, sub: `process clarity ${clear}/5 · live`, icon: Smile },
    { label: 'Needs met', value: `${met}%`, sub: `${fbs.length} feedback responses · live`, icon: HeartHandshake },
    { label: 'Unresolved support needs', value: unresolved, sub: 'cases with open needs · live', icon: TriangleAlert },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Wellbeing & institutional insights"
        title="What the institution learns"
        subtitle="Anonymised, aggregate patterns that help leadership plan resources and fix the system, not just individual cases."
        actions={<DemoDataTag text="Illustrative demo data" />}
      />
      <div className="flex items-center gap-2 rounded-xl bg-white p-3 text-sm text-slate-600 ring-1 ring-slate-200">
        <EyeOff size={16} className="shrink-0 text-forest" /> No individual student is identifiable on this page. Small groups are aggregated in a real deployment.
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <Card key={k.label} className="p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><k.icon size={15} className="text-forest" />{k.label}</div>
            <div className="mt-2 font-display text-2xl font-bold text-navy">{k.value}</div>
            <div className="mt-0.5 text-[11px] text-slate-400">{k.sub}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader icon={BarChart3} title="Most common support categories" subtitle="A request can involve several connected categories" />
          <div className="h-[300px] p-4">
            <ResponsiveContainer>
              <BarChart data={catData} margin={{ left: -15, right: 10 }}>
                <CartesianGrid vertical={false} stroke="#EEF1F4" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#102B42' }} axisLine={false} tickLine={false} interval={0} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#F4F6F8' }} />
                <Bar dataKey="value" name="Cases" radius={[8, 8, 0, 0]} barSize={36} isAnimationActive={false}>
                  {catData.map((d, i) => <Cell key={d.name} fill={i === 0 ? '#246443' : i < 3 ? '#4D9A63' : '#9DCB8C'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Cases by priority" />
          <div className="h-[220px] p-2">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={prioData} dataKey="value" innerRadius={55} outerRadius={85} paddingAngle={3} stroke="none" isAnimationActive={false}>
                  {prioData.map((d) => <Cell key={d.name} fill={PRIORITY_STYLE[d.name as Priority].hex} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 pb-5 text-sm">
            {prioData.map((d) => (
              <span key={d.name} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PRIORITY_STYLE[d.name as Priority].hex }} />{d.name} <b className="text-navy">{d.value}</b></span>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader icon={Clock} title="Average first-response time (days)" subtitle="Since one coordinator owns intake · illustrative term trend" action={<DemoDataTag />} />
          <div className="h-[260px] p-4">
            <ResponsiveContainer>
              <AreaChart data={TREND} margin={{ left: -15, right: 10 }}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#83D66C" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#83D66C" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#EEF1F4" />
                <XAxis dataKey="m" tick={{ fontSize: 11, fill: '#102B42' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="firstResponse" name="Days to first response" stroke="#246443" strokeWidth={2.5} fill="url(#g1)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader icon={TriangleAlert} title="Unresolved support needs: recurring themes" subtitle="Signals for institutional action · illustrative" action={<DemoDataTag />} />
          <ul className="space-y-3 p-5">
            {unresolvedThemes.map((u) => (
              <li key={u.t}>
                <div className="flex justify-between text-sm"><span className="text-navy">{u.t}</span><span className="font-semibold text-navy">{u.n} cases</span></div>
                <div className="mt-1.5 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-amber-400" style={{ width: `${(u.n / 4) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
          <div className="mx-5 mb-5 rounded-xl bg-forest-soft p-3 text-[13px] text-forest">
            <b>Suggested institutional action:</b> agree a 7-day service standard for fee-instalment decisions with the Finance Office.
          </div>
        </Card>
      </div>
    </div>
  );
}
