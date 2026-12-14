import { useState } from 'react';
import { CalendarDays, ListChecks, MessageCircle, Users } from 'lucide-react';
import { tasksOf, useStore, type NewRequest } from '../store/AppStore';
import { CATEGORIES, USERS, userById } from '../data/users';
import type { Category, SupportCase } from '../types';
import { cx, nextFollowUp } from '../lib/utils';
import { Face, Mark, Section, Thread, Tick, clock, firstName, longDate, shortDate } from '../components/bits';
import { ActivityCard, ActivityGroup, Banner, BannerButton, ChartCard, DEPT_COLOR, DateTile, PageTitle, Stat } from '../components/dash';
import { SHORT } from './short';

type Go = (page: string) => void;

const joinNames = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const helpers = (c: SupportCase) => Array.from(new Set(tasksOf(c).map((a) => firstName(userById(a.owner)?.name ?? ''))));
const coordOf = (c: SupportCase) => userById(c.coordinator)?.name ?? 'Ananya Mehta';

export function summary(c: SupportCase, coord: string) {
  const t = tasksOf(c);
  const done = t.filter((a) => a.status === 'Completed').length;
  const fu = nextFollowUp(c);
  if (c.status === 'Closed') return 'This one is all wrapped up. If anything comes up again, just ask.';
  if (c.status === 'Awaiting Review') return `Thanks for telling us how it went. ${coord} will go over everything with you before closing.`;
  if (c.status === 'New') return `${coord} has your message and will be in touch soon. You don’t need to do anything else.`;
  if (!c.planReady) return `${coord} is talking to the right people and putting a plan together.`;
  if (fu && done === t.length) return `Everything on your plan is done. Next, a check-in with ${coord} on ${longDate(fu.date)}.`;
  const h = helpers(c);
  return `${joinNames(h)} ${h.length > 1 ? 'are' : 'is'} working on your plan. ${done} of ${t.length} things are done so far.`;
}

function steps(c: SupportCase) {
  const coord = firstName(coordOf(c));
  const fu = nextFollowUp(c);
  const fuDone = c.followUps.find((f) => f.status === 'Completed');
  const ev = (k: string) => c.timeline.find((e) => e.kind === k)?.date;
  const list = [
    { text: 'You told us what’s going on', done: true, date: c.createdAt as string | undefined, note: undefined as string | undefined },
    { text: `${coord} read it and talked it through with you`, done: c.assessed, date: ev('assessed'), note: undefined },
    { text: c.planReady ? `A plan was agreed with ${joinNames(helpers(c))}` : 'A plan with the people who can help', done: c.planReady, date: ev('plan'), note: undefined },
    {
      text: fu && !fuDone ? `Check-in with ${coord}, ${longDate(fu.date)}` : `A check-in with ${coord} to see how it’s going`,
      done: !!fuDone,
      date: fuDone?.date,
      note: fu && !fuDone ? fu.mode : undefined,
    },
    { text: 'Closed, once you’re okay', done: c.status === 'Closed', date: c.closure?.date, note: undefined },
  ];
  return { list, current: list.findIndex((x) => !x.done) };
}

