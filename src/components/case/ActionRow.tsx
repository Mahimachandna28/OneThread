import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, Pencil, Siren, Trash2 } from 'lucide-react';
import type { ActionStatus, SupportAction } from '../../types';
import { DEPT_META, userName } from '../../data/users';
import { Avatar, Badge, Button, PriorityBadge, ACTION_STYLE } from '../ui';
import { cx, daysFromToday, fmtShort, relDay, timeAgo } from '../../lib/utils';
import { useStore } from '../../store/AppStore';

export function ActionRow({
  caseId,
  a,
  onEdit,
  canEscalate,
  canRemove,
  showDept = true,
}: {
  caseId: string;
  a: SupportAction;
  onEdit?: () => void;
  canEscalate?: boolean;
  canRemove?: boolean;
  showDept?: boolean;
}) {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const overdue = a.status !== 'Completed' && daysFromToday(a.dueDate) < 0;
  const dueToday = a.status !== 'Completed' && daysFromToday(a.dueDate) === 0;
  const flash = s.flash === a.id;
  return (
    <div className={cx('rounded-xl border bg-white transition-all', flash ? 'border-accent ring-2 ring-accent/40' : 'border-slate-200/80', a.status === 'Completed' && 'bg-slate-50/50')}>
      <div className="flex flex-col gap-3 p-3.5 md:flex-row md:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <button
            onClick={() => s.updateAction(caseId, a.id, { status: a.status === 'Completed' ? 'In Progress' : 'Completed' })}
            className={cx('mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition', a.status === 'Completed' ? 'border-forest bg-forest text-white' : 'border-slate-300 text-transparent hover:border-forest hover:text-forest')}
            title={a.status === 'Completed' ? 'Reopen action' : 'Mark complete'}
            aria-label={a.status === 'Completed' ? 'Reopen action' : 'Mark complete'}
          >
            <CheckCircle2 size={14} />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {showDept && (
                <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: DEPT_META[a.department].color }}>
                  {a.department}
                </span>
              )}
              {a.escalated && <Badge className="bg-red-50 text-red-700 ring-1 ring-red-200"><Siren size={11} /> Escalated</Badge>}
            </div>
            <div className={cx('text-sm font-semibold', a.status === 'Completed' ? 'text-slate-500 line-through decoration-slate-300' : 'text-navy')}>{a.description}</div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="flex items-center gap-1.5"><Avatar userId={a.owner} size={18} /> {userName(a.owner)}</span>
              <span className={cx(overdue && 'font-semibold text-red-600', dueToday && 'font-semibold text-amber-700')}>
                {overdue && <AlertTriangle size={12} className="-mt-0.5 mr-0.5 inline" />}
                Due {fmtShort(a.dueDate)} ({relDay(a.dueDate)})
              </span>
              <span>Updated {timeAgo(a.updatedAt)}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 pl-9 md:pl-0">
          <PriorityBadge p={a.priority} />
          <select
            value={a.status}
            onChange={(e) => s.updateAction(caseId, a.id, { status: e.target.value as ActionStatus })}
            className={cx('h-8 cursor-pointer rounded-lg border-0 py-0 pl-2.5 pr-7 text-xs font-semibold focus:ring-2 focus:ring-accent', ACTION_STYLE[a.status].cls)}
            aria-label="Action status"
          >
            {(['Not Started', 'In Progress', 'Blocked', 'Completed'] as ActionStatus[]).map((st) => (
              <option key={st}>{st}</option>
            ))}
          </select>
          <button onClick={() => setOpen((o) => !o)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy" aria-label="Details">
            <ChevronDown size={16} className={cx('transition', open && 'rotate-180')} />
          </button>
        </div>
      </div>
      {open && (
        <div className="animate-fadeUp border-t border-slate-100 px-3.5 py-3 pl-12">
          <div className="grid gap-3 text-[13px] md:grid-cols-2">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Student sees</div>
              <div className="text-slate-700">{a.studentFacing}</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Staff notes</div>
              <div className="text-slate-700">{a.notes || '—'}</div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {onEdit && <Button size="sm" variant="secondary" icon={Pencil} onClick={onEdit}>Edit / reassign</Button>}
            {canEscalate && a.status !== 'Completed' && !a.escalated && (
              <Button size="sm" variant="secondary" icon={Siren} className="text-red-700" onClick={() => s.escalateAction(caseId, a.id, overdue ? `Overdue since ${fmtShort(a.dueDate)}.` : 'Coordinator requested priority attention.')}>
                Escalate delay
              </Button>
            )}
            {canRemove && <Button size="sm" variant="ghost" icon={Trash2} className="text-slate-500" onClick={() => s.removeAction(caseId, a.id)}>Remove</Button>}
          </div>
        </div>
      )}
    </div>
  );
}
