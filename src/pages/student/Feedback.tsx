import { useState } from 'react';
import { CheckCircle2, MessageSquareHeart, Send, Star } from 'lucide-react';
import { useStore } from '../../store/AppStore';
import { Button, Card, EmptyState, Field, PageHeader, inputCls } from '../../components/ui';
import { cx, fmtDateTime } from '../../lib/utils';
import { useStudentCases } from './common';
import type { Feedback as FB } from '../../types';

function Rating({ value, onChange, low, high }: { value: number; onChange: (n: number) => void; low: string; high: string }) {
  return (
    <div>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            onClick={() => onChange(n)}
            aria-label={`${n} of 5`}
            className={cx('grid h-11 w-11 place-items-center rounded-xl border transition', n <= value ? 'border-accent bg-accent/20 text-forest' : 'border-slate-200 text-slate-300 hover:border-slate-300')}
          >
            <Star size={20} fill={n <= value ? 'currentColor' : 'none'} />
          </button>
        ))}
      </div>
      <div className="mt-1 flex w-[262px] justify-between text-[11px] text-slate-400"><span>{low}</span><span>{high}</span></div>
    </div>
  );
}

export function Feedback() {
  const s = useStore();
  const { current: c } = useStudentCases();
  const [f, setF] = useState<Omit<FB, 'date'>>({ supportReceived: 'Partly', feltHeard: 0, processClear: 0, unresolved: '', comments: '' });
  const [err, setErr] = useState('');
  const [editing, setEditing] = useState(false);

  if (!c) return <Card><EmptyState icon={MessageSquareHeart} title="Nothing to give feedback on yet" /></Card>;

  if (c.feedback && !editing)
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader eyebrow={`Case ${c.id}`} title="Thank you for your feedback" />
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-forest-soft text-forest"><CheckCircle2 size={24} /></div>
            <div>
              <div className="font-semibold text-navy">Feedback received {fmtDateTime(c.feedback.date)}</div>
              <div className="text-sm text-slate-500">Your coordinator reviews this before your case is closed. Nothing closes until your needs are met.</div>
            </div>
          </div>
          <dl className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Support received</dt><dd className="font-semibold text-navy">{c.feedback.supportReceived}</dd></div>
            <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Felt heard</dt><dd className="font-semibold text-navy">{c.feedback.feltHeard} / 5</dd></div>
            <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Process was clear</dt><dd className="font-semibold text-navy">{c.feedback.processClear} / 5</dd></div>
          </dl>
          {c.feedback.unresolved && <p className="mt-4 text-sm text-slate-700"><b>Still unresolved:</b> {c.feedback.unresolved}</p>}
          <div className="mt-5 flex gap-2">
            <Button variant="secondary" onClick={() => { setF({ ...c.feedback! }); setEditing(true); }}>Update feedback</Button>
            <Button variant="ghost" onClick={() => s.navigate('student-journey')}>View my journey</Button>
          </div>
        </Card>
      </div>
    );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.feltHeard || !f.processClear) {
      setErr('Please answer both rating questions.');
      return;
    }
    s.submitFeedback(c.id, f);
    setEditing(false);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow={`Case ${c.id}`} title="How is your support going?" subtitle="Honest feedback helps your coordinator decide whether your case is ready to close, or whether more support is needed." />
      <form onSubmit={submit}>
        <Card className="space-y-6 p-6">
          <Field group label="Did you receive the support you needed?">
            <div className="grid grid-cols-3 gap-2">
              {(['Yes', 'Partly', 'No'] as const).map((v) => (
                <button type="button" key={v} onClick={() => setF({ ...f, supportReceived: v })} className={cx('rounded-xl border py-2.5 text-sm font-semibold transition', f.supportReceived === v ? 'border-forest bg-forest-soft text-forest' : 'border-slate-200 text-slate-600 hover:border-slate-300')}>
                  {v}
                </button>
              ))}
            </div>
          </Field>
          <Field group label="Did you feel heard?">
            <Rating value={f.feltHeard} onChange={(n) => { setF({ ...f, feltHeard: n }); setErr(''); }} low="Not at all" high="Completely" />
          </Field>
          <Field group label="Was the process clear?">
            <Rating value={f.processClear} onChange={(n) => { setF({ ...f, processClear: n }); setErr(''); }} low="Confusing" high="Very clear" />
          </Field>
          <Field label="What is still unresolved?" hint="Leave blank if nothing. Anything here keeps your case open.">
            <textarea rows={3} className={inputCls} value={f.unresolved} onChange={(e) => setF({ ...f, unresolved: e.target.value })} placeholder="e.g. I'm still waiting to hear about the fee instalment plan." />
          </Field>
          <Field label="Anything else you'd like to tell us?">
            <textarea rows={3} className={inputCls} value={f.comments} onChange={(e) => setF({ ...f, comments: e.target.value })} />
          </Field>
          {err && <p className="text-sm font-medium text-red-600">{err}</p>}
          <div className="flex justify-end gap-2">
            {editing && <Button type="button" variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>}
            <Button type="submit" size="lg" icon={Send}>Submit feedback</Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
