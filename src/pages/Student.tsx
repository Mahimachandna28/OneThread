import { useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarClock, Check, HandHeart, Lock, MessageCircle, Phone, Send, Sparkles } from 'lucide-react';
import { tasksOf, useStore, type NewRequest } from '../store/AppStore';
import { DEPT_DEFAULT_OWNER, DEPT_META, userById } from '../data/users';
import { Avatar, Button, Modal } from '../components/ui';
import { Ring } from '../components/Fx';
import { cx, fmtDateTime, nextFollowUp, relDay, timeAgo } from '../lib/utils';
import type { Category, Department, SupportCase } from '../types';

const STEPS = ['Sent', 'Reviewed', 'Plan ready', 'In progress', 'Done'];

function progress(c: SupportCase) {
  const t = tasksOf(c);
  const tasksDone = t.length > 0 && t.every((a) => a.status === 'Completed');
  const done = [true, c.assessed, c.planReady, c.status === 'Awaiting Review' || c.status === 'Closed' || (tasksDone && c.followUps.some((f) => f.status === 'Completed')), c.status === 'Closed'];
  const current = done.indexOf(false) === -1 ? 5 : done.indexOf(false);
  const partial = current === 3 && t.length ? (t.filter((a) => a.status === 'Completed').length / t.length) * 0.8 : 0;
  return { current, pct: Math.round(((Math.min(current, 5) + partial) / 5) * 100) };
}

export function Student() {
  const s = useStore();
  const u = s.user!;
  const mine = s.cases.filter((c) => c.studentName === u.name).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const [pick, setPick] = useState<string | null>(null);
  const [wizard, setWizard] = useState(false);
  const c = mine.find((x) => x.id === pick) ?? mine.find((x) => x.status !== 'Closed') ?? mine[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-navy">Hi {u.name.split(' ')[0]}</h1>
          <p className="mt-1 text-slate-500">{c && c.status !== 'Closed' ? 'Here’s where your support is at.' : 'Need a hand with anything?'}</p>
        </div>
        <Button size="lg" variant="accent" icon={HandHeart} onClick={() => setWizard(true)}>Ask for help</Button>
      </div>

      {mine.length > 1 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {mine.map((m) => (
            <button key={m.id} onClick={() => setPick(m.id)} className={cx('rounded-full px-3.5 py-1.5 text-sm font-medium transition', m.id === c?.id ? 'bg-navy text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300')}>
              {m.categories[0].split(' ')[0]} · {m.status === 'Closed' ? 'done' : 'open'}
            </button>
          ))}
        </div>
      )}

      {c ? <CaseView key={c.id} c={c} /> : <Empty onStart={() => setWizard(true)} />}
      <HelpWizard open={wizard} onClose={() => setWizard(false)} onSent={(id) => setPick(id)} />
    </div>
  );
}

function Empty({ onStart }: { onStart: () => void }) {
  return (
    <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
      <HandHeart size={36} className="mx-auto text-forest" />
      <p className="mt-3 font-semibold text-navy">Nothing open right now</p>
      <p className="text-sm text-slate-500">Tell us once and we’ll bring the right people together.</p>
      <Button className="mt-5" onClick={onStart}>Ask for help</Button>
    </div>
  );
}

