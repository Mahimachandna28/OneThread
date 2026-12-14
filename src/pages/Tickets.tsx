import { useState } from 'react';
import { Building2, ChevronDown, CircleHelp, GraduationCap, IdCard, KeyRound, Send, Ticket as TicketIcon, Wallet, type LucideIcon } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { TICKET_TOPICS } from '../data/seed';
import { USERS } from '../data/users';
import type { Ticket, TicketStatus, TicketTopic } from '../types';
import { cx } from '../lib/utils';
import { Face, firstName, shortDate, timeAgoShort } from '../components/bits';
import { PageTitle } from '../components/dash';

const TOPIC_ICON: Record<TicketTopic, LucideIcon> = {
  'Fees & payments': Wallet,
  'Exams & results': GraduationCap,
  'ID card & documents': IdCard,
  'Hostel & campus': Building2,
  'Portal & login': KeyRound,
  'Something else': CircleHelp,
};

const STATUS_STYLE: Record<TicketStatus, string> = {
  Open: 'bg-gold-soft text-gold-deep',
  'In progress': 'bg-[#5B8DEF]/15 text-[#4A7BE0]',
  Resolved: 'bg-sage-soft text-sage-deep',
};

export const openTickets = (t: Ticket[]) => t.filter((x) => x.status !== 'Resolved');

function StatusPill({ status }: { status: TicketStatus }) {
  return <span className={cx('shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold', STATUS_STYLE[status])}>{status}</span>;
}

