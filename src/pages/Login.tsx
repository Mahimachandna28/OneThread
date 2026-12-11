import { ArrowRight, CheckCircle2, Info, Network, Play, RotateCcw, ShieldCheck, UserRoundCheck } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { DEMO_LOGINS, ROLE_LABEL, userById } from '../data/users';
import { PROMISE, TAGLINE, Wordmark } from '../components/Brand';
import { Avatar, Button } from '../components/ui';
import { startDemo } from '../components/DemoGuide';

export function Login() {
  const s = useStore();
  const pillars = [
    { icon: UserRoundCheck, title: 'One coordinator', text: 'A named person who stays responsible for the whole journey, not a ticket passed between desks.' },
    { icon: Network, title: 'One shared plan', text: 'Faculty, Finance, Counselling and Student Affairs work from one joint support plan.' },
    { icon: ShieldCheck, title: 'Need-to-know by design', text: 'Consent-led sharing. Each team sees only what its role requires.' },
  ];
  return (
    <div className="flex min-h-screen flex-col bg-canvas lg:flex-row">
      {/* left: story */}
      <section className="relative overflow-hidden bg-navy px-6 py-8 text-white sm:px-10 lg:flex lg:w-[46%] lg:flex-col lg:py-10">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-accent/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 -left-24 h-[420px] w-[420px] rounded-full bg-[#2f6d8f]/30 blur-3xl" />
        <Wordmark light />
        <div className="relative mt-10 lg:mt-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/80 ring-1 ring-white/15">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Track 03 · Joined-Up Case Management
          </div>
          <h1 className="mt-5 font-display text-[34px] font-bold leading-[1.1] tracking-tight sm:text-[44px]">
            One Student.
            <br />
            One Coordinator.
            <br />
            <span className="text-accent">One Connected Team.</span>
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-white/70">
            OneThread connects students, faculty mentors, counsellors, finance and student affairs around one shared view of a student's support. {PROMISE}
          </p>
          <div className="mt-8 grid gap-3">
            {pillars.map((p) => (
              <div key={p.title} className="flex gap-3 rounded-2xl bg-white/[.05] p-3.5 ring-1 ring-white/10">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent">
                  <p.icon size={18} />
                </div>
                <div>
                  <div className="text-sm font-semibold">{p.title}</div>
                  <div className="text-[13px] leading-snug text-white/60">{p.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative mt-8 text-[11px] text-white/40 lg:mt-auto lg:pt-10">{TAGLINE} · Prototype for demonstration</div>
      </section>

      {/* right: role select */}
      <section className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-xl">
          <div className="rounded-3xl border border-slate-200/70 bg-white p-6 shadow-card sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-navy">Choose a demo role</h2>
                <p className="mt-1 text-sm text-slate-500">One-click access. No passwords. Every portal shares the same live case data.</p>
              </div>
            </div>
            <Button variant="accent" size="lg" icon={Play} className="mt-5 w-full" onClick={() => startDemo(s)}>
              START LIVE DEMO: guided 8-step walkthrough
            </Button>
            <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <div className="h-px flex-1 bg-slate-200" /> or enter a portal <div className="h-px flex-1 bg-slate-200" />
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {DEMO_LOGINS.map(({ userId, blurb }) => {
                const u = userById(userId)!;
                return (
                  <button
                    key={userId}
                    onClick={() => s.login(userId)}
                    className="group flex items-start gap-3 rounded-2xl border border-slate-200 p-3.5 text-left transition hover:-translate-y-0.5 hover:border-forest/40 hover:shadow-card"
                  >
                    <Avatar userId={userId} size={38} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-navy">{u.name}</span>
                        <ArrowRight size={15} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-forest" />
                      </div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-forest">{u.role === 'student' ? 'Student portal' : ROLE_LABEL[u.role]}</div>
                      <div className="mt-0.5 text-xs leading-snug text-slate-500">{blurb}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-4 flex flex-col items-start justify-between gap-3 px-1 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2 text-xs text-slate-500">
              <Info size={14} className="mt-0.5 shrink-0" />
              All people, cases and figures are fictional sample data. Runs entirely in the browser with no backend or external APIs.
            </div>
            <button onClick={s.resetDemo} className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy">
              <RotateCcw size={13} /> Reset demo
            </button>
          </div>
          <div className="mt-6 hidden items-center justify-center gap-5 text-xs text-slate-400 sm:flex">
            {['Shared case view', 'Consent-led sharing', 'Closure review'].map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-forest" /> {t}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
