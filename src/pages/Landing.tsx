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

export function Landing() {
  const { login, reset } = useStore();
  const person = (id: string, big = false) => {
    const u = userById(id)!;
    return (
      <button
        key={id}
        onClick={() => login(id)}
        className="group flex w-full items-center gap-3.5 rounded-lg px-3 py-3 text-left transition hover:bg-white"
      >
        <Face name={u.name} color={u.color} size={big ? 42 : 34} />
        <span className="min-w-0 flex-1">
          <span className={big ? 'block text-[17px]' : 'block'}>{u.name}</span>
          <span className="block text-sm text-muted">{NOTE[id] ?? ROLE_LABEL[u.role]}</span>
        </span>
        <span className="text-muted transition group-hover:translate-x-0.5 group-hover:text-sage" aria-hidden>
          →
        </span>
      </button>
    );
  };

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-xl px-5 pb-16 pt-14 sm:pt-20">
        <div className="flex items-center gap-2.5">
          <Mark size={30} />
          <span className="font-serif text-xl">OneThread</span>
        </div>

        <h1 className="mt-10 text-[34px] leading-tight sm:text-[42px]">
          Tell us once.
          <br />
          <span className="text-sage">We’ll bring the right people together.</span>
        </h1>
        <p className="mt-4 max-w-md text-muted">
          When life gets hard at college, it’s rarely just one thing. OneThread gives every student one person to talk to, and one plan that
          their mentor, the finance office and counselling all share.
        </p>

        <p className="label mt-12">See it as a student</p>
        <div className="-mx-3">{person('u-rahul', true)}</div>

        <p className="label mt-8">See it as staff</p>
        <div className="-mx-3">
          {person('u-ananya', true)}
          <div className="mt-1 grid sm:grid-cols-2">{DEMO_LOGINS.slice(2).map((l) => person(l.userId))}</div>
        </div>

        <p className="mt-12 border-t border-line pt-5 text-xs text-muted">
          A demo. Everyone here is made up, and nothing leaves this browser.{' '}
          <button onClick={reset} className="link">
            Start fresh
          </button>
        </p>
      </div>
    </div>
  );
}
