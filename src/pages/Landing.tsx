import { ArrowRight, GraduationCap, LayoutGrid, Users } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { userById } from '../data/users';
import { Avatar } from '../components/ui';
import { LogoMark } from '../components/Brand';

const STAFF = ['u-arjun', 'u-priya', 'u-neha', 'u-meera'];

function Thread() {
  // three strands (academic, money, wellbeing) pulled into one line
  return (
    <svg viewBox="0 0 400 220" className="w-full max-w-md" aria-hidden>
      {[
        ['M10 40 C 140 40, 170 110, 260 110', '#83D66C'],
        ['M10 110 C 120 110, 170 110, 260 110', '#9ED8F5'],
        ['M10 180 C 140 180, 170 110, 260 110', '#F9A8D4'],
      ].map(([d, c], i) => (
        <path key={i} d={d} stroke={c} strokeWidth="5" fill="none" strokeLinecap="round" strokeDasharray="300" className="animate-draw" style={{ animationDelay: `${i * 0.25}s` }} />
      ))}
      <path d="M260 110 H 380" stroke="#83D66C" strokeWidth="7" strokeLinecap="round" />
      <circle cx="380" cy="110" r="12" fill="#83D66C" />
      {[
        [10, 40, 'Classes'],
        [10, 110, 'Money'],
        [10, 180, 'Wellbeing'],
      ].map(([x, y, t]) => (
        <g key={t as string}>
          <circle cx={x as number} cy={y as number} r="7" fill="#fff" />
          <text x={(x as number) + 16} y={(y as number) - 12} fill="rgba(255,255,255,.65)" fontSize="13" fontFamily="Inter, sans-serif">{t}</text>
        </g>
      ))}
      <text x="300" y="148" fill="#fff" fontSize="13" fontFamily="Inter, sans-serif">One plan</text>
    </svg>
  );
}

export function Landing() {
  const s = useStore();
  const tile = 'group flex w-full items-center gap-4 rounded-3xl border border-slate-200 bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-forest/40 hover:shadow-lift';
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="relative flex flex-col justify-between overflow-hidden bg-navy px-8 py-10 text-white sm:px-14">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="flex items-center gap-2.5">
          <LogoMark size={36} />
          <span className="font-display text-xl font-bold">One<span className="text-accent">Thread</span></span>
        </div>
        <div className="relative my-12">
          <h1 className="max-w-lg font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
            One student.<br />One coordinator.<br /><span className="text-accent">One connected team.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-white/65">Students ask for help once. Every department works from the same plan.</p>
          <div className="mt-10"><Thread /></div>
        </div>
        <p className="text-sm text-white/40">Demo with sample data</p>
      </section>

      <section className="flex items-center justify-center bg-canvas px-6 py-12">
        <div className="w-full max-w-md animate-fadeUp">
          <h2 className="font-display text-2xl font-bold text-navy">Choose a view</h2>
          <p className="mt-1 text-slate-500">You can switch any time from the top bar.</p>
          <div className="mt-7 space-y-3">
            <button className={tile} onClick={() => s.login('u-rahul')}>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-blue-600"><GraduationCap size={22} /></div>
              <div className="flex-1">
                <div className="font-semibold text-navy">Student</div>
                <div className="text-sm text-slate-500">Rahul asks for help and follows his progress</div>
              </div>
              <ArrowRight size={18} className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-forest" />
            </button>
            <button className={tile} onClick={() => s.login('u-ananya')}>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-forest-soft text-forest"><LayoutGrid size={22} /></div>
              <div className="flex-1">
                <div className="font-semibold text-navy">Coordinator</div>
                <div className="text-sm text-slate-500">Ananya runs every case from one board</div>
              </div>
              <ArrowRight size={18} className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-forest" />
            </button>
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-50 text-violet-600"><Users size={22} /></div>
                <div>
                  <div className="font-semibold text-navy">Department staff</div>
                  <div className="text-sm text-slate-500">See only the tasks assigned to you</div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {STAFF.map((id) => {
                  const u = userById(id)!;
                  return (
                    <button key={id} onClick={() => s.login(id)} className="flex items-center gap-2 rounded-2xl border border-slate-100 px-3 py-2 text-left transition hover:border-forest/40 hover:bg-forest-soft/40">
                      <Avatar userId={id} size={28} />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-navy">{u.name.replace('Dr. ', '')}</div>
                        <div className="text-xs text-slate-500">{u.department}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