/** One ticket: a summary row that opens to show the details, the updates and a reply box. */
function TicketCard({ t, staff, open, onToggle }: { t: Ticket; staff: boolean; open: boolean; onToggle: () => void }) {
  const s = useStore();
  const [reply, setReply] = useState('');
  const Icon = TOPIC_ICON[t.topic];
  const student = USERS.find((u) => u.name === t.studentName);
  const send = () => {
    s.replyTicket(t.id, reply);
    setReply('');
  };

  return (
    <li className={cx('rounded-2xl border bg-card transition', open ? 'border-gold shadow-soft' : 'border-line hover:border-gold/60')}>
      <button onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
        {staff ? (
          <Face name={t.studentName} color={student?.color} size={38} />
        ) : (
          <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-xl bg-gold-soft text-gold-deep">
            <Icon size={18} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-semibold">{t.subject}</span>
            {t.urgent && t.status !== 'Resolved' && <span className="shrink-0 rounded-md bg-clay-soft px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-clay">Urgent</span>}
          </span>
          <span className="block truncate text-xs text-muted">
            {t.id} · {staff ? `${t.studentName} · ` : ''}
            {t.topic} · {timeAgoShort(t.updatedAt)}
          </span>
        </span>
        <StatusPill status={t.status} />
        <ChevronDown size={16} className={cx('shrink-0 text-muted transition', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="animate-in border-t border-line px-4 pb-4 pt-3">
          <p className="text-[13px] leading-relaxed">{t.details}</p>
          <p className="mt-1 text-[11px] text-muted">Raised {shortDate(t.createdAt)}</p>

          <ul className="mt-4 space-y-2.5">
            {t.updates.map((u) => (
              <li key={u.id} className={cx('flex', u.by === t.studentName ? 'justify-end' : 'justify-start')}>
                <div className={cx('max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px]', u.by === t.studentName ? 'rounded-br-md bg-gold-deep text-card' : 'rounded-bl-md bg-bubble')}>
                  <p>{u.text}</p>
                  <p className={cx('mt-0.5 text-[10px]', u.by === t.studentName ? 'text-card/70' : 'text-muted')}>
                    {firstName(u.by)} · {timeAgoShort(u.date)}
                  </p>
                </div>
              </li>
            ))}
            {!t.updates.length && <li className="text-xs text-muted">{staff ? 'No replies yet. Let them know you’ve got it.' : 'No updates yet. Ananya usually picks tickets up the same day.'}</li>}
          </ul>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="mt-3 flex gap-2"
          >
            <input value={reply} onChange={(e) => setReply(e.target.value)} className="input flex-1" placeholder={staff ? `Reply to ${firstName(t.studentName)}…` : 'Add a note or reply…'} aria-label="Reply to this ticket" />
            <button className="btn px-3" disabled={!reply.trim()} aria-label="Send reply">
              <Send size={15} />
            </button>
          </form>

          <div className="mt-3 flex flex-wrap gap-2">
            {staff && t.status === 'Open' && (
              <button className="btn-quiet" onClick={() => s.setTicketStatus(t.id, 'In progress', `Hi ${firstName(t.studentName)}, I’m looking into this now.`)}>
                Start working on it
              </button>
            )}
            {t.status !== 'Resolved' && (
              <button className="btn-quiet" onClick={() => s.setTicketStatus(t.id, 'Resolved', staff ? 'This is sorted now. Reply here if anything’s still not right.' : 'All sorted now, thank you!')}>
                {staff ? 'Mark resolved' : 'It’s sorted, close it'}
              </button>
            )}
            {t.status === 'Resolved' && (
              <button className="btn-quiet" onClick={() => s.setTicketStatus(t.id, 'Open', staff ? undefined : 'This still isn’t fixed, sorry.')}>
                Reopen
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

/* ---------- student ---------- */
export function StudentTickets() {
  const s = useStore();
  const me = s.user!;
  const mine = s.tickets.filter((t) => t.studentName === me.name);
  const [topic, setTopic] = useState<TicketTopic | null>(null);
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [urgent, setUrgent] = useState(false);
  const [openId, setOpenId] = useState<string | null>(mine.find((t) => t.status !== 'Resolved')?.id ?? null);
  const can = !!topic && subject.trim().length > 3;

  return (
    <>
      <PageTitle title="Raise a ticket" sub="For quick, practical things: a fee receipt, a hall ticket, a broken fan. For anything bigger or more personal, use Ask for help." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <form
          className="panel h-fit"
          onSubmit={(e) => {
            e.preventDefault();
            if (!can || !topic) return;
            const id = s.raiseTicket({ topic, subject: subject.trim(), details: details.trim() || subject.trim(), urgent });
            setTopic(null);
            setSubject('');
            setDetails('');
            setUrgent(false);
            setOpenId(id);
          }}
        >
          <p className="label">What’s it about?</p>
          <div className="grid grid-cols-2 gap-2">
            {TICKET_TOPICS.map((k) => {
              const Icon = TOPIC_ICON[k];
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTopic(k)}
                  aria-pressed={topic === k}
                  className={cx('flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[13px] transition', topic === k ? 'border-gold bg-gold-soft font-medium' : 'border-line bg-card hover:border-gold')}
                >
                  <Icon size={16} className="shrink-0 text-gold-deep" />
                  {k}
                </button>
              );
            })}
          </div>

          <label className="mt-5 block">
            <span className="label block">Subject</span>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className="input" placeholder="For example: Hall ticket not showing" maxLength={80} />
          </label>
          <label className="mt-4 block">
            <span className="label block">Details (optional)</span>
            <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={4} className="input leading-relaxed" placeholder="Anything that helps: dates, room number, what you’ve tried…" />
          </label>
          <label className="mt-4 flex cursor-pointer items-center gap-2.5">
            <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} className="accent-[#C9A063]" />
            <span>It’s urgent: I need this in the next day or two</span>
          </label>
          <button className="btn mt-5 inline-flex items-center gap-2 px-6 py-2.5" disabled={!can}>
            <TicketIcon size={16} /> Raise ticket
          </button>
          {!topic && subject && <p className="mt-2 text-xs text-muted">Pick what it’s about first.</p>}
        </form>

        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-base">My tickets</h2>
            <span className="text-sm text-muted">{openTickets(mine).length} open</span>
          </div>
          {mine.length ? (
            <ul className="space-y-2.5">
              {mine.map((t) => (
                <TicketCard key={t.id} t={t} staff={false} open={openId === t.id} onToggle={() => setOpenId(openId === t.id ? null : t.id)} />
              ))}
            </ul>
          ) : (
            <p className="panel text-muted">No tickets yet. Anything you raise shows up here with its updates.</p>
          )}
        </section>
      </div>
    </>
  );
}

/* ---------- coordinator ---------- */
const FILTERS = ['Open', 'In progress', 'Resolved', 'All'] as const;

export function CoordTickets() {
  const s = useStore();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('Open');
  const [openId, setOpenId] = useState<string | null>(null);
  const count = (f: (typeof FILTERS)[number]) => (f === 'All' ? s.tickets.length : s.tickets.filter((t) => t.status === f).length);
  const list = s.tickets
    .filter((t) => filter === 'All' || t.status === filter)
    .sort((a, b) => Number(b.urgent && b.status !== 'Resolved') - Number(a.urgent && a.status !== 'Resolved') || b.updatedAt.localeCompare(a.updatedAt));

  return (
    <>
      <PageTitle title="Tickets" sub="Quick, practical requests from students. Pick one up, reply, and mark it resolved." />
      <div role="tablist" aria-label="Filter tickets" className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={cx('rounded-xl border px-3.5 py-1.5 text-[13px] transition', filter === f ? 'border-gold bg-gold-soft font-semibold' : 'border-line bg-card hover:border-gold')}
          >
            {f} <span className="ml-1 text-muted">{count(f)}</span>
          </button>
        ))}
      </div>
      {list.length ? (
        <ul className="max-w-3xl space-y-2.5">
          {list.map((t) => (
            <TicketCard key={t.id} t={t} staff open={openId === t.id} onToggle={() => setOpenId(openId === t.id ? null : t.id)} />
          ))}
        </ul>
      ) : (
        <p className="panel max-w-3xl text-muted">Nothing here. Nicely done.</p>
      )}
    </>
  );
}