function CaseView({ c }: { c: SupportCase }) {
  const s = useStore();
  const { current, pct } = progress(c);
  const fu = nextFollowUp(c);
  const coord = userById(c.coordinator)!;
  const depts = c.team.filter((d): d is Exclude<Department, 'Coordinator'> => d !== 'Coordinator');
  const updates = c.timeline.filter((t) => t.visibility === 'student').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const askFeedback = !c.feedback && c.status !== 'Closed' && c.followUps.length > 0;

  return (
    <div className="mt-6 space-y-6">
      {/* progress hero */}
      <div className="animate-fadeUp overflow-hidden rounded-3xl bg-navy p-6 text-white shadow-lift sm:p-8">
        <div className="flex flex-col items-center gap-8 md:flex-row">
          <Ring value={pct}>
            <div className="text-center">
              <div className="font-display text-3xl font-bold">{pct}%</div>
              <div className="text-xs text-white/60">{current >= 5 ? 'complete' : STEPS[current].toLowerCase()}</div>
            </div>
          </Ring>
          <div className="w-full flex-1">
            <div className="grid grid-cols-5 gap-2">
              {STEPS.map((st, i) => (
                <div key={st}>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: i < current ? '100%' : i === current ? '45%' : '0%', transitionDelay: `${i * 120}ms` }} />
                  </div>
                  <div className={cx('mt-2 text-xs sm:text-sm', i <= current ? 'text-white' : 'text-white/40')}>
                    {i < current && <Check size={13} className="-mt-0.5 mr-1 inline text-accent" />}
                    {st}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-white/[.07] p-4 sm:flex-row sm:items-center">
              <CalendarClock size={20} className="shrink-0 text-accent" />
              <div className="flex-1 text-sm">
                <div className="text-white/60">Next up</div>
                <div className="font-medium">
                  {c.status === 'Closed'
                    ? 'Nothing. You’re all set.'
                    : fu
                      ? `${fu.mode} with ${coord.name.split(' ')[0]}, ${relDay(fu.date).toLowerCase()} · ${fmtDateTime(fu.date)}`
                      : !c.assessed
                        ? `${coord.name.split(' ')[0]} will review your request`
                        : !c.planReady
                          ? `${coord.name.split(' ')[0]} is putting your plan together`
                          : 'Your team is working on your plan'}
                </div>
              </div>
              {c.status !== 'Closed' && (
                <button onClick={() => s.requestUpdate(c.id)} className="flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-sm font-medium hover:bg-white/15">
                  <MessageCircle size={15} /> Ask for an update
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {askFeedback && <FeedbackCard c={c} />}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* team */}
        <section className="rounded-3xl bg-white p-6 shadow-card lg:col-span-3">
          <h2 className="font-display text-lg font-semibold text-navy">Your team</h2>
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-forest-soft/60 p-3">
            <Avatar userId={coord.id} size={44} />
            <div className="flex-1">
              <div className="font-medium text-navy">{coord.name}</div>
              <div className="text-sm text-slate-500">Your coordinator. One contact for everything.</div>
            </div>
          </div>
          <div className="mt-3 space-y-3">
            {depts.length === 0 && <p className="px-1 py-4 text-sm text-slate-500">The right people will be added after your request is reviewed.</p>}
            {depts.map((d) => {
              const t = tasksOf(c).filter((a) => a.department === d);
              const done = t.filter((a) => a.status === 'Completed').length;
              const owner = userById(t[0]?.owner ?? DEPT_DEFAULT_OWNER[d])!;
              return (
                <div key={d} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3">
                  <Avatar userId={owner.id} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-navy">{owner.name}</span>
                      <span className="shrink-0 text-xs font-medium" style={{ color: DEPT_META[d].color }}>{d}</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: c.planReady && t.length ? `${(done / t.length) * 100}%` : '0%', background: DEPT_META[d].color }} />
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      {!c.planReady ? 'Getting ready' : `${done} of ${t.length} steps done`}
                      {d === 'Counselling' && <span className="ml-auto flex items-center gap-1"><Lock size={11} /> Private</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* updates */}
        <section className="rounded-3xl bg-white p-6 shadow-card lg:col-span-2">
          <h2 className="font-display text-lg font-semibold text-navy">Updates</h2>
          <ol className="mt-4 space-y-4">
            {updates.map((e, i) => (
              <li key={e.id} className="flex animate-fadeUp gap-3" style={{ animationDelay: `${i * 60}ms` }}>
                <span className={cx('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full', i === 0 ? 'bg-accent ring-4 ring-accent/20' : 'bg-slate-300')} />
                <div>
                  <div className="text-sm font-medium text-navy">{e.title}</div>
                  <div className="text-sm text-slate-500">{e.detail}</div>
                  <div className="mt-0.5 text-xs text-slate-400">{timeAgo(e.date)}</div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="flex flex-col items-center gap-2 rounded-2xl bg-white px-5 py-4 text-sm text-slate-600 shadow-card sm:flex-row">
        <Phone size={16} className="shrink-0 text-red-500" />
        In an emergency, don’t wait: call <b className="text-navy">112</b>. For mental-health support any time, call Tele-MANAS on <b className="text-navy">14416</b>.
      </div>
    </div>
  );
}

const FACES = [
  { v: 'No' as const, label: 'Not really', n: 2 },
  { v: 'Partly' as const, label: 'Somewhat', n: 3 },
  { v: 'Yes' as const, label: 'Yes, it helped', n: 5 },
];

function FeedbackCard({ c }: { c: SupportCase }) {
  const s = useStore();
  const [pick, setPick] = useState<(typeof FACES)[number] | null>(null);
  const [text, setText] = useState('');
  return (
    <div className="animate-fadeUp rounded-3xl border-2 border-accent/50 bg-white p-6 shadow-card">
      <div className="flex items-center gap-2 font-display text-lg font-semibold text-navy"><Sparkles size={18} className="text-forest" /> Is the support helping?</div>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {FACES.map((f) => (
          <button key={f.v} onClick={() => setPick(f)} className={cx('rounded-2xl border-2 px-4 py-3 text-sm font-medium transition', pick?.v === f.v ? 'border-forest bg-forest-soft text-forest' : 'border-slate-200 text-slate-600 hover:border-slate-300')}>
            {f.label}
          </button>
        ))}
      </div>
      {pick && (
        <div className="mt-4 flex animate-fadeUp flex-col gap-2 sm:flex-row">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={pick.v === 'Yes' ? 'Anything to add? (optional)' : 'What’s still not sorted?'} className="h-11 flex-1 rounded-xl border border-slate-200 px-3.5 text-sm focus:border-forest focus:outline-none focus:ring-2 focus:ring-accent/40" />
          <Button icon={Send} onClick={() => s.submitFeedback(c.id, { supportReceived: pick.v, feltHeard: pick.n, processClear: pick.n, unresolved: pick.v === 'Yes' ? '' : text, comments: pick.v === 'Yes' ? text : '' })}>Send</Button>
        </div>
      )}
    </div>
  );
}

/* ---------------- 3-step help form ---------------- */
const TOPICS: { label: string; cat: Category }[] = [
  { label: 'Studies', cat: 'Academic difficulties' },
  { label: 'Money', cat: 'Financial assistance' },
  { label: 'Stress or feeling low', cat: 'Emotional wellbeing' },
  { label: 'Health', cat: 'Health-related assistance' },
  { label: 'Family or personal', cat: 'Family or personal difficulties' },
  { label: 'Housing or campus', cat: 'Accommodation and campus support' },
  { label: 'Something else', cat: 'Other' },
];

const EXAMPLE = 'Since my dad got sick I’ve been working at our shop in the evenings. I’m missing classes, I’m worried about next term’s fees, and I’m not sleeping well.';

function HelpWizard({ open, onClose, onSent }: { open: boolean; onClose: () => void; onSent: (id: string) => void }) {
  const s = useStore();
  const blank: NewRequest = { categories: [], description: '', urgency: 'Soon (this week)', contactMethod: 'Phone', privateConversation: false };
  const [step, setStep] = useState(0);
  const [f, setF] = useState<NewRequest>(blank);
  const [consent, setConsent] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  const close = () => {
    onClose();
    setTimeout(() => {
      setStep(0);
      setF(blank);
      setConsent(false);
      setSent(null);
    }, 200);
  };
  const can = [f.categories.length > 0, f.description.trim().length >= 10, consent][step];
  const toggle = (cat: Category) => setF({ ...f, categories: f.categories.includes(cat) ? f.categories.filter((x) => x !== cat) : [...f.categories, cat] });
  const pill = (on: boolean) => cx('rounded-full border-2 px-4 py-2 text-sm font-medium transition', on ? 'border-forest bg-forest-soft text-forest' : 'border-slate-200 text-slate-600 hover:border-slate-300');

  return (
    <Modal open={open} onClose={close} title={sent ? 'Request sent' : ['What’s going on?', 'Tell us a bit more', 'Who sees this?'][step]} subtitle={sent ? undefined : `Step ${step + 1} of 3`}>
      {!sent && (
        <div className="-mt-2 mb-5 h-1 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${((step + 1) / 3) * 100}%` }} />
        </div>
      )}
      {sent ? (
        <div className="py-4 text-center">
          <div className="mx-auto grid h-16 w-16 animate-pop place-items-center rounded-full bg-forest text-white"><Check size={32} strokeWidth={3} /></div>
          <p className="mt-4 font-display text-xl font-bold text-navy">You’re in good hands</p>
          <p className="mt-1 text-slate-500">Ananya is your coordinator and will be in touch.</p>
          <p className="mt-4 inline-block rounded-xl bg-slate-100 px-3 py-1.5 font-mono text-sm text-navy">{sent}</p>
          <div className="mt-6"><Button onClick={close}>See my progress</Button></div>
        </div>
      ) : (
        <div key={step} className="animate-fadeUp">
          {step === 0 && (
            <>
              <p className="mb-4 text-sm text-slate-500">Pick all that apply. It’s fine if things are connected.</p>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map((t) => <button key={t.label} onClick={() => toggle(t.cat)} className={pill(f.categories.includes(t.cat))}>{t.label}</button>)}
              </div>
              <button onClick={() => { setF({ ...blank, categories: ['Academic difficulties', 'Financial assistance', 'Emotional wellbeing'], description: EXAMPLE, privateConversation: true }); setConsent(true); }} className="mt-5 text-sm font-medium text-forest hover:underline">
                Fill with an example
              </button>
            </>
          )}
          {step === 1 && (
            <>
              <textarea autoFocus rows={5} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="In your own words…" className="w-full rounded-2xl border border-slate-200 p-4 text-[15px] focus:border-forest focus:outline-none focus:ring-2 focus:ring-accent/40" />
              <div className="mt-4 text-sm font-medium text-navy">How soon?</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(['Not urgent', 'Soon (this week)', 'Urgent (today)'] as const).map((u) => <button key={u} onClick={() => setF({ ...f, urgency: u })} className={pill(f.urgency === u)}>{u.replace(' (this week)', '').replace(' (today)', ', today')}</button>)}
              </div>
              <div className="mt-4 text-sm font-medium text-navy">Best way to reach you</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(['Phone', 'Email', 'In person'] as const).map((m) => <button key={m} onClick={() => setF({ ...f, contactMethod: m })} className={pill(f.contactMethod === m)}>{m}</button>)}
              </div>
              {f.urgency === 'Urgent (today)' && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">If you’re in danger right now, call 112.</p>}
            </>
          )}
          {step === 2 && (
            <>
              <ul className="space-y-3 text-sm text-slate-600">
                <li className="flex gap-3"><Lock size={16} className="mt-0.5 shrink-0 text-forest" />Your coordinator sees your request.</li>
                <li className="flex gap-3"><Lock size={16} className="mt-0.5 shrink-0 text-forest" />Each department only sees what it needs for its part.</li>
                <li className="flex gap-3"><Lock size={16} className="mt-0.5 shrink-0 text-forest" />What you tell a counsellor stays with the counsellor.</li>
              </ul>
              <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-2xl bg-slate-50 p-4 text-sm text-navy">
                <input type="checkbox" checked={f.privateConversation} onChange={(e) => setF({ ...f, privateConversation: e.target.checked })} className="h-4 w-4 accent-[#246443]" />
                I’d like to talk privately first
              </label>
              <label className="mt-2 flex cursor-pointer items-center gap-3 rounded-2xl bg-slate-50 p-4 text-sm text-navy">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="h-4 w-4 accent-[#246443]" />
                I’m OK with my coordinator sharing what’s needed
              </label>
            </>
          )}
          <div className="mt-7 flex justify-between">
            <Button variant="ghost" icon={ArrowLeft} disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
            {step < 2 ? (
              <Button disabled={!can} onClick={() => setStep(step + 1)}>Next <ArrowRight size={16} /></Button>
            ) : (
              <Button variant="accent" icon={Send} disabled={!can} onClick={() => { const id = s.submitRequest(f); setSent(id); onSent(id); }}>Send request</Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
