import { ChevronLeft, ChevronRight, Lightbulb, MousePointerClick, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Store } from '../store/AppStore';
import { useStore, type CaseTab, type Screen } from '../store/AppStore';
import { RAHUL_CASE_ID } from '../data/seed';
import { cx } from '../lib/utils';

interface Step {
  title: string;
  who: string;
  userId: string;
  screen: Screen;
  tab?: CaseTab;
  useCase?: boolean;
  say: string;
  doThis: string;
}

const STEPS: Step[] = [
  {
    title: 'Student login',
    who: 'Rahul Sharma · Student',
    userId: 'u-rahul',
    screen: 'student-home',
    say: 'Rahul is a second-year B.Com student. His attendance is falling, he is worried about fees and he is stressed. Today he would have to visit four offices and tell his story four times.',
    doThis: 'Point out the reassuring home screen: one coordinator, one plan, a clear next step.',
  },
  {
    title: "Rahul's support request",
    who: 'Rahul Sharma · Student',
    userId: 'u-rahul',
    screen: 'student-request',
    say: 'One form, in plain language. Rahul can pick several connected issues, ask for a private conversation, and he decides what may be shared.',
    doThis: 'Click "Fill demo request", then "Submit request". A case ID is generated instantly.',
  },
  {
    title: 'Coordinator dashboard',
    who: 'Ananya Mehta · Coordinator',
    userId: 'u-ananya',
    screen: 'overview',
    say: "Rahul's request lands in the coordinator's dashboard right away. One shared view of every case, its priority and every pending action.",
    doThis: 'Show the new request in "New requests", then the follow-ups due and department workload.',
  },
  {
    title: 'Case assessment',
    who: 'Ananya Mehta · Coordinator',
    userId: 'u-ananya',
    screen: 'case',
    tab: 'assessment',
    useCase: true,
    say: 'Ananya talks with Rahul once, identifies the connected concerns and sets the priority. Critical concerns go straight to qualified professionals, without waiting for a weekly meeting.',
    doThis: 'Tick the concerns, choose High priority, select the departments, then click "Save assessment".',
  },
  {
    title: 'Department assignments',
    who: 'Ananya Mehta · Coordinator',
    userId: 'u-ananya',
    screen: 'case',
    tab: 'plan',
    useCase: true,
    say: 'One joint support plan. Every action has an owner, a due date and a status, and each department sees only what it needs.',
    doThis: 'Use the suggested actions to add Faculty, Finance and Counselling tasks, then "Share plan with team".',
  },
  {
    title: 'Department action updates',
    who: 'Dr. Arjun Verma · Faculty Mentor',
    userId: 'u-arjun',
    screen: 'dept-tasks',
    say: "The faculty mentor sees only his academic actions for Rahul. No financial or counselling detail. He updates his status where he already works.",
    doThis: 'Start or complete an action. It updates the coordinator view straight away.',
  },
  {
    title: 'Follow-up tracker',
    who: 'Ananya Mehta · Coordinator',
    userId: 'u-ananya',
    screen: 'followups',
    say: 'Accountability: due follow-ups, overdue actions and delays to escalate. Completing an action does not close a case. A human review does.',
    doThis: 'Schedule a follow-up for Rahul, or escalate an overdue action.',
  },
  {
    title: 'Student progress view',
    who: 'Rahul Sharma · Student',
    userId: 'u-rahul',
    screen: 'student-journey',
    useCase: true,
    say: 'Rahul sees exactly where he is, who is helping and what happens next, and none of the internal staff notes. Nobody is left wondering what happens next.',
    doThis: 'Show the timeline and the scheduled follow-up, then open Feedback to close the loop.',
  },
];

/** Begin the guided presentation from step 1. */
export const startDemo = (s: Store) => {
  s.setDemoStep(0);
  s.login(STEPS[0].userId, STEPS[0].screen);
};

