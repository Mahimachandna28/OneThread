import { CalendarClock, Check, CheckCircle2, Circle, Clock, HandHeart, Lock, Map } from 'lucide-react';
import { useStore } from '../../store/AppStore';
import { DEPT_META, userName } from '../../data/users';
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader, Progress } from '../../components/ui';
import { cx, fmtDate, fmtDateTime, JOURNEY_STAGES, journeyStage, nextFollowUp, planProgress, relDay, studentTimeline, timeAgo } from '../../lib/utils';
import { STUDENT_STATUS, useStudentCases } from './common';
import type { SupportCase } from '../../types';

const stageDate = (c: SupportCase, i: number): string | undefined => {
  const find = (k: string) => c.timeline.filter((t) => t.kind === k).sort((a, b) => a.date.localeCompare(b.date))[0]?.date;
  switch (i) {
    case 0: return find('submitted');
    case 1: return find('assigned');
    case 2: return find('assessed');
    case 3: return find('plan');
    case 4: return c.actions.filter((a) => a.department !== 'Coordinator' && a.status !== 'Not Started').map((a) => a.updatedAt).sort()[0];
    case 5: return nextFollowUp(c)?.date ?? c.followUps[0]?.date;
    case 6: return c.closure?.date ?? c.feedback?.date;
  }
};

export function Journey() {
  const s = useStore();
  const { mine, current: c } = useStudentCases();
  if (!c)
    return (
      <Card>
        <EmptyState icon={Map} title="No support journey yet" text="Once you request support, you'll see every stage here." action={<Button onClick={() => s.navigate('student-request')}>Request support</Button>} />
      </Card>
    );

  const stage = journeyStage(c);
  const fu = nextFollowUp(c);
  const deptActions = c.planReady ? c.actions.filter((a) => a.department !== 'Coordinator') : [];
  const updates = studentTimeline(c);

  return (
    <div>
      <PageHeader
        eyebrow={`Case ${c.id}`}
        title="My support journey"
        subtitle={STUDENT_STATUS[c.status].text}
        actions={
          mine.length > 1 ? (
            <select className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm" value={c.id} onChange={(e) => s.setStudentCase(e.target.value)}>
              {mine.map((m) => (
                <option key={m.id} value={m.id}>{m.id} · {STUDENT_STATUS[m.status].label}</option>
              ))}
            </select>
          ) : undefined
        }
      />
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader icon={Map} title="Your seven-stage journey" subtitle="Each stage tells you what happened and what comes next" />
          <ol className="relative px-5 py-5">
            {JOURNEY_STAGES.map((st, i) => {
              const state = i < stage ? 'done' : i === stage ? 'current' : 'upcoming';
              const date = stageDate(c, i);
              return (
                <li key={st.key} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < JOURNEY_STAGES.length - 1 && <span className={cx('absolute left-[17px] top-9 h-[calc(100%-28px)] w-0.5', i < stage ? 'bg-forest' : 'bg-slate-200')} />}
                  <div
                    className={cx(
                      'relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full ring-4 ring-white',
                      state === 'done' && 'bg-forest text-white',
                      state === 'current' && 'bg-accent text-navy shadow-[0_0_0_6px_rgba(131,214,108,.25)]',
                      state === 'upcoming' && 'bg-slate-100 text-slate-400',
                    )}
                  >
                    {state === 'done' ? <Check size={17} strokeWidth={3} /> : state === 'current' ? <Clock size={16} /> : <Circle size={10} />}
                  </div>
                  <div className={cx('min-w-0 flex-1 rounded-2xl', state === 'current' && '-mt-1 bg-forest-soft/50 p-3 ring-1 ring-[#cfe3d6]')}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cx('font-semibold', state === 'upcoming' ? 'text-slate-400' : 'text-navy')}>{st.title}</span>
                      {state === 'done' && <Badge className="bg-forest-soft text-forest">Completed</Badge>}
                      {state === 'current' && <Badge className="bg-accent text-navy">In progress</Badge>}
                      {state === 'upcoming' && <Badge className="bg-slate-100 text-slate-500">Upcoming</Badge>}
                      {date && state !== 'upcoming' && <span className="text-xs text-slate-400">{fmtDate(date)}</span>}
                    </div>
                    <p className={cx('mt-0.5 text-[13px]', state === 'upcoming' ? 'text-slate-400' : 'text-slate-600')}>
                      {i === 1 ? `${userName(c.coordinator)} is your coordinator and looks after your whole support journey.` : i === 5 && fu ? `${fu.mode} with ${userName(c.coordinator)} on ${fmtDateTime(fu.date)}: ${fu.purpose}.` : st.explain}
                    </p>
                    {state === 'current' && <p className="mt-2 text-[13px] font-medium text-forest">Next: {i === 5 && fu ? 'Share how things are going at your check-in, then leave feedback.' : st.next}</p>}
                  </div>
                </li>
              );
            })}
            {stage >= 7 && (
              <div className="mt-2 flex items-center gap-2 rounded-xl bg-forest-soft p-3 text-sm font-medium text-forest">
                <CheckCircle2 size={16} /> Your support journey is complete. You can always request help again.
              </div>
            )}
          </ol>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          {fu && (
            <Card className="border-accent/50 bg-gradient-to-br from-forest-soft/70 to-white p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest"><CalendarClock size={15} /> Next follow-up</div>
              <div className="mt-2 font-display text-xl font-bold text-navy">{relDay(fu.date)} · {new Date(fu.date).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</div>
              <div className="text-sm text-slate-600">{fu.mode} with {userName(c.coordinator)}</div>
              <div className="mt-2 text-[13px] text-slate-500">{fu.purpose}</div>
            </Card>
          )}

          <Card>
            <CardHeader icon={HandHeart} title="Your support plan" subtitle={deptActions.length ? `${planProgress({ ...c, actions: deptActions })}% of actions complete` : 'Being prepared by your coordinator'} />
            <div className="p-5">
              {deptActions.length ? (
                <>
                  <Progress value={planProgress({ ...c, actions: deptActions })} className="mb-4" />
                  <ul className="space-y-2.5">
                    {deptActions.map((a) => (
                      <li key={a.id} className="flex gap-3 rounded-xl border border-slate-100 p-3">
                        <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: DEPT_META[a.department].color }} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold" style={{ color: DEPT_META[a.department].color }}>{a.department}</span>
                            <span className={cx('text-[11px] font-semibold', a.status === 'Completed' ? 'text-forest' : 'text-slate-500')}>
                              {a.status === 'Completed' ? '✓ Done' : a.status === 'Not Started' ? 'Planned' : 'In progress'}
                            </span>
                          </div>
                          <div className="text-[13px] text-slate-700">{a.studentFacing}</div>
                          {a.department === 'Counselling' && (
                            <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-400"><Lock size={11} /> Confidential between you and your counsellor</div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-sm text-slate-500">Your coordinator will agree actions with the right departments after your assessment conversation.</p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="All updates" subtitle="Internal staff notes are never shown here" />
            <ul className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
              {updates.map((u) => (
                <li key={u.id} className="px-5 py-3">
                  <div className="text-sm font-semibold text-navy">{u.title}</div>
                  <div className="text-[13px] text-slate-600">{u.detail}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{u.actor} · {timeAgo(u.date)}</div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
