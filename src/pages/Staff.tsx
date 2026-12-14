import { AlarmClock, CalendarDays, CheckCircle2, ClipboardList } from 'lucide-react';
import { tasksOf, useStore } from '../store/AppStore';
import { ROLE_DEPARTMENT, USERS, userById } from '../data/users';
import type { SupportAction, SupportCase } from '../types';
import { cx, daysFromToday } from '../lib/utils';
import { Face, Tick, firstName, timeAgoShort } from '../components/bits';
import { ActivityCard, ActivityGroup, Banner, BannerButton, ChartCard, DateTile, PALETTE, PageTitle, Stat } from '../components/dash';

type Go = (page: string) => void;
type Item = { a: SupportAction; c: SupportCase };

const when = (iso: string) => {
  const n = daysFromToday(iso);
  if (n < 0) return { text: `${-n} ${n === -1 ? 'day' : 'days'} late`, late: true };
  if (n === 0) return { text: 'due today', late: false };
  if (n === 1) return { text: 'due tomorrow', late: false };
  return { text: `due ${new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}`, late: false };
};

function useMyTasks() {
  const s = useStore();
  const dept = ROLE_DEPARTMENT[s.user!.role]!;
  const all: Item[] = s.cases
    .filter((c) => c.planReady && c.status !== 'Closed')
    .flatMap((c) => tasksOf(c).filter((a) => a.department === dept).map((a) => ({ a, c })))
    .sort((x, y) => x.a.dueDate.localeCompare(y.a.dueDate));
  return { dept, all, todo: all.filter((x) => x.a.status !== 'Completed'), done: all.filter((x) => x.a.status === 'Completed').reverse() };
}

