import { useState } from 'react';
import { useStore } from '../../store/AppStore';
import { Card, DemoDataTag, PageHeader } from '../../components/ui';
import { applyFilter, CaseTable, FilterBar, filterCounts, type CaseFilter } from './CaseTable';

export function Cases() {
  const s = useStore();
  const [filter, setFilter] = useState<CaseFilter>('all');
  const [q, setQ] = useState('');
  const rows = applyFilter(s.cases, filter, q);
  return (
    <div>
      <PageHeader eyebrow="Case management" title="All support cases" subtitle="New requests appear here the moment a student submits them. Open a case to assess, plan, coordinate and review." actions={<DemoDataTag text="Fictional caseload" />} />
      <Card>
        <div className="border-b border-slate-100 px-5 py-4">
          <FilterBar filter={filter} setFilter={setFilter} q={q} setQ={setQ} counts={filterCounts(s.cases, q)} />
        </div>
        <CaseTable rows={rows} />
        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">Showing {rows.length} of {s.cases.length} cases</div>
      </Card>
    </div>
  );
}
