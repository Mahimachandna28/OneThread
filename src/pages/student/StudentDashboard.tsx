import { ArrowRight, CalendarClock, CheckCircle2, Clock, FolderOpen, HandHeart, LifeBuoy, Map, Phone, Sparkles, UserRoundCheck } from 'lucide-react';
import { useStore } from '../../store/AppStore';
import { userById } from '../../data/users';
import { Avatar, Button, Card, CardHeader, EmptyState, Progress } from '../../components/ui';
import { fmtDateTime, JOURNEY_STAGES, journeyStage, nextFollowUp, relDay, studentTimeline, timeAgo, cx } from '../../lib/utils';
import { STUDENT_STATUS, useStudentCases } from './common';

export function StudentDashboard() {
  const s = useStore();
  const { mine, active, current } = useStudentCases();
  const first = s.user!.name.split(' ')[0];
  const coord = current ? userById(current.coordinator) : null;
  const fu = current ? nextFollowUp(current) : undefined;
  const stage = current ? journeyStage(current) : 0;
  const updates = current ? studentTimeline(current).slice(0, 6) : [];

  return (
    <div className="space-y-6">
      {/* hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy via-navy-2 to-[#1f4d68] p-6 text-white shadow-lift sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent/15 blur-2xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-sm font-medium text-accent">Student portal</div>
            <h1 className="mt-1 font-display text-[26px] font-bold leading-tight sm:text-[32px]">Hello, {first}. We're here to support you.</h1>
            <p className="mt-2 max-w-xl text-[15px] text-white/70">
              You have one coordinator and one plan. You won't have to explain yourself to every office, and you'll always know what happens next.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button variant="accent" size="lg" icon={HandHeart} onClick={() => s.navigate('student-request')}>
              Request help
            </Button>
            {current && (
              <Button size="lg" className="bg-white/10 ring-1 ring-white/20 hover:bg-white/15" icon={Map} onClick={() => s.navigate('student-journey')}>
                My journey
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><FolderOpen size={15} className="text-forest" /> Active support requests</div>
          <div className="mt-2 font-display text-3xl font-bold text-navy">{active.length}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><Sparkles size={15} className="text-forest" /> Current status</div>
          <div className="mt-2 font-display text-lg font-bold leading-tight text-navy">{current ? STUDENT_STATUS[current.status].label : 'No open request'}</div>
          {current && <div className="mt-0.5 text-xs text-slate-500">{current.id}</div>}
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><UserRoundCheck size={15} className="text-forest" /> Your coordinator</div>
          {coord ? (
            <div className="mt-2 flex items-center gap-2">
              <Avatar userId={coord.id} size={30} />
              <div className="font-semibold leading-tight text-navy">{coord.name}</div>
            </div>
          ) : (
            <div className="mt-2 text-sm text-slate-500">Assigned when you request help</div>
          )}
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><CalendarClock size={15} className="text-forest" /> Upcoming follow-up</div>
          <div className="mt-2 font-display text-lg font-bold leading-tight text-navy">{fu ? relDay(fu.date) : 'Not yet scheduled'}</div>
          {fu && <div className="mt-0.5 text-xs text-slate-500">{fu.mode} · {fmtDateTime(fu.date)}</div>}
        </Card>
      </div>

      {mine.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Viewing request:</span>
          {mine.map((c) => (
            <button
              key={c.id}
              onClick={() => s.setStudentCase(c.id)}
              className={cx('rounded-full px-3 py-1 text-xs font-semibold ring-1 transition', current?.id === c.id ? 'bg-navy text-white ring-navy' : 'bg-white text-slate-600 ring-slate-200 hover:ring-slate-300')}
            >
              {c.id} · {STUDENT_STATUS[c.status].label}
            </button>
          ))}
        </div>
      )}

      {!current ? (
        <Card>
          <EmptyState icon={HandHeart} title="You haven't requested support yet" text="When you do, one coordinator will look after everything for you." action={<Button onClick={() => s.navigate('student-request')}>Request support</Button>} />
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <CardHeader icon={Map} title="Where you are now" subtitle={`${current.id} · ${current.categories.slice(0, 2).join(', ')}${current.categories.length > 2 ? '…' : ''}`} action={<Button size="sm" variant="secondary" onClick={() => s.navigate('student-journey')}>Full journey <ArrowRight size={14} /></Button>} />
            <div className="p-5">
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Stage {Math.min(stage + 1, 7)} of 7</span>
                <span>{Math.round((Math.min(stage, 7) / 7) * 100)}% of journey</span>
              </div>
              <Progress value={(Math.min(stage, 7) / 7) * 100} />
              <div className="mt-5 rounded-2xl bg-forest-soft/60 p-4 ring-1 ring-[#cfe3d6]">
                <div className="text-xs font-semibold uppercase tracking-wider text-forest">{stage >= 7 ? 'Complete' : 'Current stage'}</div>
                <div className="mt-1 font-display text-lg font-bold text-navy">{JOURNEY_STAGES[Math.min(stage, 6)].title}</div>
                <p className="mt-1 text-sm text-slate-600">{STUDENT_STATUS[current.status].text}</p>
                <div className="mt-3 flex items-start gap-2 text-sm text-navy">
                  <ArrowRight size={16} className="mt-0.5 shrink-0 text-forest" />
                  <span>
                    <b>What happens next:</b> {fu ? `${coord?.name.split(' ')[0]} will check in with you ${relDay(fu.date).toLowerCase()} (${fu.mode.toLowerCase()}).` : JOURNEY_STAGES[Math.min(stage, 6)].next}
                  </span>
                </div>
              </div>
              <div className="mt-5 grid gap-2 sm:grid-cols-3">
                {current.actions
                  .filter((a) => a.department !== 'Coordinator' && current.planReady)
                  .slice(0, 6)
                  .map((a) => (
                    <div key={a.id} className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2 text-xs">
                      {a.status === 'Completed' ? <CheckCircle2 size={15} className="shrink-0 text-forest" /> : <Clock size={15} className="shrink-0 text-slate-400" />}
                      <span className="truncate text-slate-700">{a.department}: {a.status === 'Completed' ? 'done' : a.status === 'Not Started' ? 'planned' : 'in progress'}</span>
                    </div>
                  ))}
              </div>
            </div>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader icon={Sparkles} title="Recent updates" subtitle="Only updates meant for you are shown here" />
            <ul className="divide-y divide-slate-100">
              {updates.map((u) => (
                <li key={u.id} className="flex gap-3 px-5 py-3">
                  <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-navy">{u.title}</div>
                    <div className="text-[13px] leading-snug text-slate-600">{u.detail}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{timeAgo(u.date)}</div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      <Card className="flex flex-col gap-4 border-red-100 bg-gradient-to-r from-red-50/70 to-white p-5 sm:flex-row sm:items-center">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-red-100 text-red-600">
          <LifeBuoy size={20} />
        </div>
        <div className="flex-1">
          <div className="font-semibold text-navy">Need help right now?</div>
          <p className="text-sm text-slate-600">If you or someone else is in immediate danger, don't wait for a form. Call emergency services (112) or speak to campus security. For mental-health support, Tele-MANAS is free and open 24/7 on 14416.</p>
        </div>
        <div className="flex shrink-0 gap-2 text-sm font-semibold text-red-700">
          <span className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 ring-1 ring-red-200"><Phone size={14} /> 112</span>
          <span className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 ring-1 ring-red-200"><Phone size={14} /> 14416</span>
        </div>
      </Card>
    </div>
  );
}
