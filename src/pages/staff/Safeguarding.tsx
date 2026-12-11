import { AlertOctagon, ArrowRight, Ban, Clock, HeartPulse, Lock, Phone, ShieldCheck, Siren, Stethoscope, UserCheck } from 'lucide-react';
import { Card, CardHeader, PageHeader, PriorityBadge } from '../../components/ui';
import type { Priority } from '../../types';

const LEVELS: { p: Priority; when: string[]; response: string; time: string; who: string }[] = [
  {
    p: 'Critical',
    when: ['Immediate safety or safeguarding concern', 'Serious risk requiring immediate escalation', 'Disclosure of harm to self or others'],
    response: 'Escalate immediately. Connect the student directly to emergency services or qualified professionals. Inform the designated safeguarding lead the same day.',
    time: 'Same hour',
    who: 'On-call counsellor / qualified professional · Safeguarding lead · Emergency services (112) where needed',
  },
  {
    p: 'High',
    when: ['Serious academic disengagement', 'Risk of dropping out', 'Multiple interconnected support needs', 'Significant financial or personal distress'],
    response: 'Coordinator contacts the student within 1 working day and agrees a joint support plan within 3 working days.',
    time: '≤ 1 working day',
    who: 'Coordinator + relevant departments',
  },
  {
    p: 'Standard',
    when: ['Routine academic support', 'Non-urgent adjustment concerns', 'General student assistance'],
    response: 'Coordinator responds within 3 working days and routes to the right department.',
    time: '≤ 3 working days',
    who: 'Coordinator + one department',
  },
];

const RULES = [
  { icon: Clock, t: 'Emergencies never wait', d: 'Critical concerns are never held for the weekly case meeting.' },
  { icon: Stethoscope, t: 'Coordinators do not diagnose', d: 'Mental-health and medical needs are assessed only by qualified professionals.' },
  { icon: Lock, t: 'Need-to-know sharing', d: 'Sensitive information is shared only when authorised and necessary for a specific action.' },
  { icon: UserCheck, t: 'Informed consent', d: "The student's consent governs sharing, except where safeguarding law requires action." },
  { icon: Ban, t: 'No automatic closure', d: 'A case closes only after a coordinator review confirms needs are met.' },
  { icon: ShieldCheck, t: 'Clear accountability', d: 'Every action has one named owner and a due date. Delays are escalated.' },
];

export function Safeguarding() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Case prioritisation & safeguarding" title="Three levels. One clear pathway." subtitle="A simple, visible prioritisation model so every staff member knows how fast to act, and who to call." />

      <div className="grid gap-4 lg:grid-cols-3">
        {LEVELS.map((l) => (
          <Card key={l.p} className={l.p === 'Critical' ? 'border-red-200 ring-1 ring-red-100' : ''}>
            <div className={`rounded-t-2xl px-5 py-4 ${l.p === 'Critical' ? 'bg-red-600 text-white' : l.p === 'High' ? 'bg-amber-50' : 'bg-slate-50'}`}>
              <div className="flex items-center justify-between">
                {l.p === 'Critical' ? <span className="flex items-center gap-2 font-display text-lg font-bold"><Siren size={18} /> CRITICAL</span> : <PriorityBadge p={l.p} />}
                <span className={`text-xs font-semibold ${l.p === 'Critical' ? 'text-white' : 'text-slate-600'}`}>Response: {l.time}</span>
              </div>
            </div>
            <div className="p-5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">When</div>
              <ul className="mt-1.5 space-y-1">
                {l.when.map((w) => <li key={w} className="flex gap-2 text-sm text-navy"><ArrowRight size={14} className="mt-0.5 shrink-0 text-slate-400" />{w}</li>)}
              </ul>
              <div className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Response</div>
              <p className="mt-1 text-sm text-slate-700">{l.response}</p>
              <div className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Who</div>
              <p className="mt-1 text-sm text-slate-700">{l.who}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader icon={AlertOctagon} title="Critical escalation pathway" subtitle="What to do in the moment" />
        <ol className="grid gap-3 p-5 md:grid-cols-5">
          {[
            ['Stay with the student', 'Make sure they are not alone and are safe right now.'],
            ['Call for qualified help', 'On-call counsellor or medical professional.'],
            ['Emergency? Call 112', 'And campus security, if there is immediate danger.'],
            ['Inform safeguarding lead', 'The same day, with a factual record.'],
            ['Coordinate follow-up', 'Agree next steps with professionals and the student.'],
          ].map(([t, d], i) => (
            <li key={t} className="relative rounded-2xl bg-red-50/60 p-4 ring-1 ring-red-100">
              <div className="grid h-7 w-7 place-items-center rounded-full bg-red-600 text-xs font-bold text-white">{i + 1}</div>
              <div className="mt-2 text-sm font-semibold text-navy">{t}</div>
              <div className="text-xs text-slate-600">{d}</div>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-3 border-t border-slate-100 px-5 py-4 text-sm">
          <span className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 font-semibold text-red-700 ring-1 ring-red-200"><Phone size={14} /> Emergency: 112</span>
          <span className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 font-semibold text-navy ring-1 ring-slate-200"><HeartPulse size={14} /> Tele-MANAS (24/7 mental health): 14416</span>
          <span className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-slate-600 ring-1 ring-slate-200"><Phone size={14} /> Campus on-call counsellor: ext. 2400 (demo)</span>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {RULES.map((r) => (
          <Card key={r.t} className="flex gap-3 p-5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-forest-soft text-forest"><r.icon size={19} /></div>
            <div>
              <div className="font-semibold text-navy">{r.t}</div>
              <div className="text-sm text-slate-600">{r.d}</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
