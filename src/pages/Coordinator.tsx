import { useMemo, useState } from 'react';
import { AlertTriangle, CalendarDays, FolderOpen, Inbox } from 'lucide-react';
import { closureChecks, tasksOf, useStore } from '../store/AppStore';
import { DEPARTMENTS, DEPT_DEFAULT_OWNER, USERS, userById } from '../data/users';
import type { Category, Department, FollowUp, Priority, SupportCase } from '../types';
import { cx, daysFromToday, fromInputDate, nextFollowUp, relDay, timeAgo, toInputDate, dayOffset } from '../lib/utils';
import { Face, Section, Thread, Tick, clock, firstName, shortDate } from '../components/bits';
import { ActivityCard, ActivityGroup, Banner, BannerButton, ChartCard, DEPT_COLOR, DateTile, Legend, PALETTE, PageTitle, Stat } from '../components/dash';
import { SHORT } from './short';

type Go = (page: string) => void;
type Open = (id: string) => void;

/* ---------- small helpers ---------- */
const lastMsg = (c: SupportCase) => c.timeline.filter((e) => e.kind === 'message').sort((a, b) => b.date.localeCompare(a.date))[0];
export const waitingOnMe = (c: SupportCase) => {
  const m = lastMsg(c);
  return !!m && m.actor === c.studentName && c.status !== 'Closed';
};
const overdue = (c: SupportCase) => tasksOf(c).some((a) => a.status !== 'Completed' && daysFromToday(a.dueDate) < 0);
const checkInDue = (c: SupportCase) => {
  const f = nextFollowUp(c);
  return !!f && daysFromToday(f.date) <= 0;
};
const studentColor = (c: SupportCase) => (c.priority === 'Critical' ? '#C2482B' : USERS.find((u) => u.name === c.studentName)?.color ?? '#9A8F80');

/** One short line saying where a case is, and whether it needs attention. */
export function statusLine(c: SupportCase): { text: string; tone?: 'alert' | 'attn' } {
  if (c.status === 'Closed') return { text: `Closed ${c.closure ? shortDate(c.closure.date) : ''}` };
  if (c.priority === 'Critical') return { text: 'Critical: check in today', tone: 'alert' };
  if (waitingOnMe(c)) return { text: 'Waiting for your reply', tone: 'attn' };
  if (c.status === 'New') return { text: 'New request', tone: 'attn' };
  if (c.status === 'Awaiting Review') return { text: 'Gave feedback, ready to review', tone: 'attn' };
  if (checkInDue(c)) return { text: 'Check-in today', tone: 'attn' };
  if (overdue(c)) return { text: 'A task is running late', tone: 'attn' };
  if (!c.planReady) return { text: 'Plan not shared yet' };
  const t = tasksOf(c);
  const done = t.filter((a) => a.status === 'Completed').length;
  const f = nextFollowUp(c);
  if (done === t.length && f) return { text: `Check-in ${relDay(f.date).toLowerCase()}` };
  return { text: `${done} of ${t.length} things done` };
}

export const myCases = (cases: SupportCase[], meId: string) => cases.filter((c) => c.coordinator === meId);
export const needsMe = (cases: SupportCase[]) => cases.filter((c) => c.status !== 'Closed' && statusLine(c).tone);

/** Timeline titles are written for the student; reword them for staff. */
const staffWords = (title: string, first: string) =>
  ({
    'Request sent': `${first} asked for help`,
    'Support request submitted': `${first} asked for help`,
    'Ananya is looking after you': 'Assigned to you',
    'Coordinator assigned': 'Assigned to you',
    'Needs reviewed': 'You read the request',
    'Your plan is ready': 'Plan shared with the team',
    'Feedback sent': `${first} said how it went`,
    'All done': 'Case closed',
  })[title] ?? title;

