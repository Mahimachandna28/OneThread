import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useStore } from '../store/AppStore';
import type { SupportCase } from '../types';
import { cx, initials } from '../lib/utils';

export const firstName = (name: string) => (name.startsWith('Dr.') ? name.split(' ').slice(0, 2).join(' ') : name.split(' ')[0]);
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
export const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="9" fill="#C9A063" />
      <path d="M7 19c4-9 7 4 9-3s5-6 9 1" stroke="#17171B" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Face({ name, color, size = 36, ring }: { name: string; color?: string; size?: number; ring?: boolean }) {
  return (
    <span
      className={cx('grid shrink-0 place-items-center rounded-full font-semibold text-white', ring && 'ring-2 ring-card')}
      style={{ width: size, height: size, background: color ?? '#9A8F80', fontSize: size * 0.36 }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function Section({ title, aside, children, className }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('mt-8', className)}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-base">{title}</h2>
        {aside && <div className="text-sm text-muted">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const t = new Date();
  const y = new Date();
  y.setDate(t.getDate() - 1);
  if (d.toDateString() === t.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
};

/** A plain conversation between a student and their coordinator. */
export function Thread({ c, otherName, placeholder, tall }: { c: SupportCase; otherName: string; placeholder: string; tall?: boolean }) {
  const { user, sendMessage, typing } = useStore();
  const [text, setText] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const msgs = c.timeline.filter((e) => e.kind === 'message').sort((a, b) => a.date.localeCompare(b.date));
  // the typing dots stand for the coordinator's demo reply, so only the student sees them
  const isTyping = typing === c.id && user?.name === c.studentName;

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' });
  }, [msgs.length, isTyping]);

  const send = () => {
    if (!text.trim()) return;
    sendMessage(c.id, text);
    setText('');
  };

  let lastDay = '';
  return (
    <div className="flex flex-col rounded-2xl border border-line bg-card shadow-soft">
      <div ref={box} className={cx('min-h-[180px] space-y-3 overflow-y-auto px-4 py-4', tall ? 'max-h-[calc(100vh-260px)]' : 'max-h-[420px]')}>
        {msgs.length === 0 && <p className="py-8 text-center text-sm text-muted">No messages yet. Say hello to {firstName(otherName)}.</p>}
        {msgs.map((m) => {
          const mine = m.actor === user?.name;
          const day = dayLabel(m.date);
          const showDay = day !== lastDay;
          lastDay = day;
          return (
            <div key={m.id}>
              {showDay && <p className="my-3 text-center text-xs text-muted">{day}</p>}
              <div className={cx('flex animate-in', mine ? 'justify-end' : 'justify-start')}>
                <div className={cx('max-w-[82%] rounded-2xl px-3.5 py-2', mine ? 'rounded-br-md bg-gold-deep text-card' : 'rounded-bl-md bg-bubble text-ink')}>
                  {!mine && <p className="text-xs font-medium text-muted">{firstName(m.actor)}</p>}
                  <p className="whitespace-pre-wrap">{m.detail}</p>
                  <p className={cx('mt-0.5 text-right text-[11px]', mine ? 'opacity-70' : 'text-muted')}>{clock(m.date)}</p>
                </div>
              </div>
            </div>
          );
        })}
        {isTyping && (
          <div className="flex animate-in items-center gap-2 text-sm text-muted">
            <span className="flex gap-1 rounded-2xl rounded-bl-md bg-bubble px-3.5 py-3">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-1.5 w-1.5 animate-dot rounded-full bg-muted" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </span>
            {firstName(otherName)} is typing
          </div>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex items-end gap-2 border-t border-line p-2.5"
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          rows={1}
          placeholder={placeholder}
          aria-label="Write a message"
          className="max-h-32 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 focus:outline-none"
        />
        <button className="btn" disabled={!text.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={cx('animate-in rounded-xl px-4 py-2.5 text-sm text-white shadow-lg', t.tone === 'warn' ? 'bg-[#B04028]' : 'bg-side')}>
          {t.text}
        </div>
      ))}
    </div>
  );
}

/** A small round tick or an empty circle. */
export function Tick({ done, current }: { done: boolean; current?: boolean }) {
  return (
    <span
      className={cx(
        'grid h-5 w-5 shrink-0 place-items-center rounded-full border',
        done ? 'border-sage bg-sage text-white' : current ? 'border-gold bg-card' : 'border-line bg-card',
      )}
      aria-hidden
    >
      {done && (
        <svg width="11" height="11" viewBox="0 0 12 12">
          <path d="M2.5 6.2 5 8.6l4.5-5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {!done && current && <span className="h-2 w-2 rounded-full bg-gold" />}
    </span>
  );
}

export const timeAgoShort = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
};
