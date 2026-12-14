import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { DEMO_LOGINS, ROLE_LABEL, userById } from '../data/users';
import { Face, Mark } from '../components/bits';

const NOTE: Record<string, string> = {
  'u-rahul': 'Second-year B.Com student. Asked for help two weeks ago.',
  'u-ananya': 'Rahul’s coordinator. Keeps everyone on the same page.',
  'u-arjun': 'Faculty mentor',
  'u-priya': 'Finance and scholarships',
  'u-neha': 'Student counsellor',
  'u-meera': 'Student affairs and housing',
};

/** Staggered entrance, timed to start as the opening transition clears. */
const rise = (d: number) => ({ style: { '--d': `${d}s` } as CSSProperties });

export function Landing() {
  const { login, reset } = useStore();
  const person = (id: string, big = false) => {
    const u = userById(id)!;
    return (
      <button key={id} onClick={() => login(id)} className="group flex w-full items-center gap-3.5 rounded-2xl border border-line bg-card px-3.5 py-3 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-gold">
        <Face name={u.name} color={u.color} size={big ? 44 : 36} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{u.name}</span>
          <span className="block text-xs text-muted">{NOTE[id] ?? ROLE_LABEL[u.role]}</span>
        </span>
        <ArrowRight size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-gold-deep" />
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-side p-3 lg:flex lg:gap-3">
      <div className="flex flex-col px-5 py-8 text-white lg:w-[46%] lg:px-12 lg:py-12">
        <div {...rise(0)} className="ot-rise flex items-center gap-2.5">
          <Mark size={34} />
          <span className="text-xl font-bold tracking-tight">OneThread</span>
        </div>
        <div className="my-auto py-10">
          <p {...rise(0.08)} className="ot-rise text-xs font-medium uppercase tracking-[0.2em] text-gold">Student support, joined up</p>
          <h1 {...rise(0.16)} className="ot-rise mt-4 text-[34px] font-semibold leading-[1.15] text-white sm:text-[44px]">
            Tell us once.
            <br />
            <span className="text-gold">We’ll bring the right people together.</span>
          </h1>
          <p {...rise(0.28)} className="ot-rise mt-5 max-w-md text-[15px] text-white/60">
            When life gets hard at college, it’s rarely just one thing. OneThread gives every student one person to talk to, and one plan that their mentor, the finance office and counselling all share.
          </p>
          <div {...rise(0.38)} className="ot-rise mt-8 flex flex-wrap gap-x-8 gap-y-3 text-[13px] text-white/70">
            <span>
              <b className="block text-2xl font-semibold text-white">1</b>coordinator per student
            </span>
            <span>
              <b className="block text-2xl font-semibold text-white">4</b>teams on one plan
            </span>
            <span>
              <b className="block text-2xl font-semibold text-white">0</b>times you repeat yourself
            </span>
          </div>
        </div>
      </div>

      <div {...rise(0.2)} className="ot-rise rounded-[28px] bg-paper px-5 py-8 sm:px-10 lg:flex-1 lg:overflow-y-auto lg:py-12">
        <div className="mx-auto max-w-lg">
          <h2 className="text-2xl">Choose who you are</h2>
          <p className="mt-1 text-muted">Everyone here is made up. Pick a person to see OneThread through their eyes.</p>

          <p className="label mt-8">Student</p>
          {person('u-rahul', true)}

          <p className="label mt-7">Staff</p>
          <div className="space-y-2.5">
            {person('u-ananya', true)}
            <div className="grid gap-2.5 sm:grid-cols-2">{DEMO_LOGINS.slice(2).map((l) => person(l.userId))}</div>
          </div>

          <p className="mt-10 text-xs text-muted">
            Nothing leaves this browser.{' '}
            <button onClick={reset} className="link">
              Start fresh
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
