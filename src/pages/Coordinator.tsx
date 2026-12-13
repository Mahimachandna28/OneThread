import { useMemo, useState } from 'react';
import { closureChecks, tasksOf, useStore } from '../store/AppStore';
import { DEPARTMENTS, DEPT_DEFAULT_OWNER, userById } from '../data/users';
import type { Department, FollowUp, Priority, SupportCase } from '../types';
import { cx, daysFromToday, fromInputDate, nextFollowUp, relDay, timeAgo, toInputDate, dayOffset } from '../lib/utils';
import { Face, Footer, Section, Thread, Tick, firstName } from '../components/bits';

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const lastMsg = (c: SupportCase) =>
  c.timeline.filter((e) => e.kind === 'message').sort((a, b) => b.date.localeCompare(a.date))[0];
const waitingOnMe = (c: SupportCase) => {
  const m = lastMsg(c);
  return !!m && m.actor === c.studentName && c.status !== 'Closed';
};
const overdue = (c: SupportCase) => tasksOf(c).some((a) => a.status !== 'Completed' && daysFromToday(a.dueDate) < 0);
const checkInDue = (c: SupportCase) => {
  const f = nextFollowUp(c);
  return !!f && daysFromToday(f.date) <= 0;
};

/** One short line saying where a case is, and whether it needs attention. */
function statusLine(c: SupportCase): { text: string; tone?: 'alert' | 'attn' } {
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

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

type Filter = 'needs' | 'open' | 'closed';

export function Coordinator() {
  const s = useStore();
  const me = s.user!;
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('needs');
  const [q, setQ] = useState('');

  const mine = s.cases.filter((c) => c.coordinator === me.id);
  const needs = mine.filter((c) => c.status !== 'Closed' && statusLine(c).tone);
  const lists: Record<Filter, SupportCase[]> = {
    needs,
    open: mine.filter((c) => c.status !== 'Closed'),
    closed: mine.filter((c) => c.status === 'Closed'),
  };
  const rows = lists[filter]
    .filter((c) => !q || `${c.studentName} ${c.description}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (a.priority === 'Critical' ? -1 : 0) - (b.priority === 'Critical' ? -1 : 0) || b.updatedAt.localeCompare(a.updatedAt));

  const current = open ? s.cases.find((c) => c.id === open) : null;
  if (current) return <CaseView c={current} onBack={() => setOpen(null)} />;

  const newCount = mine.filter((c) => c.status === 'New').length;
  const replies = mine.filter(waitingOnMe).length;
  const checkIns = mine.filter((c) => {
    const f = nextFollowUp(c);
    return f && daysFromToday(f.date) <= 7;
  }).length;
  const bits = [
    newCount && `${newCount} new ${newCount === 1 ? 'request' : 'requests'}`,
    replies && `${replies} ${replies === 1 ? 'student' : 'students'} waiting for a reply`,
    checkIns && `${checkIns} ${checkIns === 1 ? 'check-in' : 'check-ins'} this week`,
  ].filter(Boolean) as string[];

  return (
    <div className="mx-auto max-w-3xl px-5 pt-10">
      <h1 className="text-[32px] leading-tight">
        {greeting()}, {firstName(me.name)}.
      </h1>
      <p className="mt-2 text-[17px] text-muted">
        {bits.length ? `You have ${bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits[bits.length - 1]}` : bits[0]}.` : 'Nothing needs you right now. Enjoy the quiet.'}
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b border-line">
        <div className="flex gap-6" role="tablist">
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
              className={cx('-mb-px border-b-2 pb-2.5 text-sm transition', filter === k ? 'border-sage font-medium text-ink' : 'border-transparent text-muted hover:text-ink')}
            >
              {label} <span className="text-muted">{lists[k].length}</span>
            </button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a student" aria-label="Find a student" className="mb-2 w-44 rounded-md border border-line bg-white px-3 py-1.5 text-sm focus:border-sage focus:outline-none" />
      </div>

      <ul className="mt-2">
        {rows.map((c) => {
          const st = statusLine(c);
          return (
            <li key={c.id} className={cx('-mx-3 rounded-lg', s.flash === c.id && 'animate-glow')}>
              <button onClick={() => setOpen(c.id)} className="flex w-full gap-3.5 rounded-lg px-3 py-4 text-left transition hover:bg-white">
                <Face name={c.studentName} size={38} color={c.priority === 'Critical' ? '#A8432A' : '#8A8378'} />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-medium">{c.studentName}</span>
                    <span className={cx('text-sm', st.tone === 'alert' ? 'font-medium text-clay' : st.tone === 'attn' ? 'text-sage-deep' : 'text-muted')}>
                      {st.tone === 'attn' && <span className="mr-1.5 inline-block h-1.5 w-1.5 -translate-y-px rounded-full bg-sage align-middle" />}
                      {st.text}
                    </span>
                  </span>
                  <span className="mt-0.5 line-clamp-1 text-sm text-muted">“{c.description}”</span>
                  <span className="mt-0.5 block text-xs text-muted/80">
                    {c.course}, {c.year.toLowerCase()} · updated {timeAgo(c.updatedAt)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        {rows.length === 0 && <li className="py-12 text-center text-muted">{q ? 'No one matches that name.' : filter === 'needs' ? 'You’re all caught up.' : 'Nothing here yet.'}</li>}
      </ul>

      <p className="mt-6 text-sm text-muted">
        Showing your students only.{' '}
        <button onClick={s.simulateRequest} className="link">
          Add a sample request
        </button>{' '}
        to see a new one come in.
      </p>
      <Footer />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function CaseView({ c, onBack }: { c: SupportCase; onBack: () => void }) {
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
    <div className="mx-auto max-w-5xl px-5 pt-8">
      <button onClick={onBack} className="link text-sm">
        ← All students
      </button>

      <div className="mt-5 grid gap-x-12 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-[32px] leading-tight">{c.studentName}</h1>
              <p className="mt-1 text-muted">
                {c.course}, {c.year.toLowerCase()} · asked for help {shortDate(c.createdAt)} · prefers {c.contactMethod.toLowerCase()}
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm text-muted">
              Priority
              <select
                value={c.priority}
                onChange={(e) => s.setPriority(c.id, e.target.value as Priority)}
                disabled={closed}
                className={cx('rounded-md border bg-white px-2.5 py-1.5 text-sm', c.priority === 'Critical' ? 'border-clay text-clay' : 'border-line text-ink')}
              >
                <option>Standard</option>
                <option>High</option>
                <option>Critical</option>
              </select>
            </label>
          </div>

          {c.priority === 'Critical' && !closed && (
            <p className="mt-5 animate-in rounded-md bg-clay-soft px-4 py-3 text-sm text-clay">
              <b className="font-medium">Don’t wait for the weekly meeting.</b> Call the on-call counsellor today and check {first} is safe.
            </p>
          )}

          <blockquote className="mt-6 border-l-2 border-sage pl-5 font-serif text-[19px] italic leading-relaxed text-ink/90">“{c.description}”</blockquote>
          {c.privateConversation && <p className="mt-3 text-sm text-muted">{first} would like to talk privately before anything is shared.</p>}

          <Section title="Who’s helping">
            <div className="grid gap-1 sm:grid-cols-2">
              {DEPARTMENTS.map((d) => {
                const on = c.team.includes(d);
                const locked = on && c.actions.some((a) => a.department === d && a.status !== 'Not Started');
                const who = userById(DEPT_DEFAULT_OWNER[d])!;
                return (
                  <label key={d} className={cx('-mx-2 flex items-center gap-3 rounded-md px-2 py-2', locked || closed ? 'cursor-default' : 'cursor-pointer hover:bg-white')} title={locked ? 'Work has started, so this can’t be removed' : undefined}>
                    <input type="checkbox" checked={on} disabled={locked || closed} onChange={() => s.toggleDept(c.id, d)} className="h-4 w-4 accent-sage" />
                    <span>
                      {who.name}
                      <span className="block text-sm text-muted">{d === 'Faculty' ? 'Faculty mentor' : d}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </Section>

          <Section title="The plan" aside={t.length ? `${t.filter((a) => a.status === 'Completed').length} of ${t.length} done` : undefined}>
            {t.length === 0 ? (
              <p className="text-muted">Tick someone above and their usual first steps will appear here. You can change them after.</p>
            ) : (
              <ul className="divide-y divide-line rounded-lg border border-line bg-white">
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
                        <p className="text-sm text-muted">
                          {firstName(userById(a.owner)?.name ?? '')} ·{' '}
                          {done ? 'done' : late ? <span className="text-clay">{-daysFromToday(a.dueDate)} days late</span> : `due ${shortDate(a.dueDate)}`}
                          {a.status === 'In Progress' && ' · started'}
                        </p>
                      </div>
                      {a.status === 'Not Started' && !closed && (
                        <button onClick={() => s.removeTask(c.id, a.id)} className="text-sm text-muted hover:text-clay">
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
                      <input value={task} onChange={(e) => setTask(e.target.value)} placeholder="Add something else…" aria-label="New task" className="min-w-0 flex-1 py-1.5 focus:outline-none" />
                      <select value={dept} onChange={(e) => setDept(e.target.value as Department)} aria-label="Who will do it" className="rounded-md border border-line bg-white px-2 py-1.5 text-sm">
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
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-sage-soft px-4 py-3">
                <p className="text-sm text-sage-deep">Nobody has seen this plan yet. When you share it, each person gets their part and {first} sees the whole thing.</p>
                <button className="btn" onClick={() => s.sharePlan(c.id)}>
                  Share the plan
                </button>
              </div>
            )}
          </Section>

          <Section title="Check-ins">
            {c.followUps.length > 0 && (
              <ul className="mb-4 space-y-2">
                {[...c.followUps]
                  .sort((a, b) => a.date.localeCompare(b.date))
                  .map((f) => (
                    <li key={f.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-3">
                        <Tick done={f.status === 'Completed'} />
                        <span>
                          {new Date(f.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}, {f.mode.toLowerCase()}
                          {f.outcome && f.status === 'Completed' && <span className="block text-sm text-muted">{f.outcome}</span>}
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
                className="flex flex-wrap items-center gap-2 text-sm"
                onSubmit={(e) => {
                  e.preventDefault();
                  s.scheduleCheckIn(c.id, fromInputDate(date, 14), mode);
                }}
              >
                <span className="text-muted">Book one for</span>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Check-in date" className="rounded-md border border-line bg-white px-2 py-1.5" />
                <select value={mode} onChange={(e) => setMode(e.target.value as FollowUp['mode'])} aria-label="How" className="rounded-md border border-line bg-white px-2 py-1.5">
                  {(['In person', 'Phone call', 'Video call', 'Email check-in'] as const).map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
                <button className="btn-quiet">Book</button>
              </form>
            )}
          </Section>

          <Section title={closed ? 'Closed' : 'Before you close this'}>
            {c.feedback && (
              <p className="mb-4 rounded-lg border border-line bg-white px-4 py-3">
                <span className="text-sm text-muted">{first} said the support was helping: </span>
                <b className="font-medium">{c.feedback.supportReceived === 'Yes' ? 'yes' : c.feedback.supportReceived === 'Partly' ? 'a bit' : 'not really'}</b>
                {(c.feedback.comments || c.feedback.unresolved) && <span className="mt-1 block font-serif italic">“{c.feedback.comments || c.feedback.unresolved}”</span>}
              </p>
            )}
            <ul className="space-y-2">
              {checks.map((x) => (
                <li key={x.label} className="flex items-center gap-3">
                  <Tick done={x.ok} />
                  <span className={x.ok ? '' : 'text-muted'}>{x.label === 'Student feedback in' ? `${first} has said how it went` : x.label === 'Check-in held' ? `You’ve checked in with ${first}` : 'Everything on the plan is done'}</span>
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
                  {!ready && <p className="mt-2 text-sm text-muted">You can close this once all three are ticked.</p>}
                </>
              )}
            </div>
          </Section>
        </div>

        <aside className="mt-10 lg:mt-0">
          <div className="lg:sticky lg:top-20">
            <h2 className="mb-3 text-xl">Messages with {first}</h2>
            <Thread c={c} otherName={c.studentName} placeholder={`Write to ${first}…`} />
            <h2 className="mb-2 mt-8 text-xl">What’s happened</h2>
            <ul className="space-y-2.5 text-sm">
              {history.map((e) => (
                <li key={e.id} className="flex gap-3">
                  <span className="w-14 shrink-0 text-muted">{shortDate(e.date)}</span>
                  <span>
                    {staffWords(e.title, first)}
                    {e.visibility === 'staff' && <span className="text-muted"> (staff only)</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
      <Footer />
    </div>
  );
}
