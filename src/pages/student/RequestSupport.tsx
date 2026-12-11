import { useState } from 'react';
import { ArrowRight, CheckCircle2, ClipboardCheck, Home, Lock, Map, Send, ShieldCheck, Wand2, UserRoundCheck, Users } from 'lucide-react';
import { useStore, type NewRequest } from '../../store/AppStore';
import { CATEGORIES } from '../../data/users';
import { Button, Card, Field, PageHeader, Toggle, inputCls } from '../../components/ui';
import { cx } from '../../lib/utils';
import type { Category } from '../../types';

const DEMO_TEXT =
  "Since my father fell ill I've been helping at our shop most evenings, so I keep missing lectures and I'm behind in Accounting. I'm also not sure we can pay next term's fees, and I'm not sleeping well because of the stress. I don't know which office to go to first.";

export function RequestSupport() {
  const s = useStore();
  const u = s.user!;
  const blank: NewRequest = {
    studentName: u.name,
    studentId: 'STU-24-BC-0417',
    course: 'B.Com',
    year: 'Second Year',
    categories: [],
    description: '',
    contactMethod: 'Phone',
    urgency: 'Soon (this week)',
    privateConversation: false,
    consent: false,
  };
  const [f, setF] = useState<NewRequest>(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<string | null>(null);

  const set = <K extends keyof NewRequest>(k: K, v: NewRequest[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };
  const toggleCat = (c: Category) => set('categories', f.categories.includes(c) ? f.categories.filter((x) => x !== c) : [...f.categories, c]);

  const fillDemo = () => {
    setF({
      ...blank,
      categories: ['Academic difficulties', 'Financial assistance', 'Emotional wellbeing', 'Multiple or interconnected issues'],
      description: DEMO_TEXT,
      privateConversation: true,
      consent: true,
    });
    setErrors({});
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!f.course.trim()) er.course = 'Please enter your department or course.';
    if (!f.year) er.year = 'Please select your year.';
    if (!f.categories.length) er.categories = 'Choose at least one type of support.';
    if (f.description.trim().length < 20) er.description = 'Please tell us a little more (at least 20 characters) so we can help.';
    if (!f.consent) er.consent = 'We need your consent to coordinate support across departments.';
    setErrors(er);
    if (Object.keys(er).length) {
      s.toast('Please check the highlighted fields.', 'warn');
      return;
    }
    const id = s.submitRequest(f);
    setDone(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (done) return <Confirmation id={done} onAnother={() => { setDone(null); setF(blank); }} />;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow="Request support"
        title="Tell us what's going on"
        subtitle="You only need to explain once. Your coordinator will bring in the right people and keep you updated."
        actions={<Button variant="secondary" icon={Wand2} onClick={fillDemo}>Fill demo request</Button>}
      />
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Card className="p-5 sm:p-6">
          <h3 className="mb-4 font-display font-semibold text-navy">1 · About you</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Student name">
              <input className={inputCls} value={f.studentName} disabled />
            </Field>
            <Field label="Student ID" hint="Fictional demo ID">
              <input className={inputCls} value={f.studentId} disabled />
            </Field>
            <Field label="Department / course" required error={errors.course}>
              <input className={inputCls} value={f.course} onChange={(e) => set('course', e.target.value)} />
            </Field>
            <Field label="Year of study" required error={errors.year}>
              <select className={inputCls} value={f.year} onChange={(e) => set('year', e.target.value)}>
                {['First Year', 'Second Year', 'Third Year', 'Fourth Year', 'Postgraduate'].map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </Field>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h3 className="font-display font-semibold text-navy">2 · What kind of support do you need? <span className="text-red-500">*</span></h3>
          <p className="mb-4 mt-1 text-sm text-slate-500">Choose everything that applies. Problems are often connected, and that's exactly what we're here for.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {CATEGORIES.map((c) => {
              const on = f.categories.includes(c);
              return (
                <button
                  type="button"
                  key={c}
                  onClick={() => toggleCat(c)}
                  className={cx(
                    'flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition',
                    on ? 'border-forest bg-forest-soft/60 font-semibold text-navy' : 'border-slate-200 text-slate-700 hover:border-slate-300',
                  )}
                >
                  <span className={cx('grid h-5 w-5 shrink-0 place-items-center rounded-md border', on ? 'border-forest bg-forest text-white' : 'border-slate-300')}>
                    {on && <CheckCircle2 size={13} />}
                  </span>
                  {c}
                </button>
              );
            })}
          </div>
          {errors.categories && <p className="mt-2 text-xs font-medium text-red-600">{errors.categories}</p>}
          <div className="mt-5">
            <Field label="Describe your concern" required error={errors.description} hint="Share as much or as little as you're comfortable with.">
              <textarea rows={5} className={inputCls} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="What's happening, and what would help?" />
            </Field>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h3 className="mb-4 font-display font-semibold text-navy">3 · How should we reach you?</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Preferred contact method">
              <select className={inputCls} value={f.contactMethod} onChange={(e) => set('contactMethod', e.target.value as NewRequest['contactMethod'])}>
                {['Email', 'Phone', 'In person', 'Video call'].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <Field group label="How urgent is this?">
              <div className="grid grid-cols-3 gap-2">
                {(['Not urgent', 'Soon (this week)', 'Urgent (today)'] as const).map((u2) => (
                  <button
                    type="button"
                    key={u2}
                    onClick={() => set('urgency', u2)}
                    className={cx(
                      'rounded-xl border px-2 py-2.5 text-xs font-semibold transition',
                      f.urgency === u2 ? (u2 === 'Urgent (today)' ? 'border-red-400 bg-red-50 text-red-700' : 'border-forest bg-forest-soft text-forest') : 'border-slate-200 text-slate-600 hover:border-slate-300',
                    )}
                  >
                    {u2}
                  </button>
                ))}
              </div>
            </Field>
          </div>
          {f.urgency === 'Urgent (today)' && (
            <div className="mt-3 rounded-xl bg-red-50 p-3 text-[13px] text-red-800 ring-1 ring-red-200">
              If anyone is in immediate danger, please call <b>112</b> or campus security now. Don't wait for this form. Urgent requests are flagged to the duty coordinator straight away.
            </div>
          )}
          <div className="mt-5">
            <Toggle checked={f.privateConversation} onChange={(v) => set('privateConversation', v)} label={<><b>I'd like a private conversation</b> <span className="text-slate-500">with my coordinator before anything is shared</span></>} />
          </div>
        </Card>

        <Card className={cx('p-5 sm:p-6', errors.consent && 'ring-2 ring-red-200')}>
          <div className="flex gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-forest-soft text-forest"><ShieldCheck size={18} /></div>
            <div className="flex-1">
              <h3 className="font-display font-semibold text-navy">4 · Your consent</h3>
              <ul className="mt-2 space-y-1.5 text-[13px] text-slate-600">
                <li className="flex gap-2"><Lock size={14} className="mt-0.5 shrink-0 text-forest" /> Your coordinator sees your request so they can plan support with you.</li>
                <li className="flex gap-2"><Lock size={14} className="mt-0.5 shrink-0 text-forest" /> Departments only receive what they need for their part (e.g. Finance never sees counselling notes).</li>
                <li className="flex gap-2"><Lock size={14} className="mt-0.5 shrink-0 text-forest" /> What you discuss with a counsellor stays confidential to Counselling.</li>
                <li className="flex gap-2"><Lock size={14} className="mt-0.5 shrink-0 text-forest" /> If there's a serious risk to your safety or someone else's, safeguarding rules may require us to act.</li>
              </ul>
              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-3">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#246443]" checked={f.consent} onChange={(e) => set('consent', e.target.checked)} />
                <span className="text-sm text-navy">I agree that my coordinator may share relevant information with the departments supporting me, on a need-to-know basis. I can change this at any time.</span>
              </label>
              {errors.consent && <p className="mt-2 text-xs font-medium text-red-600">{errors.consent}</p>}
            </div>
          </div>
        </Card>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">Prototype: your request is stored only in this browser's demo data.</p>
          <Button type="submit" size="lg" icon={Send}>Submit request</Button>
        </div>
      </form>
    </div>
  );
}

function Confirmation({ id, onAnother }: { id: string; onAnother: () => void }) {
  const s = useStore();
  const next = [
    { icon: ClipboardCheck, title: 'Request received', text: 'Your request is now in the OneThread coordination queue.', done: true },
    { icon: UserRoundCheck, title: 'Coordinator assigned', text: "Ananya Mehta is today's duty coordinator and will review your request.", done: true },
    { icon: Users, title: 'Needs assessed together', text: "You'll be contacted to talk it through once. No need to repeat yourself to each office.", done: false },
    { icon: Map, title: 'One joint plan', text: "You'll see your plan, your team and every update in 'My support journey'.", done: false },
  ];
  return (
    <div className="mx-auto max-w-2xl">
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-forest to-[#2f7d55] px-6 py-8 text-center text-white">
          <div className="mx-auto grid h-16 w-16 animate-pop place-items-center rounded-full bg-white/15 ring-4 ring-white/20">
            <CheckCircle2 size={34} className="text-accent" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold">Your request has reached the coordination team</h1>
          <p className="mt-1 text-white/80">You won't be left wondering what happens next.</p>
          <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2 font-mono text-lg font-bold tracking-wide ring-1 ring-white/25">{id}</div>
          <div className="mt-1 text-xs text-white/70">Your case reference</div>
        </div>
        <div className="p-6">
          <h3 className="mb-3 font-display font-semibold text-navy">What happens next</h3>
          <ol className="space-y-3">
            {next.map((n) => (
              <li key={n.title} className="flex gap-3">
                <div className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-xl', n.done ? 'bg-forest text-white' : 'bg-slate-100 text-slate-500')}>
                  <n.icon size={17} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-navy">{n.title}</div>
                  <div className="text-[13px] text-slate-600">{n.text}</div>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 ring-1 ring-amber-200">
            Demo note: this is a prototype. The request has been added to the coordinator dashboard in this demo; no real person has been notified.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button icon={Map} onClick={() => { s.setStudentCase(id); s.navigate('student-journey'); }}>View my journey</Button>
            <Button variant="secondary" icon={Home} onClick={() => s.navigate('student-home')}>Back to home</Button>
            <Button variant="ghost" onClick={onAnother}>Submit another <ArrowRight size={14} /></Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
