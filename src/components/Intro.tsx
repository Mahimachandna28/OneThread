import { useEffect, useState } from 'react';

/**
 * Opening transition, played once each time the site is opened.
 * The name writes itself in on cream, a gold thread draws underneath, then
 * curved bands (gold-soft, gold, deep gold, night) sweep up and reveal the app.
 * Click or press any key to skip. Skipped for people who prefer reduced motion
 * and in automated browsers (add ?intro to the address to force it).
 */
const SWEEP = 1900; // when the bands start rising
const HIDE = 2750; // the last band covers the screen: drop the cream layer
const END = 3400; // bands are gone

export const INTRO_REVEAL = '2.9s'; // when page content may start its entrance

const BANDS = ['rgb(var(--gold-soft))', '#C9A063', '#8F6630', '#17171B'];

function wantsIntro() {
  try {
    if (/[?&]intro\b/.test(location.search)) return true; // ?intro forces it (handy for testing)
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.webdriver;
  } catch {
    return false;
  }
}

export function Intro() {
  const [on, setOn] = useState(wantsIntro);

  useEffect(() => {
    document.documentElement.style.setProperty('--intro', on ? INTRO_REVEAL : '0s');
    if (!on) return;
    const t = setTimeout(() => setOn(false), END);
    const skip = () => {
      document.documentElement.style.setProperty('--intro', '0s');
      setOn(false);
    };
    window.addEventListener('keydown', skip);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', skip);
    };
  }, [on]);

  if (!on) return null;

  return (
    <div
      className="ot-intro fixed inset-0 z-[100] cursor-pointer overflow-hidden"
      onClick={() => {
        document.documentElement.style.setProperty('--intro', '0s');
        setOn(false);
      }}
      aria-hidden
    >
      {/* cream stage with the name */}
      <div className="ot-stage absolute inset-0 grid place-items-center bg-cream" style={{ animationDelay: `${HIDE}ms` }}>
        <div className="ot-lift flex flex-col items-center px-6 text-center" style={{ animationDelay: `${SWEEP}ms` }}>
          <svg className="ot-pop" width="64" height="64" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="9" fill="#C9A063" />
            <path className="ot-draw" d="M7 19c4-9 7 4 9-3s5-6 9 1" stroke="#17171B" strokeWidth="2.6" fill="none" strokeLinecap="round" pathLength={1} />
          </svg>

          <h1 className="ot-write mt-6 text-[52px] font-bold leading-none tracking-tight text-ink sm:text-[88px]">
            One<span className="text-gold-deep">Thread</span>
          </h1>

          {/* the "one thread" itself, drawn under the name */}
          <svg className="mt-3 w-[min(520px,80vw)]" viewBox="0 0 520 28" preserveAspectRatio="none">
            <path
              className="ot-draw ot-draw-slow"
              d="M4 18 C 70 2, 120 30, 190 14 S 300 2, 360 16 S 470 26, 516 8"
              stroke="#C9A063"
              strokeWidth="3"
              fill="none"
              strokeLinecap="round"
              pathLength={1}
            />
          </svg>

          <p className="ot-fade mt-5 text-[15px] font-medium text-muted sm:text-lg">Tell us once. We’ll bring the right people together.</p>
        </div>
      </div>

      {/* curved bands that sweep up and uncover the site */}
      {BANDS.map((c, i) => (
        <div key={c} className="ot-band absolute left-[-15vw] top-0 h-[260vh] w-[130vw]" style={{ background: c, animationDelay: `${SWEEP + i * 90}ms` }} />
      ))}
    </div>
  );
}