function TaskRow({ a, c, compact }: Item & { compact?: boolean }) {
  const s = useStore();
  const w = when(a.dueDate);
  const isDone = a.status === 'Completed';
  return (
    <li className={cx('animate-in px-4 py-3.5', s.flash === a.id && 'animate-glow')}>
      <div className="flex gap-3.5">
        <button onClick={() => s.toggleTask(c.id, a.id)} className="mt-0.5" aria-label={isDone ? `Move “${a.description}” back to your list` : `Mark “${a.description}” as done`}>
          <Tick done={isDone} current={a.status === 'In Progress'} />
        </button>
        <div className="min-w-0 flex-1">
          <p className={isDone ? 'text-muted' : 'font-medium'}>{a.description}</p>
          <p className="text-xs text-muted">
            For {c.studentName}, {c.course} · {isDone ? 'done' : <span className={w.late ? 'font-medium text-clay' : ''}>{w.text}</span>}
            {c.priority !== 'Standard' && !isDone && <span className={c.priority === 'Critical' ? 'text-clay' : ''}> · {c.priority.toLowerCase()} priority</span>}
          </p>
          {a.notes && !isDone && !compact && <p className="mt-1.5 border-l-2 border-gold/60 pl-3 text-xs italic text-muted">{a.notes}</p>}
        </div>
        {!isDone && (
          <div className="shrink-0">
            {a.status === 'Not Started' ? (
              <button className="btn-quiet" onClick={() => s.startTask(c.id, a.id)}>
                Start
              </button>
            ) : (
              <span className="rounded-lg bg-gold-soft px-2 py-1 text-[11px] font-medium text-gold-deep">Started</span>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export function StaffHome({ go }: { go: Go }) {
  const s = useStore();
  const me = s.user!;
  const { todo, done } = useMyTasks();
  const week = todo.filter((x) => daysFromToday(x.a.dueDate) <= 7 && daysFromToday(x.a.dueDate) >= 0).length;
  const late = todo.filter((x) => daysFromToday(x.a.dueDate) < 0).length;
  const today = todo.filter((x) => daysFromToday(x.a.dueDate) === 0).length;

  const byStudent = new Map<string, number>();
  todo.forEach((x) => byStudent.set(x.c.studentName, (byStudent.get(x.c.studentName) ?? 0) + 1));
  const parts = [...byStudent.entries()].map(([k, n], i) => ({ label: k, value: n, color: PALETTE[i % PALETTE.length] }));

  return (
    <>
      <PageTitle title="Dashboard" />
      <Banner
        title={`Welcome back, ${firstName(me.name)}!`}
        text={
          todo.length
            ? `Ananya has asked you to help with ${todo.length} ${todo.length === 1 ? 'thing' : 'things'}${today ? `, ${today} due today` : ''}${late ? ` and ${late} running late` : ''}. You only see what you need for each one.`
            : 'Nothing on your list right now. Thank you!'
        }
        face={me}
      >
        <BannerButton onClick={() => go('tasks')}>Open my tasks</BannerButton>
        <BannerButton onClick={() => go('done')}>See what’s done</BannerButton>
      </Banner>

      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon={ClipboardList} value={todo.length} label="To do" onClick={() => go('tasks')} />
        <Stat icon={CalendarDays} value={week} label="Due soon" onClick={() => go('tasks')} />
        <Stat icon={AlarmClock} value={late} label="Running late" tone={late ? 'alert' : undefined} onClick={() => go('tasks')} />
        <Stat icon={CheckCircle2} value={done.length} label="Done" onClick={() => go('done')} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <div>
          <ChartCard
            title="Your open tasks by student"
            right={`${todo.length} tasks`}
            parts={parts}
            caption="Open tasks by student"
            center={
              <span>
                <span className="block text-[28px] font-semibold leading-none">{todo.length}</span>
                <span className="text-xs text-muted">to do</span>
              </span>
            }
          />
        </div>
        <div className="panel p-0">
          <div className="flex items-baseline justify-between px-5 pb-1 pt-5">
            <h2 className="text-[15px]">Next up</h2>
            <button onClick={() => go('tasks')} className="text-xs font-medium text-gold-deep hover:underline">
              View all
            </button>
          </div>
          <ul className="divide-y divide-line">
            {todo.slice(0, 3).map((x) => (
              <TaskRow key={x.a.id} {...x} compact />
            ))}
            {todo.length === 0 && <li className="px-5 py-8 text-center text-muted">All done. Nice work.</li>}
          </ul>
        </div>
      </div>
    </>
  );
}

export function StaffTasks({ done: showDone }: { done?: boolean }) {
  const { dept, todo, done } = useMyTasks();
  const list = showDone ? done : todo;
  return (
    <>
      <PageTitle title={showDone ? 'Done' : 'My tasks'} sub={showDone ? 'Things you’ve finished. Tick one again to move it back.' : 'Tick a task when it’s done. Ananya and the student see it straight away.'} />
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card shadow-soft">
        {list.map((x) => (
          <TaskRow key={x.a.id} {...x} />
        ))}
        {list.length === 0 && <li className="py-12 text-center text-muted">{showDone ? 'Nothing finished yet.' : 'All done. Nice work.'}</li>}
      </ul>
      <p className="mt-6 text-xs text-muted">
        {dept === 'Counselling'
          ? 'What students tell you stays with you. Ananya only sees whether a step is done.'
          : 'Notes from other teams stay private to them. If you need to know more, ask Ananya.'}
      </p>
    </>
  );
}

export function StaffAside({ go }: { go: Go }) {
  const s = useStore();
  const { dept, todo, done } = useMyTasks();
  const ananya = userById('u-ananya')!;
  const plans = s.cases
    .filter((c) => c.planReady && c.status !== 'Closed' && c.team.includes(dept))
    .flatMap((c) => c.timeline.filter((e) => e.kind === 'plan').map((e) => ({ e, c })))
    .sort((a, b) => b.e.date.localeCompare(a.e.date))
    .slice(0, 3);
  return (
    <>
      <h2 className="mb-6 text-xl">My activity</h2>
      <ActivityGroup title="Due soon" onAll={() => go('tasks')} empty="Nothing due.">
        {todo.slice(0, 3).map(({ a, c }) => (
          <ActivityCard key={a.id} lead={<DateTile iso={a.dueDate} />} title={a.description} sub={`${c.studentName} · ${when(a.dueDate).text}`} onClick={() => go('tasks')} />
        ))}
      </ActivityGroup>
      <ActivityGroup title="From Ananya" empty="New plans from Ananya show up here.">
        {plans.map(({ e, c }, i) => (
          <ActivityCard key={e.id} dot={i === 0} lead={<Face name={ananya.name} color={ananya.color} size={36} />} title={`Plan for ${c.studentName}`} sub={`Shared ${timeAgoShort(e.date)}`} onClick={() => go('tasks')} />
        ))}
      </ActivityGroup>
      <ActivityGroup title="Recently done" onAll={() => go('done')} empty="Nothing finished yet.">
        {done.slice(0, 3).map(({ a, c }) => {
          const st = USERS.find((u) => u.name === c.studentName);
          return <ActivityCard key={a.id} lead={<Face name={c.studentName} color={st?.color} size={36} />} title={a.description} sub={c.studentName} />;
        })}
      </ActivityGroup>
    </>
  );
}
