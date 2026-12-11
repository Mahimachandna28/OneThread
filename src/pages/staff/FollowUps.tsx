import { useState } from 'react';
import { AlertTriangle, BellRing, CalendarClock, CalendarPlus, CheckCircle2, Hourglass, MessageSquareHeart, Siren, ArrowRight } from 'lucide-react';
import { useStore } from '../../store/AppStore';
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, Field, Modal, PageHeader, PriorityBadge, StatCard, inputCls } from '../../components/ui';
import { FollowUpOutcomeModal, ScheduleFollowUpModal } from '../../components/case/FollowUpModal';
import { computeMetrics, liveActions } from '../../lib/metrics';
import { cx, daysFromToday, fmtDateTime, fmtShort, relDay, timeAgo } from '../../lib/utils';
import { DEPT_META, userName } from '../../data/users';
import type { FollowUp, SupportCase } from '../../types';

export function FollowUps() {
  const s = useStore();
  const m = computeMetrics(s.cases);
  const acts = liveActions(s.cases);
  const pending = acts.filter((x) => x.a.department !== 'Coordinator' && x.a.status === 'Not Started' && daysFromToday(x.a.dueDate) >= 0);
  const completed = s.cases
    .flatMap((c) => c.actions.filter((a) => a.status === 'Completed' && a.department !== 'Coordinator').map((a) => ({ c, a })))
    .sort((x, y) => (y.a.completedAt ?? y.a.updatedAt).localeCompare(x.a.completedAt ?? x.a.updatedAt))
    .slice(0, 6);
  const [sched, setSched] = useState<SupportCase | null>(null);
  const [pick, setPick] = useState(false);
  const [pickId, setPickId] = useState('');
  const [outcome, setOutcome] = useState<{ c: SupportCase; f: FollowUp; mode: 'outcome' | 'reschedule' } | null>(null);
  const open = s.cases.filter((c) => c.status !== 'Closed');

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Follow-up & accountability"
        title="Nothing slips through the gaps"
        subtitle="Follow-ups, delays and reviews in one place. Completing an action never closes a case on its own; a coordinator review does."
        actions={<Button icon={CalendarPlus} onClick={() => { setPickId(open[0]?.id ?? ''); setPick(true); }}>Schedule follow-up</Button>}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Follow-ups due today" value={m.followUpsDue.filter(({ f }) => daysFromToday(f.date) === 0).length} icon={BellRing} tone="amber" />
        <StatCard label="Overdue actions" value={m.overdue.length} icon={AlertTriangle} tone="red" />
        <StatCard label="Pending dept. responses" value={pending.length} icon={Hourglass} tone="violet" />
        <StatCard label="Completed interventions" value={s.cases.reduce((n, c) => n + c.actions.filter((a) => a.status === 'Completed' && a.department !== 'Coordinator').length, 0)} icon={CheckCircle2} tone="green" />
        <StatCard label="Awaiting student feedback" value={m.awaitingFeedback.length} icon={MessageSquareHeart} tone="blue" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader icon={CalendarClock} title="Scheduled follow-ups" subtitle="Due or overdue first" />
          {m.followUpsUpcoming.length === 0 ? (
            <EmptyState icon={CalendarClock} title="No follow-ups scheduled" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {m.followUpsUpcoming.map(({ c, f }) => {
                const d = daysFromToday(f.date);
                return (
                  <li key={f.id} className={cx('px-5 py-3.5', d < 0 && 'bg-red-50/50', d === 0 && 'bg-amber-50/50')}>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button className="font-semibold text-navy hover:underline" onClick={() => s.navigate('case', c.id, 'followups')}>{c.studentName}</button>
                          <PriorityBadge p={c.priority} />
                          <Badge className={d < 0 ? 'bg-red-100 text-red-700' : d === 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}>{d < 0 ? 'Overdue' : relDay(f.date)}</Badge>
                        </div>
                        <div className="text-xs text-slate-500">{fmtDateTime(f.date)} · {f.mode} · {f.purpose}</div>
                      </div>
                      <div className="flex gap-1.5">
                        <Button size="sm" onClick={() => setOutcome({ c, f, mode: 'outcome' })}>Outcome</Button>
                        <Button size="sm" variant="secondary" onClick={() => setOutcome({ c, f, mode: 'reschedule' })}>Reschedule</Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader icon={AlertTriangle} title="Overdue actions" subtitle="Escalate delays to the department lead" />
          {m.overdue.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="No overdue actions" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {m.overdue.map(({ c, a }) => (
                <li key={a.id} className={cx('flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center', s.flash === a.id && 'bg-accent/10')}>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold uppercase" style={{ color: DEPT_META[a.department].color }}>{a.department}</span>
                      <span className="text-sm font-semibold text-navy">{a.description}</span>
                      {a.escalated && <Badge className="bg-red-50 text-red-700 ring-1 ring-red-200"><Siren size={10} /> Escalated</Badge>}
                    </div>
                    <div className="text-xs text-slate-500">
                      <button className="hover:underline" onClick={() => s.navigate('case', c.id, 'plan')}>{c.studentName} · {c.id}</button> · {userName(a.owner)} · <span className="font-semibold text-red-600">due {fmtShort(a.dueDate)} ({relDay(a.dueDate)})</span>
                    </div>
                  </div>
                  {!a.escalated ? (
                    <Button size="sm" variant="danger" icon={Siren} onClick={() => s.escalateAction(c.id, a.id, `Overdue since ${fmtShort(a.dueDate)}.`)}>Escalate</Button>
                  ) : (
                    <span className="text-xs font-medium text-red-600">Lead notified</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader icon={Hourglass} title="Pending department responses" subtitle="Assigned but not yet started" />
          {pending.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="Every department has responded" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {pending.map(({ c, a }) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar userId={a.owner} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-navy">{a.description}</div>
                    <div className="truncate text-xs text-slate-500">{c.studentName} · {userName(a.owner)} · due {relDay(a.dueDate)}</div>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => s.navigate('case', c.id, 'plan')}>Open <ArrowRight size={13} /></Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader icon={MessageSquareHeart} title="Awaiting student feedback / review" subtitle="Actions done ≠ case closed" />
            <ul className="divide-y divide-slate-100">
              {[...m.awaitingFeedback, ...s.cases.filter((c) => c.status === 'Awaiting Review')].map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-navy">{c.studentName} <span className="font-mono text-xs font-normal text-slate-500">{c.id}</span></div>
                    <div className="text-xs text-slate-500">{c.status === 'Awaiting Review' ? `Feedback received ${timeAgo(c.feedback!.date)}: closure review needed` : 'All actions complete, waiting for student feedback'}</div>
                  </div>
                  <Button size="sm" variant={c.status === 'Awaiting Review' ? 'primary' : 'secondary'} onClick={() => s.navigate('case', c.id, 'feedback')}>{c.status === 'Awaiting Review' ? 'Review' : 'Open'}</Button>
                </li>
              ))}
              {m.awaitingFeedback.length + m.awaitingReview === 0 && <li className="px-5 py-6 text-center text-sm text-slate-500">Nothing awaiting review.</li>}
            </ul>
          </Card>
          <Card>
            <CardHeader icon={CheckCircle2} title="Recently completed interventions" />
            <ul className="divide-y divide-slate-100">
              {completed.map(({ c, a }) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-2.5">
                  <CheckCircle2 size={16} className="shrink-0 text-forest" />
                  <div className="min-w-0 flex-1 truncate text-sm text-navy">{a.description} <span className="text-slate-400">· {c.studentName}</span></div>
                  <span className="shrink-0 text-xs text-slate-400">{timeAgo(a.completedAt ?? a.updatedAt)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Modal
        open={pick}
        onClose={() => setPick(false)}
        title="Schedule a follow-up"
        subtitle="Choose the case first"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPick(false)}>Cancel</Button>
            <Button disabled={!pickId} onClick={() => { setSched(s.cases.find((c) => c.id === pickId) ?? null); setPick(false); }}>Continue</Button>
          </>
        }
      >
        <Field label="Case">
          <select className={inputCls} value={pickId} onChange={(e) => setPickId(e.target.value)}>
            {open.map((c) => <option key={c.id} value={c.id}>{c.id} · {c.studentName} ({c.priority})</option>)}
          </select>
        </Field>
      </Modal>
      {sched && <ScheduleFollowUpModal open={!!sched} onClose={() => setSched(null)} caseId={sched.id} studentName={sched.studentName} />}
      <FollowUpOutcomeModal open={!!outcome} onClose={() => setOutcome(null)} caseId={outcome?.c.id ?? ''} fu={outcome?.f ?? null} mode={outcome?.mode ?? 'outcome'} />
    </div>
  );
}