function StudentRow({ c, onOpen, compact }: { c: SupportCase; onOpen: Open; compact?: boolean }) {
  const s = useStore();
  const st = statusLine(c);
  return (
    <li className={cx('rounded-2xl', s.flash === c.id && 'animate-glow')}>
      <button onClick={() => onOpen(c.id)} className="flex w-full gap-3.5 rounded-2xl px-3 py-3 text-left transition hover:bg-paper">
        <Face name={c.studentName} size={40} color={studentColor(c)} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-semibold">{c.studentName}</span>
            <span className={cx('text-xs', st.tone === 'alert' ? 'font-semibold text-clay' : st.tone === 'attn' ? 'font-medium text-gold-deep' : 'text-muted')}>
              {st.tone && <span className={cx('mr-1.5 inline-block h-1.5 w-1.5 -translate-y-px rounded-full align-middle', st.tone === 'alert' ? 'bg-clay' : 'bg-gold')} />}
              {st.text}
            </span>
          </span>
          <span className="mt-0.5 line-clamp-1 text-[13px] text-muted">“{c.description}”</span>
          {!compact && (
            <span className="mt-0.5 block text-[11px] text-muted/80">
              {c.course}, {c.year.toLowerCase()} · updated {timeAgo(c.updatedAt)}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

export function CoordHome({ go, open }: { go: Go; open: Open }) {
  const s = useStore();
  const me = s.user!;
  const mine = myCases(s.cases, me.id);
  const active = mine.filter((c) => c.status !== 'Closed');
  const needs = needsMe(mine).sort((a, b) => (a.priority === 'Critical' ? -1 : 0) - (b.priority === 'Critical' ? -1 : 0) || b.updatedAt.localeCompare(a.updatedAt));
  const newCount = mine.filter((c) => c.status === 'New').length;
  const weekCheckIns = mine.filter((c) => {
    const f = nextFollowUp(c);
    return f && daysFromToday(f.date) <= 7;
  }).length;
  const late = active.filter(overdue).length;
  const replies = mine.filter(waitingOnMe).length;

  const cats = new Map<Category, number>();
  active.forEach((c) => c.categories.filter((k) => k !== 'Multiple or interconnected issues').forEach((k) => cats.set(k, (cats.get(k) ?? 0) + 1)));
  const parts = [...cats.entries()].sort((a, b) => b[1] - a[1]).map(([k, n], i) => ({ label: SHORT[k], value: n, color: PALETTE[i % PALETTE.length] }));

  const team = DEPARTMENTS.map((d) => {
    const t = active.filter((c) => c.planReady).flatMap((c) => tasksOf(c).filter((a) => a.department === d));
    return { label: firstName(userById(DEPT_DEFAULT_OWNER[d])!.name), sub: d === 'Faculty' ? 'Mentor' : d, value: t.filter((a) => a.status === 'Completed').length, of: Math.max(1, t.length), color: DEPT_COLOR[d] };
  });

  const bits = [
    newCount && `${newCount} new ${newCount === 1 ? 'request' : 'requests'}`,
    replies && `${replies} ${replies === 1 ? 'student' : 'students'} waiting for a reply`,
    weekCheckIns && `${weekCheckIns} ${weekCheckIns === 1 ? 'check-in' : 'check-ins'} this week`,
  ].filter(Boolean) as string[];
  const text = bits.length ? `You have ${bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits[bits.length - 1]}` : bits[0]}.` : 'Nothing needs you right now. Enjoy the quiet.';

  return (
    <>
      <PageTitle title="Dashboard" />
      <Banner title={`Welcome back, ${firstName(me.name)}!`} text={text} face={me}>
        <BannerButton onClick={() => go('students')}>See who needs you</BannerButton>
        <BannerButton onClick={s.simulateRequest}>Add a sample request</BannerButton>
      </Banner>

      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon={FolderOpen} value={active.length} label="Open cases" onClick={() => go('students')} />
        <Stat icon={Inbox} value={newCount} label="New requests" onClick={() => go('students')} />
        <Stat icon={CalendarDays} value={weekCheckIns} label="Check-ins soon" onClick={() => go('checkins')} />
        <Stat icon={AlertTriangle} value={late} label="Late tasks" tone={late ? 'alert' : undefined} onClick={() => go('students')} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <ChartCard
            title="What students need help with"
            right={`${active.length} students`}
            parts={parts}
            caption="Open cases by topic"
            center={
              <span>
                <span className="block text-[28px] font-semibold leading-none">{active.length}</span>
                <span className="text-xs text-muted">open</span>
              </span>
            }
          />
        </div>
        <div className="panel xl:col-span-2">
          <h2 className="mb-5 text-[15px]">How the team is doing</h2>
          <Legend parts={team} />
          <p className="mt-5 text-xs text-muted">Tasks done out of tasks given, across open cases.</p>
        </div>
      </div>

      <div className="panel mt-5">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-[15px]">Needs you today</h2>
          <button onClick={() => go('students')} className="text-xs font-medium text-gold-deep hover:underline">
            View all
          </button>
        </div>
        <ul className="-mx-3">
          {needs.slice(0, 4).map((c) => (
            <StudentRow key={c.id} c={c} onOpen={open} compact />
          ))}
          {needs.length === 0 && <li className="px-3 py-6 text-center text-muted">You’re all caught up.</li>}
        </ul>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Students list                                                       */
/* ------------------------------------------------------------------ */

type Filter = 'needs' | 'open' | 'closed';

export function StudentsPage({ open }: { open: Open }) {
  const s = useStore();
  const [filter, setFilter] = useState<Filter>('needs');
  const [q, setQ] = useState('');
  const mine = myCases(s.cases, s.user!.id);
  const lists: Record<Filter, SupportCase[]> = { needs: needsMe(mine), open: mine.filter((c) => c.status !== 'Closed'), closed: mine.filter((c) => c.status === 'Closed') };
  const rows = lists[filter]
    .filter((c) => !q || `${c.studentName} ${c.description}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (a.priority === 'Critical' ? -1 : 0) - (b.priority === 'Critical' ? -1 : 0) || b.updatedAt.localeCompare(a.updatedAt));

  return (
    <>
      <PageTitle
        title="Students"
        sub="Everyone you’re looking after."
        action={
          <button onClick={s.simulateRequest} className="btn-quiet">
            + Add a sample request
          </button>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-2xl bg-paper p-1" role="tablist">
          {(
            [
              ['needs', 'Needs you'],
              ['open', 'All open'],
              ['closed', 'Closed'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              role="tab"
              aria-selected={filter === k}
              onClick={() => setFilter(k)}
              className={cx('rounded-xl px-3.5 py-1.5 text-[13px] transition', filter === k ? 'bg-card font-semibold shadow-soft' : 'text-muted hover:text-ink')}
            >
              {label} <span className="text-muted">{lists[k].length}</span>
            </button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a student" aria-label="Find a student" className="input w-48 py-1.5" />
      </div>
      <ul className="panel -mx-0 mt-4 p-2">
        {rows.map((c) => (
          <StudentRow key={c.id} c={c} onOpen={open} />
        ))}
        {rows.length === 0 && <li className="py-12 text-center text-muted">{q ? 'No one matches that name.' : filter === 'needs' ? 'You’re all caught up.' : 'Nothing here yet.'}</li>}
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Check-ins                                                           */
/* ------------------------------------------------------------------ */

export function CheckInsPage({ open }: { open: Open }) {
  const s = useStore();
  const mine = myCases(s.cases, s.user!.id);
  const all = mine.flatMap((c) => c.followUps.map((f) => ({ f, c })));
  const coming = all.filter((x) => x.f.status === 'Scheduled').sort((a, b) => a.f.date.localeCompare(b.f.date));
  const past = all
    .filter((x) => x.f.status !== 'Scheduled')
    .sort((a, b) => b.f.date.localeCompare(a.f.date))
    .slice(0, 6);
  const Row = ({ f, c }: { f: FollowUp; c: SupportCase }) => (
    <li className="flex flex-wrap items-center gap-3.5 px-3 py-3">
      <DateTile iso={f.date} />
      <button onClick={() => open(c.id)} className="min-w-0 flex-1 text-left">
        <span className="block font-semibold hover:underline">{c.studentName}</span>
        <span className="block text-xs text-muted">
          {clock(f.date)} · {f.mode} {f.status === 'Completed' && f.outcome ? `· ${f.outcome}` : ''}
        </span>
      </button>
      {f.status === 'Scheduled' ? (
        <button className="btn-quiet" onClick={() => s.completeCheckIn(c.id, f.id)}>
          It happened
        </button>
      ) : (
        <span className="text-xs text-sage-deep">Done</span>
      )}
    </li>
  );
  return (
    <>
      <PageTitle title="Check-ins" sub="Every check-in you’ve booked, soonest first." />
      <Section title="Coming up" className="mt-0">
        <ul className="panel divide-y divide-line p-2">
          {coming.map((x) => (
            <Row key={x.f.id} {...x} />
          ))}
          {coming.length === 0 && <li className="py-8 text-center text-muted">Nothing booked. Open a student to book one.</li>}
        </ul>
      </Section>
      <Section title="Recently done">
        <ul className="panel divide-y divide-line p-2">
          {past.map((x) => (
            <Row key={x.f.id} {...x} />
          ))}
        </ul>
      </Section>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Messages                                                            */
/* ------------------------------------------------------------------ */

export function MessagesPage() {
  const s = useStore();
  const mine = myCases(s.cases, s.user!.id).filter((c) => c.status !== 'Closed' || lastMsg(c));
  const sorted = [...mine].sort((a, b) => (lastMsg(b)?.date ?? b.createdAt).localeCompare(lastMsg(a)?.date ?? a.createdAt));
  const [sel, setSel] = useState<string | null>(null);
  const c = sorted.find((x) => x.id === sel) ?? sorted[0];
  return (
    <>
      <PageTitle title="Messages" sub="Conversations with your students." />
      <div className="grid gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">
        <ul className="panel max-h-[calc(100vh-220px)] overflow-y-auto p-2">
          {sorted.map((x) => {
            const m = lastMsg(x);
            return (
              <li key={x.id}>
                <button onClick={() => setSel(x.id)} className={cx('flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition', x.id === c?.id ? 'bg-gold-soft' : 'hover:bg-paper')}>
                  <span className="relative">
                    <Face name={x.studentName} color={studentColor(x)} size={36} />
                    {waitingOnMe(x) && <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-[#4CAF50]" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold">{x.studentName}</span>
                    <span className="block truncate text-[11px] text-muted">{m ? m.detail : 'No messages yet'}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {c && (
          <div>
            <p className="mb-2 text-[13px] text-muted">
              With <b className="font-semibold text-ink">{c.studentName}</b> · {c.course}, {c.year.toLowerCase()}
            </p>
            <Thread key={c.id} c={c} otherName={c.studentName} placeholder={`Write to ${firstName(c.studentName)}…`} tall />
          </div>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Activity column                                                     */
/* ------------------------------------------------------------------ */

export function CoordAside({ go, open }: { go: Go; open: Open }) {
  const s = useStore();
  const mine = myCases(s.cases, s.user!.id);
  const coming = mine
    .flatMap((c) => c.followUps.filter((f) => f.status === 'Scheduled').map((f) => ({ f, c })))
    .sort((a, b) => a.f.date.localeCompare(b.f.date))
    .slice(0, 3);
  const msgs = mine
    .map((c) => ({ c, m: lastMsg(c) }))
    .filter((x) => x.m && x.m.actor === x.c.studentName)
    .sort((a, b) => b.m!.date.localeCompare(a.m!.date))
    .slice(0, 3);
  const team = mine
    .flatMap((c) => c.timeline.filter((e) => e.kind === 'action' && e.title.includes('finished')).map((e) => ({ e, c })))
    .sort((a, b) => b.e.date.localeCompare(a.e.date))
    .slice(0, 3);
  return (
    <>
      <h2 className="mb-6 text-xl">My activity</h2>
      <ActivityGroup title="Upcoming check-ins" onAll={() => go('checkins')} empty="Nothing booked.">
        {coming.map(({ f, c }) => (
          <ActivityCard key={f.id} lead={<DateTile iso={f.date} />} title={c.studentName} sub={`${clock(f.date)} · ${f.mode}`} onClick={() => open(c.id)} />
        ))}
      </ActivityGroup>
      <ActivityGroup title="New messages" onAll={() => go('messages')} empty="No one is waiting on you.">
        {msgs.map(({ c, m }) => (
          <ActivityCard key={m!.id} dot={waitingOnMe(c)} lead={<Face name={c.studentName} color={studentColor(c)} size={36} />} title={c.studentName} sub={m!.detail} onClick={() => go('messages')} />
        ))}
      </ActivityGroup>
      <ActivityGroup title="From the team" empty="Updates from departments show up here.">
        {team.map(({ e, c }) => {
          const u = USERS.find((x) => x.name === e.actor) ?? userById(DEPT_DEFAULT_OWNER[e.title.split(' ')[0] as Department]);
          return (
            <ActivityCard
              key={e.id}
              lead={u ? <Face name={u.name} color={u.color} size={36} /> : <Face name={e.title} size={36} />}
              title={`${u ? firstName(u.name) : e.title.split(' ')[0]} finished a step`}
              sub={`${c.studentName} · ${timeAgo(e.date)}`}
              onClick={() => open(c.id)}
            />
          );
        })}
      </ActivityGroup>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* One student                                                         */
/* ------------------------------------------------------------------ */

export function CaseView({ c, onBack }: { c: SupportCase; onBack: () => void }) {
  const s = useStore();
  const first = firstName(c.studentName);
  const t = tasksOf(c);
  const checks = closureChecks(c);
  const ready = checks.every((x) => x.ok);
  const closed = c.status === 'Closed';
  const [task, setTask] = useState('');
  const [dept, setDept] = useState<Department>(c.team.find((d) => d !== 'Coordinator') ?? 'Faculty');
  const [date, setDate] = useState(toInputDate(dayOffset(3)));
  const [mode, setMode] = useState<FollowUp['mode']>('In person');

  const history = useMemo(
    () =>
      c.timeline
        .filter((e) => e.kind !== 'message')
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 8),
    [c.timeline],
  );

  return (
    <div className="max-w-none">
      <button onClick={onBack} className="link text-[13px]">
        ← All students
      </button>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Face name={c.studentName} color={studentColor(c)} size={56} />
          <div>
            <h1 className="text-[26px] leading-tight">{c.studentName}</h1>
            <p className="text-[13px] text-muted">
              {c.course}, {c.year.toLowerCase()} · asked for help {shortDate(c.createdAt)} · prefers {c.contactMethod.toLowerCase()}
            </p>
          </div>
        </div>
        <label className="flex items-center gap-2 text-[13px] text-muted">
          Priority
          <select
            value={c.priority}
            onChange={(e) => s.setPriority(c.id, e.target.value as Priority)}
            disabled={closed}
            className={cx('rounded-xl border bg-card px-2.5 py-1.5 text-[13px]', c.priority === 'Critical' ? 'border-clay text-clay' : 'border-line')}
          >
            <option>Standard</option>
            <option>High</option>
            <option>Critical</option>
          </select>
        </label>
      </div>

      {c.priority === 'Critical' && !closed && (
        <p className="mt-5 animate-in rounded-2xl bg-clay-soft px-4 py-3 text-[13px] text-clay">
          <b className="font-semibold">Don’t wait for the weekly meeting.</b> Call the on-call counsellor today and check {first} is safe.
        </p>
      )}

      <blockquote className="mt-5 rounded-2xl border-l-4 border-gold bg-cream px-5 py-4 text-[15px] italic leading-relaxed">“{c.description}”</blockquote>
      {c.privateConversation && <p className="mt-2 text-xs text-muted">{first} would like to talk privately before anything is shared.</p>}

      <div className="mt-2 grid gap-x-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <Section title="Who’s helping">
            <div className="grid gap-2 sm:grid-cols-2">
              {DEPARTMENTS.map((d) => {
                const on = c.team.includes(d);
                const locked = on && c.actions.some((a) => a.department === d && a.status !== 'Not Started');
                const who = userById(DEPT_DEFAULT_OWNER[d])!;
                return (
                  <label
                    key={d}
                    className={cx('flex items-center gap-3 rounded-2xl border px-3 py-2.5 transition', on ? 'border-gold bg-gold-soft' : 'border-line bg-card', locked || closed ? 'cursor-default' : 'cursor-pointer hover:border-gold')}
                    title={locked ? 'Work has started, so this can’t be removed' : undefined}
                  >
                    <Face name={who.name} color={who.color} size={34} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold">{who.name}</span>
                      <span className="block text-[11px] text-muted">{d === 'Faculty' ? 'Faculty mentor' : d}</span>
                    </span>
                    <input type="checkbox" checked={on} disabled={locked || closed} onChange={() => s.toggleDept(c.id, d)} className="h-4 w-4 accent-[#C9A063]" aria-label={`${who.name} is helping`} />
                  </label>
                );
              })}
            </div>
          </Section>

          <Section title="The plan" aside={t.length ? `${t.filter((a) => a.status === 'Completed').length} of ${t.length} done` : undefined}>
            {t.length === 0 ? (
              <p className="panel text-muted">Tick someone above and their usual first steps will appear here. You can change them after.</p>
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card shadow-soft">
                {t.map((a) => {
                  const done = a.status === 'Completed';
                  const late = !done && daysFromToday(a.dueDate) < 0;
                  return (
                    <li key={a.id} className={cx('flex items-start gap-3 px-4 py-3', s.flash === a.id && 'animate-glow')}>
                      <button onClick={() => s.toggleTask(c.id, a.id)} disabled={closed} className="mt-0.5" aria-label={done ? `Mark “${a.description}” as not done` : `Mark “${a.description}” as done`}>
                        <Tick done={done} current={a.status === 'In Progress'} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className={done ? 'text-muted line-through decoration-muted/40' : ''}>{a.description}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                          <span className="h-2 w-2 rounded-full" style={{ background: DEPT_COLOR[a.department] }} />
                          {firstName(userById(a.owner)?.name ?? '')} ·{' '}
                          {done ? 'done' : late ? <span className="text-clay">{-daysFromToday(a.dueDate)} days late</span> : `due ${shortDate(a.dueDate)}`}
                          {a.status === 'In Progress' && ' · started'}
                        </p>
                      </div>
                      {a.status === 'Not Started' && !closed && (
                        <button onClick={() => s.removeTask(c.id, a.id)} className="text-xs text-muted hover:text-clay">
                          Remove
                        </button>
                      )}
                    </li>
                  );
                })}
                {!closed && (
                  <li className="px-4 py-3">
                    <form
                      className="flex flex-wrap gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!task.trim()) return;
                        s.addTask(c.id, dept, task.trim());
                        setTask('');
                      }}
                    >
                      <input value={task} onChange={(e) => setTask(e.target.value)} placeholder="Add something else…" aria-label="New task" className="min-w-0 flex-1 bg-transparent py-1.5 focus:outline-none" />
                      <select value={dept} onChange={(e) => setDept(e.target.value as Department)} aria-label="Who will do it" className="rounded-xl border border-line bg-card px-2 py-1.5 text-[13px]">
                        {DEPARTMENTS.map((d) => (
                          <option key={d} value={d}>
                            {firstName(userById(DEPT_DEFAULT_OWNER[d])!.name)}
                          </option>
                        ))}
                      </select>
                      <button className="btn-quiet" disabled={!task.trim()}>
                        Add
                      </button>
                    </form>
                  </li>
                )}
              </ul>
            )}
            {!c.planReady && t.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gold-soft px-4 py-3">
                <p className="text-[13px]">Nobody has seen this plan yet. When you share it, each person gets their part and {first} sees the whole thing.</p>
                <button className="btn" onClick={() => s.sharePlan(c.id)}>
                  Share the plan
                </button>
              </div>
            )}
          </Section>

          <Section title="Check-ins">
            <div className="panel">
              {c.followUps.length > 0 && (
                <ul className="mb-4 space-y-2.5">
                  {[...c.followUps]
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .map((f) => (
                      <li key={f.id} className="flex flex-wrap items-center justify-between gap-2">
                        <span className="flex items-center gap-3">
                          <DateTile iso={f.date} />
                          <span>
                            <span className="block text-[13px] font-medium">
                              {f.mode}, {clock(f.date)}
                            </span>
                            <span className="block text-xs text-muted">{f.status === 'Completed' ? f.outcome ?? 'Done' : 'Booked'}</span>
                          </span>
                        </span>
                        {f.status === 'Scheduled' && !closed && (
                          <button className="btn-quiet" onClick={() => s.completeCheckIn(c.id, f.id)}>
                            It happened
                          </button>
                        )}
                      </li>
                    ))}
                </ul>
              )}
              {!closed && (
                <form
                  className="flex flex-wrap items-center gap-2 text-[13px]"
                  onSubmit={(e) => {
                    e.preventDefault();
                    s.scheduleCheckIn(c.id, fromInputDate(date, 14), mode);
                  }}
                >
                  <span className="text-muted">Book one for</span>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Check-in date" className="rounded-xl border border-line bg-card px-2 py-1.5" />
                  <select value={mode} onChange={(e) => setMode(e.target.value as FollowUp['mode'])} aria-label="How" className="rounded-xl border border-line bg-card px-2 py-1.5">
                    {(['In person', 'Phone call', 'Video call', 'Email check-in'] as const).map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                  <button className="btn-quiet">Book</button>
                </form>
              )}
            </div>
          </Section>

          <Section title={closed ? 'Closed' : 'Before you close this'}>
            <div className="panel">
              {c.feedback && (
                <p className="mb-4 rounded-xl bg-cream px-4 py-3">
                  <span className="text-xs text-muted">{first} said the support was helping: </span>
                  <b className="font-semibold">{c.feedback.supportReceived === 'Yes' ? 'yes' : c.feedback.supportReceived === 'Partly' ? 'a bit' : 'not really'}</b>
                  {(c.feedback.comments || c.feedback.unresolved) && <span className="mt-1 block italic">“{c.feedback.comments || c.feedback.unresolved}”</span>}
                </p>
              )}
              <ul className="space-y-2">
                {checks.map((x) => (
                  <li key={x.label} className="flex items-center gap-3">
                    <Tick done={x.ok} />
                    <span className={x.ok ? '' : 'text-muted'}>
                      {x.label === 'Student feedback in' ? `${first} has said how it went` : x.label === 'Check-in held' ? `You’ve checked in with ${first}` : 'Everything on the plan is done'}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-5">
                {closed ? (
                  <button className="btn-quiet" onClick={() => s.reopen(c.id)}>
                    Reopen
                  </button>
                ) : (
                  <>
                    <button className="btn" disabled={!ready} onClick={() => s.closeCase(c.id)}>
                      Close {first}’s case
                    </button>
                    {!ready && <p className="mt-2 text-xs text-muted">You can close this once all three are ticked.</p>}
                  </>
                )}
              </div>
            </div>
          </Section>
        </div>

        <div>
          <Section title={`Messages with ${first}`}>
            <Thread c={c} otherName={c.studentName} placeholder={`Write to ${first}…`} />
          </Section>
          <Section title="What’s happened">
            <ul className="panel space-y-2.5 text-[13px]">
              {history.map((e) => (
                <li key={e.id} className="flex gap-3">
                  <span className="w-12 shrink-0 text-muted">{shortDate(e.date)}</span>
                  <span>
                    {staffWords(e.title, first)}
                    {e.visibility === 'staff' && <span className="text-muted"> (staff only)</span>}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
