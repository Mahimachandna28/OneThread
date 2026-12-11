import { ChevronRight, Search, FolderSearch } from 'lucide-react';
import { useStore } from '../../store/AppStore';
import { Avatar, EmptyState, PriorityBadge, StatusBadge } from '../../components/ui';
import { cx, daysFromToday, fmtShort, nextFollowUp, relDay, timeAgo } from '../../lib/utils';
import { SHORT_CAT } from '../../lib/metrics';
import { userName } from '../../data/users';
import type { SupportCase } from '../../types';

export type CaseFilter = 'all' | 'new' | 'high' | 'progress' | 'followup' | 'review' | 'closed';

export const FILTERS: { id: CaseFilter; label: string }[] = [
  { id: 'all', label: 'All cases' },
  { id: 'new', label: 'New' },
  { id: 'high', label: 'High priority' },
  { id: 'progress', label: 'In progress' },
  { id: 'followup', label: 'Awaiting follow-up' },
  { id: 'review', label: 'Awaiting review' },
  { id: 'closed', label: 'Closed' },
];

export const applyFilter = (cases: SupportCase[], f: CaseFilter, q: string) => {
  const qq = q.trim().toLowerCase();
  const prioRank = { Critical: 0, High: 1, Standard: 2 };
  return cases
    .filter((c) => {
      switch (f) {
        case 'new': return c.status === 'New';
        case 'high': return c.priority !== 'Standard' && c.status !== 'Closed';
        case 'progress': return c.status === 'In Progress' || c.status === 'Under Assessment';
        case 'followup': return c.status === 'Awaiting Follow-up' || c.followUps.some((x) => x.status === 'Scheduled' && daysFromToday(x.date) <= 0);
        case 'review': return c.status === 'Awaiting Review';
        case 'closed': return c.status === 'Closed';
        default: return true;
      }
    })
    .filter((c) => !qq || c.studentName.toLowerCase().includes(qq) || c.id.toLowerCase().includes(qq))
    .sort((a, b) => (a.status === 'Closed' ? 1 : 0) - (b.status === 'Closed' ? 1 : 0) || (a.status === 'New' ? 0 : 1) - (b.status === 'New' ? 0 : 1) || prioRank[a.priority] - prioRank[b.priority] || b.updatedAt.localeCompare(a.updatedAt));
};

export function FilterBar({ filter, setFilter, q, setQ, counts }: { filter: CaseFilter; setFilter: (f: CaseFilter) => void; q: string; setQ: (s: string) => void; counts: Record<CaseFilter, number> }) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={cx('flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium ring-1 transition', filter === f.id ? 'bg-navy text-white ring-navy' : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-300')}
          >
            {f.label}
            <span className={cx('rounded-full px-1.5 text-[11px]', filter === f.id ? 'bg-white/20' : 'bg-slate-100')}>{counts[f.id]}</span>
          </button>
        ))}
      </div>
      <div className="relative lg:w-72">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search student name or case ID" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-accent/40" />
      </div>
    </div>
  );
}

export const filterCounts = (cases: SupportCase[], q: string) =>
  Object.fromEntries(FILTERS.map((f) => [f.id, applyFilter(cases, f.id, q).length])) as Record<CaseFilter, number>;

export function CaseTable({ rows, compact }: { rows: SupportCase[]; compact?: boolean }) {
  const s = useStore();
  if (!rows.length) return <EmptyState icon={FolderSearch} title="No cases match" text="Try another filter or search term." />;
  return (
    <>
      {/* desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="px-5 py-3">Case ID</th>
              <th className="px-3 py-3">Student</th>
              <th className="px-3 py-3">Support categories</th>
              <th className="px-3 py-3">Priority</th>
              {!compact && <th className="px-3 py-3">Coordinator</th>}
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Last updated</th>
              <th className="px-3 py-3">Next follow-up</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((c) => {
              const fu = nextFollowUp(c);
              const due = fu && daysFromToday(fu.date) <= 0;
              return (
                <tr key={c.id} onClick={() => s.navigate('case', c.id)} className={cx('group cursor-pointer transition hover:bg-forest-soft/30', s.flash === c.id && 'bg-accent/10', c.priority === 'Critical' && c.status !== 'Closed' && 'bg-red-50/40')}>
                  <td className="whitespace-nowrap px-5 py-3 font-mono text-[13px] font-semibold text-navy">
                    {c.status === 'New' && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-blue-500" />}
                    {c.id}
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-semibold text-navy">{c.studentName}</div>
                    <div className="text-xs text-slate-500">{c.course} · {c.year}</div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex max-w-[220px] flex-wrap gap-1">
                      {c.categories.slice(0, 3).map((x) => <span key={x} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">{SHORT_CAT[x]}</span>)}
                      {c.categories.length > 3 && <span className="text-[11px] text-slate-400">+{c.categories.length - 3}</span>}
                    </div>
                  </td>
                  <td className="px-3 py-3"><PriorityBadge p={c.priority} /></td>
                  {!compact && (
                    <td className="whitespace-nowrap px-3 py-3"><span className="flex items-center gap-1.5 text-[13px] text-slate-700"><Avatar userId={c.coordinator} size={22} />{userName(c.coordinator)}</span></td>
                  )}
                  <td className="px-3 py-3"><StatusBadge s={c.status} /></td>
                  <td className="whitespace-nowrap px-3 py-3 text-[13px] text-slate-500">{timeAgo(c.updatedAt)}</td>
                  <td className={cx('whitespace-nowrap px-3 py-3 text-[13px]', due ? 'font-semibold text-amber-700' : 'text-slate-600')}>{fu ? relDay(fu.date) : '—'}</td>
                  <td className="pr-4"><ChevronRight size={16} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-forest" /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* mobile cards */}
      <ul className="divide-y divide-slate-100 md:hidden">
        {rows.map((c) => {
          const fu = nextFollowUp(c);
          return (
            <li key={c.id}>
              <button onClick={() => s.navigate('case', c.id)} className="w-full px-4 py-3 text-left">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-navy">{c.studentName}</span>
                  <PriorityBadge p={c.priority} />
                </div>
                <div className="mt-0.5 font-mono text-xs text-slate-500">{c.id}</div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusBadge s={c.status} />
                  <span className="text-xs text-slate-500">Follow-up: {fu ? fmtShort(fu.date) : '—'}</span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