export function DemoGuide() {
  const s = useStore();
  const step = s.demoStep;
  const [collapsed, setCollapsed] = useState(false);

  // The guide follows the request submitted live in step 2, otherwise Rahul's preloaded case.
  const demoCaseId = useMemo(() => {
    const live = s.cases.find((c) => c.studentName === 'Rahul Sharma' && c.id !== RAHUL_CASE_ID && c.status !== 'Closed');
    return live?.id ?? RAHUL_CASE_ID;
  }, [s.cases]);

  const go = (i: number) => {
    const st = STEPS[i];
    s.setDemoStep(i);
    setCollapsed(false);
    const caseId = st.useCase ? demoCaseId : undefined;
    if (st.userId === 'u-rahul' && st.useCase) s.setStudentCase(demoCaseId);
    s.login(st.userId, st.screen, caseId ?? null, st.tab);
  };

  if (step === null) return null;
  const st = STEPS[step];

  if (collapsed)
    return (
      <button onClick={() => setCollapsed(false)} className="fixed bottom-4 right-4 z-[70] flex items-center gap-2 rounded-full bg-navy px-4 py-2.5 text-sm font-semibold text-white shadow-lift">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-xs text-navy">{step + 1}</span>
        Live demo · {st.title}
      </button>
    );

  return (
    <div className="fixed bottom-3 left-3 right-3 z-[70] animate-fadeUp sm:left-auto sm:right-4 sm:w-[400px]">
      <div className="overflow-hidden rounded-2xl bg-navy text-white shadow-2xl ring-1 ring-white/10">
        <div className="flex items-center justify-between px-4 pt-3">
          <div className="text-[11px] font-semibold uppercase tracking-[.14em] text-accent">Live demo · step {step + 1} of {STEPS.length}</div>
          <div className="flex gap-1">
            <button onClick={() => setCollapsed(true)} className="rounded-md px-2 py-0.5 text-xs text-white/60 hover:bg-white/10 hover:text-white">
              Minimise
            </button>
            <button onClick={() => s.setDemoStep(null)} className="rounded-md p-1 text-white/60 hover:bg-white/10 hover:text-white" aria-label="End demo">
              <X size={15} />
            </button>
          </div>
        </div>
        <div className="flex gap-1 px-4 pt-2.5">
          {STEPS.map((_, i) => (
            <button key={i} onClick={() => go(i)} title={STEPS[i].title} className={cx('h-1.5 flex-1 rounded-full transition', i <= step ? 'bg-accent' : 'bg-white/15 hover:bg-white/30')} />
          ))}
        </div>
        <div className="px-4 pb-3 pt-3">
          <div className="font-display text-lg font-bold">{st.title}</div>
          <div className="text-xs text-white/55">Viewing as {st.who}</div>
          <p className="mt-2.5 flex gap-2 text-[13px] leading-relaxed text-white/85">
            <Lightbulb size={15} className="mt-0.5 shrink-0 text-accent" />
            {st.say}
          </p>
          <p className="mt-2 flex gap-2 rounded-xl bg-white/[.07] p-2.5 text-[12.5px] leading-relaxed text-white/80">
            <MousePointerClick size={15} className="mt-0.5 shrink-0 text-accent" />
            {st.doThis}
          </p>
        </div>
        <div className="flex items-center justify-between border-t border-white/10 bg-black/10 px-3 py-2.5">
          <button disabled={step === 0} onClick={() => go(step - 1)} className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm text-white/70 hover:bg-white/10 disabled:opacity-30">
            <ChevronLeft size={16} /> Back
          </button>
          <button onClick={() => go(step)} className="rounded-lg px-2.5 py-1.5 text-xs text-white/50 hover:bg-white/10 hover:text-white">
            Re-open screen
          </button>
          {step < STEPS.length - 1 ? (
            <button onClick={() => go(step + 1)} className="flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-navy hover:brightness-95">
              Next <ChevronRight size={16} />
            </button>
          ) : (
            <button onClick={() => s.setDemoStep(null)} className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-navy">
              Finish
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
