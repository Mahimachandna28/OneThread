import { useState } from 'react';
import { tasksOf, useStore, type NewRequest } from '../store/AppStore';
import { CATEGORIES, userById } from '../data/users';
import type { Category, SupportCase } from '../types';
import { cx, nextFollowUp } from '../lib/utils';
import { Footer, Section, Thread, Tick, firstName } from '../components/bits';
import { SHORT } from './short';

const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const joinNames = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const helpers = (c: SupportCase) => Array.from(new Set(tasksOf(c).map((a) => firstName(userById(a.owner)?.name ?? ''))));

function summary(c: SupportCase, coord: string) {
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

export function Student() {
  const s = useStore();
  const me = s.user!;
  const mine = s.cases.filter((c) => c.studentName === me.name).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const [pick, setPick] = useState<string | null>(null);
  const [asking, setAsking] = useState(mine.length === 0);
  const c = mine.find((x) => x.id === pick) ?? mine[0];

  if (asking || !c)
    return (
      <AskForm
        first={mine.length === 0}
        onCancel={mine.length ? () => setAsking(false) : undefined}
        onSent={(id) => {
          setPick(id);
          setAsking(false);
          window.scrollTo({ top: 0 });
        }}
      />
    );

  const coordName = userById(c.coordinator)?.name ?? 'Ananya Mehta';
  const coord = firstName(coordName);
  const t = tasksOf(c);
  const fu = nextFollowUp(c);
  const fuDone = c.followUps.find((f) => f.status === 'Completed');
  const ev = (k: string) => c.timeline.find((e) => e.kind === k)?.date;
  const steps = [
    { text: 'You told us what’s going on', done: true, date: c.createdAt },
    { text: `${coord} read it and talked it through with you`, done: c.assessed, date: ev('assessed') },
    { text: c.planReady ? `A plan was agreed with ${joinNames(helpers(c))}` : 'A plan with the people who can help', done: c.planReady, date: ev('plan') },
    {
      text: fu && !fuDone ? `Check-in with ${coord}, ${longDate(fu.date)}` : `A check-in with ${coord} to see how it’s going`,
      done: !!fuDone,
      date: fuDone?.date,
      note: fu && !fuDone ? fu.mode : undefined,
    },
    { text: 'Closed, once you’re okay', done: c.status === 'Closed', date: c.closure?.date },
  ];
  const current = steps.findIndex((x) => !x.done);
  const askFeedback = !c.feedback && c.status !== 'Closed' && c.followUps.length > 0;

  return (
    <div className="mx-auto max-w-2xl px-5 pt-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] leading-tight">Hello, {firstName(me.name)}.</h1>
          <p className="mt-2 max-w-lg text-[17px] text-muted">{summary(c, coord)}</p>
        </div>
        <button className="btn-quiet mt-1" onClick={() => setAsking(true)}>
          Ask for help with something else
        </button>
      </div>

      {mine.length > 1 && (
        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <span className="text-muted">Your requests:</span>
          {mine.map((x) => (
            <button key={x.id} onClick={() => setPick(x.id)} className={x.id === c.id ? 'font-medium text-ink' : 'link'}>
              {x.categories.filter((k) => k !== 'Multiple or interconnected issues').map((k) => SHORT[k]).join(', ') || 'Other'}, {shortDate(x.createdAt)}
            </button>
          ))}
        </div>
      )}

      {askFeedback && <FeedbackAsk key={c.id} c={c} coord={coord} />}

      <Section title="Where things are">
        <ol className="relative">
          {steps.map((st, i) => (
            <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
              {i < steps.length - 1 && <span className={cx('absolute left-[9px] top-6 h-[calc(100%-20px)] w-px', st.done ? 'bg-sage' : 'bg-line')} />}
              <Tick done={st.done} current={i === current} />
              <div className="-mt-0.5">
                <p className={cx(st.done ? 'text-ink' : i === current ? 'font-medium text-ink' : 'text-muted')}>{st.text}</p>
                {st.done && st.date ? <p className="text-sm text-muted">{shortDate(st.date)}</p> : st.note ? <p className="text-sm text-muted">{st.note}</p> : null}
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {c.planReady && t.length > 0 && (
        <Section title="Your plan" aside={`${t.filter((a) => a.status === 'Completed').length} of ${t.length} done`}>
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {t.map((a) => (
              <li key={a.id} className="flex gap-3.5 px-4 py-3.5">
                <span className="mt-0.5">
                  <Tick done={a.status === 'Completed'} current={a.status === 'In Progress'} />
                </span>
                <div className="min-w-0">
                  <p className={a.status === 'Completed' ? 'text-muted' : ''}>{a.studentFacing}</p>
                  <p className="text-sm text-muted">
                    {userById(a.owner)?.name}
                    {a.department === 'Counselling' && ', private'}
                    {' · '}
                    {a.status === 'Completed' ? `done ${shortDate(a.completedAt ?? a.updatedAt)}` : a.status === 'In Progress' ? 'working on it' : 'starting soon'}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={`Messages with ${coord}`} aside="Usually replies the same day">
        <Thread c={c} otherName={coordName} placeholder={`Write to ${coord}…`} />
      </Section>

      <p className="mt-10 rounded-lg border border-line px-4 py-3 text-sm text-muted">
        If you feel unsafe right now, call <b className="font-medium text-ink">112</b>. For someone to talk to at any hour, Tele-MANAS is free on{' '}
        <b className="font-medium text-ink">14416</b>.
      </p>
      <Footer />
    </div>
  );
}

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
    <div className="mt-8 animate-in rounded-lg border border-[#EBDDB0] bg-sun px-5 py-4">
      <p className="font-serif text-lg">Is the support helping?</p>
      <p className="text-sm text-muted">{coord} won’t close anything until you’ve told her.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {opts.map((o) => (
          <button
            key={o.v}
            onClick={() => setV(o.v)}
            className={cx('rounded-md border px-3.5 py-1.5 text-sm transition', v === o.v ? 'border-sage bg-sage text-white' : 'border-[#E2D3A6] bg-white hover:border-muted/50')}
          >
            {o.label}
          </button>
        ))}
      </div>
      {v && (
        <div className="mt-3 animate-in">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={2}
            className="input"
            placeholder={v === 'Yes' ? 'Anything you’d like to add? (optional)' : 'What’s still not right? (optional)'}
          />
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

function AskForm({ first, onCancel, onSent }: { first: boolean; onCancel?: () => void; onSent: (id: string) => void }) {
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
    <div className="mx-auto max-w-2xl px-5 pt-10">
      {onCancel && (
        <button onClick={onCancel} className="link text-sm">
          ← Back
        </button>
      )}
      <h1 className="mt-4 text-[32px] leading-tight">{first ? 'What’s going on?' : 'What else is going on?'}</h1>
      <p className="mt-2 text-[17px] text-muted">Write it however it comes out. Only Ananya reads this first, and you’ll only ever need to say it once.</p>

      <div className="mt-8">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          className="input text-[16px] leading-relaxed"
          placeholder="For example: I’ve been missing classes because…"
          aria-label="What’s going on"
        />
        {!text && (
          <button
            onClick={() => {
              setText(EXAMPLE);
              setCats(['Academic difficulties', 'Financial assistance', 'Emotional wellbeing']);
              setPriv(true);
            }}
            className="link mt-2 text-sm"
          >
            Not sure what to write? Use an example
          </button>
        )}
      </div>

      <p className="label mt-8">What’s it about? Pick any that fit</p>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.filter((k) => k !== 'Multiple or interconnected issues').map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => toggle(k)}
            aria-pressed={cats.includes(k)}
            className={cx('rounded-md border px-3 py-1.5 text-sm transition', cats.includes(k) ? 'border-sage bg-sage-soft text-sage-deep' : 'border-line bg-white hover:border-muted/50')}
          >
            {SHORT[k]}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <div role="radiogroup" aria-label="How soon do you need help?">
          <p className="label">How soon do you need help?</p>
          <div className="space-y-1.5">
            {URGENCY.map((u) => (
              <label key={u.v} className="flex cursor-pointer items-center gap-2.5">
                <input type="radio" name="urgency" checked={urgency === u.v} onChange={() => setUrgency(u.v)} className="accent-sage" />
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

      {urgency === 'Urgent (today)' && (
        <p className="mt-5 animate-in rounded-md bg-clay-soft px-4 py-3 text-sm text-clay">
          If you’re in danger right now, please call 112. Otherwise Ananya will see this today.
        </p>
      )}

      <div className="mt-8 space-y-3 border-t border-line pt-6">
        <label className="flex cursor-pointer gap-3">
          <input type="checkbox" checked={priv} onChange={(e) => setPriv(e.target.checked)} className="mt-1 accent-sage" />
          <span>I’d like to talk to someone privately before anything is shared</span>
        </label>
        <label className="flex cursor-pointer gap-3">
          <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-1 accent-sage" />
          <span>
            It’s okay for Ananya to tell the people helping me what they need to know, and nothing more.
            <span className="block text-sm text-muted">Counselling conversations always stay private.</span>
          </span>
        </label>
      </div>

      <button
        className="btn mt-7 px-6 py-2.5 text-[15px]"
        disabled={!can}
        onClick={() => {
          const categories: Category[] = cats.length > 1 ? ['Multiple or interconnected issues', ...cats] : cats.length ? cats : ['Other'];
          const id = s.submitRequest({ categories, description: text.trim(), urgency, contactMethod: contact, privateConversation: priv });
          s.coordinatorSays(
            id,
            `Hi ${firstName(s.user!.name)}, I’ve read your message. Thank you for telling me. I’ll ${contact === 'Phone' ? 'call you' : 'get in touch'} tomorrow morning so we can talk it through.`,
          );
          s.toast('Sent. Ananya has it now.');
          onSent(id);
        }}
      >
        Send to Ananya
      </button>
      {!ok && text.trim().length > 10 && <p className="mt-2 text-sm text-muted">Tick the second box so Ananya can bring in the right people.</p>}
      <Footer />
    </div>
  );
}
