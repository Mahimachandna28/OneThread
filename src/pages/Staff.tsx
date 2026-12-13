import { useState } from 'react';
import { tasksOf, useStore } from '../store/AppStore';
import { ROLE_DEPARTMENT } from '../data/users';
import { cx, daysFromToday } from '../lib/utils';
import { Footer, Tick, firstName } from '../components/bits';

const when = (iso: string) => {
  const n = daysFromToday(iso);
  if (n < 0) return { text: `${-n} ${n === -1 ? 'day' : 'days'} late`, late: true };
  if (n === 0) return { text: 'due today', late: false };
  if (n === 1) return { text: 'due tomorrow', late: false };
  return { text: `due ${new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}`, late: false };
};

export function Staff() {
  const s = useStore();
  const me = s.user!;
  const dept = ROLE_DEPARTMENT[me.role]!;
  const [tab, setTab] = useState<'todo' | 'done'>('todo');

  const all = s.cases
    .filter((c) => c.planReady && c.status !== 'Closed')
    .flatMap((c) => tasksOf(c).filter((a) => a.department === dept).map((a) => ({ a, c })))
    .sort((x, y) => x.a.dueDate.localeCompare(y.a.dueDate));
  const todo = all.filter((x) => x.a.status !== 'Completed');
  const done = all.filter((x) => x.a.status === 'Completed').reverse();
  const list = tab === 'todo' ? todo : done;

  return (
    <div className="mx-auto max-w-2xl px-5 pt-10">
      <h1 className="text-[32px] leading-tight">Hello, {firstName(me.name)}.</h1>
      <p className="mt-2 text-[17px] text-muted">
        {todo.length
          ? `Ananya has asked you to help with ${todo.length} ${todo.length === 1 ? 'thing' : 'things'}. You only see what you need for each one.`
          : 'Nothing on your list right now. Thank you!'}
      </p>

      <div className="mt-8 flex gap-6 border-b border-line" role="tablist">
        {(
          [
            ['todo', 'To do', todo.length],
            ['done', 'Done', done.length],
          ] as const
        ).map(([k, label, n]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cx('-mb-px border-b-2 pb-2.5 text-sm transition', tab === k ? 'border-sage font-medium text-ink' : 'border-transparent text-muted hover:text-ink')}
          >
            {label} <span className="text-muted">{n}</span>
          </button>
        ))}
      </div>

      <ul className="mt-2">
        {list.map(({ a, c }) => {
          const w = when(a.dueDate);
          const isDone = a.status === 'Completed';
          return (
            <li key={a.id} className={cx('animate-in border-b border-line py-4 last:border-0', s.flash === a.id && 'animate-glow')}>
              <div className="flex gap-3.5">
                <button onClick={() => s.toggleTask(c.id, a.id)} className="mt-0.5" aria-label={isDone ? `Move “${a.description}” back to your list` : `Mark “${a.description}” as done`}>
                  <Tick done={isDone} current={a.status === 'In Progress'} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className={isDone ? 'text-muted' : 'font-medium'}>{a.description}</p>
                  <p className="text-sm text-muted">
                    For {c.studentName}, {c.course} · {isDone ? 'done' : <span className={w.late ? 'text-clay' : ''}>{w.text}</span>}
                    {c.priority !== 'Standard' && !isDone && <span className={c.priority === 'Critical' ? 'text-clay' : ''}> · {c.priority.toLowerCase()} priority</span>}
                  </p>
                  {a.notes && !isDone && <p className="mt-1.5 border-l-2 border-line pl-3 text-sm italic text-muted">{a.notes}</p>}
                </div>
                {!isDone && (
                  <div className="shrink-0">
                    {a.status === 'Not Started' ? (
                      <button className="btn-quiet" onClick={() => s.startTask(c.id, a.id)}>
                        Start
                      </button>
                    ) : (
                      <span className="text-sm text-muted">Started</span>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
        {list.length === 0 && <li className="py-12 text-center text-muted">{tab === 'todo' ? 'All done. Nice work.' : 'Nothing finished yet.'}</li>}
      </ul>

      <p className="mt-8 text-sm text-muted">
        {dept === 'Counselling'
          ? 'What students tell you stays with you. Ananya only sees whether a step is done.'
          : 'Notes from other teams stay private to them. If you need to know more, ask Ananya.'}
      </p>
      <Footer />
    </div>
  );
}
