import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUp, RotateCcw, Sparkles, X } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { CRISIS, SUGGESTIONS, buildContext, offlineAnswer } from '../lib/saathi';
import { cx } from '../lib/utils';
import { firstName } from './bits';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
}
type Mode = 'checking' | 'ai' | 'offline';

/** Tiny formatter for **bold** and "- " bullet lines. */
function Rich({ text }: { text: string }) {
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <b key={i} className="font-semibold">{p.slice(2, -2)}</b> : <Fragment key={i}>{p}</Fragment>));
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) blocks.push(<ul key={blocks.length} className="my-1 list-disc space-y-0.5 pl-4">{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>);
    list = [];
  };
  text.split('\n').forEach((line) => {
    const m = line.match(/^\s*[-*•]\s+(.*)/);
    if (m) return void list.push(m[1]);
    flush();
    if (line.trim()) blocks.push(<p key={blocks.length} className="[&:not(:first-child)]:mt-1.5">{inline(line.replace(/^#+\s*/, ''))}</p>);
  });
  flush();
  return <>{blocks}</>;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Saathi() {
  const s = useStore();
  const me = s.user!;
  const key = `onethread-saathi-${me.id}`;
  const roleKey = me.role === 'student' || me.role === 'coordinator' ? me.role : 'staff';
  const greeting: Msg = {
    role: 'assistant',
    content: `Hi ${firstName(me.name)}! I’m **Saathi**, OneThread’s AI assistant. Ask me anything: about ${me.role === 'student' ? 'your support' : me.role === 'coordinator' ? 'your students' : 'your tasks'}, college life, or something else entirely.`,
  };
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) || 'null') as Msg[] | null;
      return saved?.length ? saved : [greeting];
    } catch {
      return [greeting];
    }
  });
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [mode, setMode] = useState<Mode>('checking');
  const [crisis, setCrisis] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(msgs.slice(-40)));
    } catch {
      /* ignore */
    }
  }, [msgs, key]);

  useEffect(() => {
    fetch('/api/chat')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j: { key?: boolean }) => setMode(j.key ? 'ai' : 'checking'))
      .catch(() => setMode('offline'));
  }, []);

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, waiting, open]);

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 50);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);

  const appendToLast = (chunk: string) =>
    setMsgs((m) => {
      const out = m.slice();
      out[out.length - 1] = { ...out[out.length - 1], content: out[out.length - 1].content + chunk };
      return out;
    });

  /** Built-in answer, typed out a few words at a time so it feels alive. */
  const typeOut = async (answer: string) => {
    setWaiting(false);
    setMsgs((m) => [...m, { role: 'assistant', content: '' }]);
    for (const w of answer.split(/(\s+)/)) {
      appendToLast(w);
      await sleep(14);
    }
  };

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    setText('');
    if (CRISIS.test(question)) setCrisis(true);
    const history = [...msgs, { role: 'user' as const, content: question }];
    setMsgs(history);
    setBusy(true);
    setWaiting(true);

    try {
      if (mode !== 'offline') {
        const ctl = new AbortController();
        abort.current = ctl;
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ messages: history.filter((m, i) => !(i === 0 && m.role === 'assistant')), context: buildContext(me, s.cases, s.tickets) }),
          signal: ctl.signal,
        });
        if (res.ok && res.body) {
          setMode('ai');
          setWaiting(false);
          setMsgs((m) => [...m, { role: 'assistant', content: '' }]);
          const reader = res.body.getReader();
          const dec = new TextDecoder();
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            appendToLast(dec.decode(value, { stream: true }));
          }
          return;
        }
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        if (err.error === 'busy') {
          await typeOut('Lots of people are asking me things right now. Please try again in a moment.');
          return;
        }
        // Only give up on the AI for this visit if the server has no way to reach it.
        if (err.error === 'no_key') setMode('offline');
      }
      await sleep(500);
      await typeOut(offlineAnswer(question, me, s.cases, s.tickets));
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setMode('offline');
      await typeOut(offlineAnswer(question, me, s.cases, s.tickets));
    } finally {
      setBusy(false);
      setWaiting(false);
      abort.current = null;
    }
  };

  const reset = () => {
    abort.current?.abort();
    setMsgs([greeting]);
    setCrisis(false);
    setBusy(false);
    setWaiting(false);
  };

  const onlyGreeting = msgs.length === 1;

  return (
    <>
      {/* launcher */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close Saathi' : 'Ask Saathi, the AI assistant'}
        aria-expanded={open}
        className={cx(
          'group fixed bottom-5 right-5 z-40 flex h-14 items-center gap-2 rounded-full bg-gold pl-4 pr-5 font-semibold text-[#21180B] shadow-[0_10px_30px_-8px_rgba(201,160,99,.8)] transition hover:-translate-y-0.5',
          open && 'pl-4 pr-4',
        )}
      >
        {open ? <X size={22} /> : <Sparkles size={20} />}
        {!open && <span className="hidden text-sm sm:inline">Ask Saathi</span>}
        {!open && <span className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-gold opacity-20 [animation-iteration-count:3]" />}
      </button>

      {open && (
        <section
          role="dialog"
          aria-label="Saathi, AI assistant"
          className="fixed bottom-24 right-3 z-40 flex h-[min(600px,calc(100vh-120px))] w-[min(400px,calc(100vw-24px))] animate-in flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-2xl sm:right-5"
        >
          <header className="flex items-center gap-3 bg-side px-4 py-3.5 text-white">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gold text-[#21180B]">
              <Sparkles size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight">Saathi</p>
              <p className="flex items-center gap-1.5 text-[11px] text-white/60">
                <span className={cx('h-1.5 w-1.5 rounded-full', mode === 'offline' ? 'bg-white/40' : 'bg-[#4CAF50]')} />
                {mode === 'offline' ? 'Built-in helper (AI not connected)' : 'AI assistant · powered by Claude'}
              </p>
            </div>
            <button onClick={reset} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Start a new chat" title="New chat">
              <RotateCcw size={16} />
            </button>
            <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Close">
              <X size={18} />
            </button>
          </header>

          {crisis && (
            <div className="border-b border-line bg-clay-soft px-4 py-2.5 text-xs text-clay">
              <b className="font-semibold">In danger right now?</b> Call 112. Talk to someone any time: Tele-MANAS 14416 (free, 24/7).
            </div>
          )}

          <div ref={box} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={cx('flex animate-in', m.role === 'user' ? 'justify-end' : 'justify-start gap-2')}>
                {m.role === 'assistant' && (
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-gold-soft text-gold-deep">
                    <Sparkles size={14} />
                  </span>
                )}
                <div className={cx('max-w-[85%] rounded-2xl px-3.5 py-2 text-[13.5px] leading-relaxed', m.role === 'user' ? 'rounded-br-md bg-gold-deep text-card' : 'rounded-bl-md bg-bubble')}>
                  {m.role === 'assistant' ? <Rich text={m.content || ' '} /> : <p className="whitespace-pre-wrap">{m.content}</p>}
                  {busy && !waiting && i === msgs.length - 1 && m.role === 'assistant' && <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-gold align-middle" />}
                </div>
              </div>
            ))}
            {waiting && (
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-xl bg-gold-soft text-gold-deep">
                  <Sparkles size={14} />
                </span>
                <span className="flex gap-1 rounded-2xl rounded-bl-md bg-bubble px-3.5 py-3">
                  {[0, 1, 2].map((k) => (
                    <span key={k} className="h-1.5 w-1.5 animate-dot rounded-full bg-muted" style={{ animationDelay: `${k * 0.15}s` }} />
                  ))}
                </span>
              </div>
            )}
            {onlyGreeting && (
              <div className="flex flex-wrap gap-2 pl-9">
                {SUGGESTIONS[roleKey].map((q) => (
                  <button key={q} onClick={() => ask(q)} className="rounded-xl border border-gold/50 bg-card px-3 py-1.5 text-left text-xs text-gold-deep transition hover:bg-gold-soft">
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(text);
            }}
            className="border-t border-line p-3"
          >
            <div className="flex items-end gap-2 rounded-2xl border border-line bg-paper px-3 py-1.5 focus-within:border-gold">
              <textarea
                ref={input}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void ask(text);
                  }
                }}
                rows={1}
                placeholder="Ask Saathi anything…"
                aria-label="Ask Saathi anything"
                className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent py-2 text-[13.5px] focus:outline-none"
              />
              <button disabled={!text.trim() || busy} className="mb-1 grid h-8 w-8 place-items-center rounded-xl bg-gold-deep text-card transition disabled:opacity-30" aria-label="Send">
                <ArrowUp size={16} />
              </button>
            </div>
            <p className="mt-1.5 text-center text-[10px] text-muted">Saathi is an AI and can make mistakes. {me.role === 'student' ? 'For anything urgent, contact Ananya.' : 'Check anything important before acting on it.'}</p>
          </form>
        </section>
      )}
    </>
  );
}