function Steps({ c }: { c: SupportCase }) {
  const { list, current } = steps(c);
  return (
    <ol>
      {list.map((st, i) => (
        <li key={i} className="relative flex gap-3.5 pb-4 last:pb-0">
          {i < list.length - 1 && <span className={cx('absolute left-[9px] top-6 h-[calc(100%-20px)] w-px', st.done ? 'bg-sage' : 'bg-line')} />}
          <Tick done={st.done} current={i === current} />
          <div className="-mt-0.5">
            <p className={cx('text-[13px]', st.done ? 'text-ink' : i === current ? 'font-semibold text-ink' : 'text-muted')}>{st.text}</p>
            {st.done && st.date ? <p className="text-xs text-muted">{shortDate(st.date)}</p> : st.note ? <p className="text-xs text-muted">{st.note}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ */

export function StudentHome({ c, go }: { c?: SupportCase; go: Go }) {
  const s = useStore();
  const me = s.user!;
  if (!c)
    return (
      <>
        <PageTitle title="Dashboard" />
        <Banner title={`Welcome, ${firstName(me.name)}!`} text="Tell us what’s going on, once. Ananya will bring the right people together for you." face={me}>
          <BannerButton onClick={() => go('ask')}>Ask for help</BannerButton>
        </Banner>
      </>
    );
  const coordName = coordOf(c);
  const coord = firstName(coordName);
  const t = tasksOf(c);
  const done = t.filter((a) => a.status === 'Completed').length;
  const pct = t.length ? Math.round((done / t.length) * 100) : 0;
  const fu = nextFollowUp(c);
  const msgs = c.timeline.filter((e) => e.kind === 'message').length;
  const people = Array.from(new Set(t.map((a) => a.owner)));
  const parts = people.map((id) => {
    const mine = t.filter((a) => a.owner === id);
    const u = userById(id)!;
    return { label: firstName(u.name), sub: mine[0].department === 'Faculty' ? 'Mentor' : mine[0].department, value: mine.length, of: mine.length, color: DEPT_COLOR[mine[0].department] };
  });
  const legend = parts.map((p) => ({ ...p, value: t.filter((a) => a.owner === people[parts.indexOf(p)] && a.status === 'Completed').length }));
  const askFeedback = !c.feedback && c.status !== 'Closed' && c.followUps.length > 0;

  return (
    <>
      <PageTitle title="Dashboard" />
      <Banner title={`Welcome back, ${firstName(me.name)}!`} text={summary(c, coord)} face={me}>
        <BannerButton onClick={() => go('messages')}>Message {coord}</BannerButton>
        <BannerButton onClick={() => go('tickets')}>Raise a ticket</BannerButton>
        <BannerButton onClick={() => go('ask')}>Ask for help</BannerButton>
      </Banner>

      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon={ListChecks} value={done} label={`of ${t.length} done`} onClick={() => go('support')} />
        <Stat icon={Users} value={people.length} label="Helping you" onClick={() => go('support')} />
        <Stat icon={CalendarDays} value={fu ? shortDate(fu.date) : '—'} label="Next check-in" />
        <Stat icon={MessageCircle} value={msgs} label="Messages" onClick={() => go('messages')} />
      </div>

      {askFeedback && <FeedbackAsk key={c.id} c={c} coord={coord} />}

      <div className="mt-5 grid gap-5 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <ChartCard
            title="Your plan"
            right={`${pct}% done`}
            parts={parts}
            legend={legend}
            caption={`Your plan is ${pct}% done`}
            center={
              <span>
                <span className="block text-[28px] font-semibold leading-none">{pct}%</span>
                <span className="text-xs text-muted">done</span>
              </span>
            }
          />
        </div>
        <div className="panel xl:col-span-2">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-[15px]">Where things are</h2>
            <button onClick={() => go('support')} className="text-xs font-medium text-gold-deep hover:underline">
              Details
            </button>
          </div>
          <Steps c={c} />
        </div>
      </div>
    </>
  );
}

export function StudentSupport({ c, mine, pick }: { c: SupportCase; mine: SupportCase[]; pick: (id: string) => void }) {
  const t = tasksOf(c);
  return (
    <>
      <PageTitle title="My support" sub={summary(c, firstName(coordOf(c)))} />
      {mine.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {mine.map((x) => (
            <button key={x.id} onClick={() => pick(x.id)} className={cx('rounded-xl border px-3 py-1.5 text-xs transition', x.id === c.id ? 'border-gold bg-gold-soft font-semibold' : 'border-line bg-card text-muted hover:border-gold')}>
              {x.categories.filter((k) => k !== 'Multiple or interconnected issues').map((k) => SHORT[k]).join(', ') || 'Other'} · {shortDate(x.createdAt)}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <Section title="Your plan" aside={t.length ? `${t.filter((a) => a.status === 'Completed').length} of ${t.length} done` : undefined}>
          {!c.planReady || t.length === 0 ? (
            <p className="panel text-muted">Your plan will show up here once {firstName(coordOf(c))} has talked to the right people.</p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card shadow-soft">
              {t.map((a) => (
                <li key={a.id} className="flex gap-3.5 px-4 py-3.5">
                  <span className="mt-0.5">
                    <Tick done={a.status === 'Completed'} current={a.status === 'In Progress'} />
                  </span>
                  <div className="min-w-0">
                    <p className={a.status === 'Completed' ? 'text-muted' : ''}>{a.studentFacing}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                      <span className="h-2 w-2 rounded-full" style={{ background: DEPT_COLOR[a.department] }} />
                      {userById(a.owner)?.name}
                      {a.department === 'Counselling' && ', private'}
                      {' · '}
                      {a.status === 'Completed' ? `done ${shortDate(a.completedAt ?? a.updatedAt)}` : a.status === 'In Progress' ? 'working on it' : 'starting soon'}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Where things are">
          <div className="panel">
            <Steps c={c} />
          </div>
        </Section>
      </div>
      <Safety />
    </>
  );
}

export function StudentMessages({ c }: { c: SupportCase }) {
  const coordName = coordOf(c);
  return (
    <>
      <PageTitle title="Messages" sub={`Talk to ${firstName(coordName)} about anything. She usually replies the same day.`} />
      <Thread c={c} otherName={coordName} placeholder={`Write to ${firstName(coordName)}…`} tall />
      <Safety />
    </>
  );
}

const Safety = () => (
  <p className="mt-8 rounded-2xl border border-line bg-cream px-4 py-3 text-xs text-muted">
    If you feel unsafe right now, call <b className="font-semibold text-ink">112</b>. For someone to talk to at any hour, Tele-MANAS is free on{' '}
    <b className="font-semibold text-ink">14416</b>.
  </p>
);

export function StudentAside({ c, go }: { c?: SupportCase; go: Go }) {
  if (!c)
    return (
      <>
        <h2 className="mb-6 text-xl">My activity</h2>
        <ActivityGroup title="Coming up" empty="Nothing yet. Once you ask for help, your check-ins show up here.">{null}</ActivityGroup>
      </>
    );
  const coordName = coordOf(c);
  const coordUser = userById(c.coordinator);
  const fus = c.followUps.filter((f) => f.status === 'Scheduled').sort((a, b) => a.date.localeCompare(b.date));
  const due = tasksOf(c)
    .filter((a) => a.status !== 'Completed' && c.planReady)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, Math.max(0, 3 - fus.length));
  const msgs = c.timeline
    .filter((e) => e.kind === 'message' && e.actor !== c.studentName)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);
  const updates = c.timeline
    .filter((e) => e.visibility === 'student' && e.kind !== 'message' && e.actor !== c.studentName)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);
  return (
    <>
      <h2 className="mb-6 text-xl">My activity</h2>
      <ActivityGroup title="Coming up" onAll={() => go('support')} empty="Nothing booked yet.">
        {fus.map((f) => (
          <ActivityCard key={f.id} lead={<DateTile iso={f.date} />} title={`Check-in with ${firstName(coordName)}`} sub={`${clock(f.date)} · ${f.mode}`} />
        ))}
        {due.map((a) => (
          <ActivityCard key={a.id} lead={<DateTile iso={a.dueDate} />} title={a.description} sub={userById(a.owner)?.name} />
        ))}
      </ActivityGroup>
      <ActivityGroup title={`From ${firstName(coordName)}`} onAll={() => go('messages')} empty="No messages yet.">
        {msgs.map((m, i) => (
          <ActivityCard key={m.id} dot={i === 0} lead={<Face name={m.actor} color={coordUser?.color} size={36} />} title={firstName(m.actor)} sub={m.detail} onClick={() => go('messages')} />
        ))}
      </ActivityGroup>
      <ActivityGroup title="Latest updates" empty="Updates will show up here.">
        {updates.map((e) => {
          const u = USERS.find((x) => x.name === e.actor);
          return <ActivityCard key={e.id} lead={u ? <Face name={u.name} color={u.color} size={36} /> : <Mark size={36} />} title={e.title} sub={shortDate(e.date) + ' · ' + e.detail} />;
        })}
      </ActivityGroup>
    </>
  );
}

/* ------------------------------------------------------------------ */

function FeedbackAsk({ c, coord }: { c: SupportCase; coord: string }) {
  const s = useStore();
  const [v, setV] = useState<'No' | 'Partly' | 'Yes' | null>(null);
  const [text, setText] = useState('');
  const opts = [
    { v: 'No' as const, label: 'Not really', n: 2 },
    { v: 'Partly' as const, label: 'A bit', n: 3 },
    { v: 'Yes' as const, label: 'Yes, it’s helping', n: 5 },
  ];
  return (
    <div className="mt-5 animate-in rounded-2xl border border-gold/50 bg-gold-soft px-5 py-4">
      <p className="text-[15px] font-semibold">Is the support helping?</p>
      <p className="text-xs text-muted">{coord} won’t close anything until you’ve told her.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {opts.map((o) => (
          <button
            key={o.v}
            onClick={() => setV(o.v)}
            className={cx('rounded-xl border px-3.5 py-1.5 text-[13px] transition', v === o.v ? 'border-gold-deep bg-gold-deep font-medium text-card' : 'border-line bg-card hover:border-gold')}
          >
            {o.label}
          </button>
        ))}
      </div>
      {v && (
        <div className="mt-3 animate-in">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className="input" placeholder={v === 'Yes' ? 'Anything you’d like to add? (optional)' : 'What’s still not right? (optional)'} />
          <button
            className="btn mt-2"
            onClick={() => {
              const n = opts.find((o) => o.v === v)!.n;
              s.submitFeedback(c.id, { supportReceived: v, feltHeard: n, processClear: n, unresolved: v === 'Yes' ? '' : text, comments: v === 'Yes' ? text : '' });
            }}
          >
            Send to {coord}
          </button>
        </div>
      )}
    </div>
  );
}

const EXAMPLE =
  'Since my dad got sick I’ve been working at our shop in the evenings. I’m missing classes, I’m worried about next term’s fees, and I’m not sleeping well.';

const URGENCY: { v: NewRequest['urgency']; label: string }[] = [
  { v: 'Not urgent', label: 'No rush' },
  { v: 'Soon (this week)', label: 'This week' },
  { v: 'Urgent (today)', label: 'Today, it’s urgent' },
];

export function AskForm({ first, onSent }: { first: boolean; onSent: (id: string) => void }) {
  const s = useStore();
  const [text, setText] = useState('');
  const [cats, setCats] = useState<Category[]>([]);
  const [urgency, setUrgency] = useState<NewRequest['urgency']>('Soon (this week)');
  const [contact, setContact] = useState<NewRequest['contactMethod']>('Phone');
  const [priv, setPriv] = useState(false);
  const [ok, setOk] = useState(false);
  const can = text.trim().length > 10 && ok;
  const toggle = (k: Category) => setCats((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]));

  return (
    <>
      <PageTitle title={first ? 'Ask for help' : 'Ask for help with something else'} sub="Write it however it comes out. Only Ananya reads this first, and you’ll only ever need to say it once." />
      <div className="panel max-w-2xl">
        <p className="label">What’s going on?</p>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className="input leading-relaxed" placeholder="For example: I’ve been missing classes because…" aria-label="What’s going on" />
        {!text && (
          <button
            onClick={() => {
              setText(EXAMPLE);
              setCats(['Academic difficulties', 'Financial assistance', 'Emotional wellbeing']);
              setPriv(true);
            }}
            className="link mt-2 text-xs"
          >
            Not sure what to write? Use an example
          </button>
        )}

        <p className="label mt-6">What’s it about? Pick any that fit</p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.filter((k) => k !== 'Multiple or interconnected issues').map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => toggle(k)}
              aria-pressed={cats.includes(k)}
              className={cx('rounded-xl border px-3 py-1.5 text-[13px] transition', cats.includes(k) ? 'border-gold bg-gold-soft font-medium' : 'border-line bg-card hover:border-gold')}
            >
              {SHORT[k]}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div role="radiogroup" aria-label="How soon do you need help?">
            <p className="label">How soon do you need help?</p>
            <div className="space-y-1.5">
              {URGENCY.map((u) => (
                <label key={u.v} className="flex cursor-pointer items-center gap-2.5">
                  <input type="radio" name="urgency" checked={urgency === u.v} onChange={() => setUrgency(u.v)} className="accent-[#C9A063]" />
                  {u.label}
                </label>
              ))}
            </div>
          </div>
          <label className="block">
            <span className="label block">Best way to reach you</span>
            <select value={contact} onChange={(e) => setContact(e.target.value as NewRequest['contactMethod'])} className="input">
              {(['Phone', 'Email', 'In person', 'Video call'] as const).map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        </div>

        {urgency === 'Urgent (today)' && <p className="mt-5 animate-in rounded-xl bg-clay-soft px-4 py-3 text-[13px] text-clay">If you’re in danger right now, please call 112. Otherwise Ananya will see this today.</p>}

        <div className="mt-6 space-y-3 border-t border-line pt-5">
          <label className="flex cursor-pointer gap-3">
            <input type="checkbox" checked={priv} onChange={(e) => setPriv(e.target.checked)} className="mt-1 accent-[#C9A063]" />
            <span>I’d like to talk to someone privately before anything is shared</span>
          </label>
          <label className="flex cursor-pointer gap-3">
            <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-1 accent-[#C9A063]" />
            <span>
              It’s okay for Ananya to tell the people helping me what they need to know, and nothing more.
              <span className="block text-xs text-muted">Counselling conversations always stay private.</span>
            </span>
          </label>
        </div>

        <button
          className="btn mt-6 px-6 py-2.5"
          disabled={!can}
          onClick={() => {
            const categories: Category[] = cats.length > 1 ? ['Multiple or interconnected issues', ...cats] : cats.length ? cats : ['Other'];
            const id = s.submitRequest({ categories, description: text.trim(), urgency, contactMethod: contact, privateConversation: priv });
            s.coordinatorSays(id, `Hi ${firstName(s.user!.name)}, I’ve read your message. Thank you for telling me. I’ll ${contact === 'Phone' ? 'call you' : 'get in touch'} tomorrow morning so we can talk it through.`);
            s.toast('Sent. Ananya has it now.');
            onSent(id);
          }}
        >
          Send to Ananya
        </button>
        {!ok && text.trim().length > 10 && <p className="mt-2 text-xs text-muted">Tick the second box so Ananya can bring in the right people.</p>}
      </div>
    </>
  );
}
