import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Category, Department, FollowUp, Feedback, Priority, SupportCase, TimelineEvent, Ticket, TicketStatus } from '../types';
import { buildSeedCases, buildSeedTickets, caseIdFor, SEED_NEXT_CASE_NUMBER, SEED_NEXT_TICKET_NUMBER, ticketIdFor } from '../data/seed';
import { ACTION_TEMPLATES, DEPT_DEFAULT_OWNER, userById } from '../data/users';
import { dayOffset, fmtDate, nowIso, uid } from '../lib/utils';

export interface NewRequest {
  categories: Category[];
  description: string;
  urgency: SupportCase['urgency'];
  contactMethod: SupportCase['contactMethod'];
  privateConversation: boolean;
}

export type Column = 'new' | 'planning' | 'active' | 'followup' | 'closed';

export const columnOf = (c: SupportCase): Column =>
  c.status === 'New'
    ? 'new'
    : c.status === 'Under Assessment'
      ? 'planning'
      : c.status === 'In Progress'
        ? 'active'
        : c.status === 'Closed'
          ? 'closed'
          : 'followup';

/** Department tasks only; the coordinator's own work is shown separately. */
export const tasksOf = (c: SupportCase) => c.actions.filter((a) => a.department !== 'Coordinator');

export const closureChecks = (c: SupportCase) => {
  const t = tasksOf(c);
  return [
    { label: 'All tasks done', ok: t.length > 0 && t.every((a) => a.status === 'Completed') },
    { label: 'Check-in held', ok: c.followUps.some((f) => f.status === 'Completed') },
    { label: 'Student feedback in', ok: !!c.feedback },
  ];
};

interface State {
  version: number;
  cases: SupportCase[];
  next: number;
  userId: string | null;
  seen: Record<string, string>;
  tickets: Ticket[];
  nextTicket: number;
}

interface Toast {
  id: string;
  text: string;
  tone: 'ok' | 'warn';
}

const KEY = 'onethread-v3';
const VERSION = 1;
const fresh = (): State => ({ version: VERSION, cases: buildSeedCases(), next: SEED_NEXT_CASE_NUMBER, userId: null, seen: {}, tickets: buildSeedTickets(), nextTicket: SEED_NEXT_TICKET_NUMBER });

const load = (): State => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null') as State | null;
    // saves from before tickets existed get the demo tickets added
    if (s && s.version === VERSION && Array.isArray(s.cases)) return Array.isArray(s.tickets) ? s : { ...s, tickets: buildSeedTickets(), nextTicket: SEED_NEXT_TICKET_NUMBER };
  } catch {
    /* storage unavailable: run in memory */
  }
  return fresh();
};

const ev = (title: string, detail: string, actor: string, kind: TimelineEvent['kind'], visibility: TimelineEvent['visibility'] = 'student'): TimelineEvent => ({
  id: uid('ev'),
  date: nowIso(),
  title,
  detail,
  actor,
  kind,
  visibility,
});

const DEMO_STUDENTS = [
  { name: 'Meher Kaur', course: 'B.Sc Biology', year: 'First Year', cats: ['Accommodation and campus support'] as Category[], text: 'My hostel roommate situation is making it hard to study.' },
  { name: 'Aditya Rao', course: 'B.Com', year: 'Third Year', cats: ['Financial assistance'] as Category[], text: 'I lost my part-time job and might not cover next month’s fees.' },
  { name: 'Sara Thomas', course: 'B.A. History', year: 'Second Year', cats: ['Academic difficulties', 'Emotional wellbeing'] as Category[], text: 'I failed a midterm and I’m feeling overwhelmed.' },
  { name: 'Nikhil Jain', course: 'B.Tech Civil', year: 'First Year', cats: ['Health-related assistance'] as Category[], text: 'I have a back injury and can’t sit through long labs.' },
];

function useStoreValue() {
  const [state, setState] = useState<State>(load);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [flash, setFlash] = useState<string | null>(null);
  const [typing, setTyping] = useState<string | null>(null);
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('onethread-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const setTheme = useCallback((t: 'light' | 'dark') => {
    setThemeState(t);
    document.documentElement.classList.toggle('dark', t === 'dark');
    try {
      localStorage.setItem('onethread-theme', t);
    } catch {
      /* ignore */
    }
  }, []);
  const live = useRef(state);
  const replyNo = useRef(0);
  live.current = state;

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);

  // keep two open tabs (e.g. student + coordinator) in sync
  useEffect(() => {
    const on = (e: StorageEvent) => {
      if (e.key !== KEY || !e.newValue) return;
      try {
        const s = JSON.parse(e.newValue) as State;
        setState((p) => ({ ...p, cases: s.cases, next: s.next, tickets: s.tickets ?? p.tickets, nextTicket: s.nextTicket ?? p.nextTicket }));
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, []);

  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = uid('t');
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const user = state.userId ? userById(state.userId) ?? null : null;
  const me = user?.name ?? 'Staff';

  const edit = useCallback((id: string, fn: (c: SupportCase) => void) => {
    setState((s) => ({
      ...s,
      cases: s.cases.map((c) => {
        if (c.id !== id) return c;
        const d = structuredClone(c);
        fn(d);
        d.updatedAt = nowIso();
        return d;
      }),
    }));
    setFlash(id);
  }, []);

  const login = useCallback((userId: string | null) => setState((s) => ({ ...s, userId })), []);
  const markSeen = useCallback(() => setState((s) => (s.userId ? { ...s, seen: { ...s.seen, [s.userId]: nowIso() } } : s)), []);
  const reset = useCallback(() => {
    setState((s) => ({ ...fresh(), userId: s.userId }));
    toast('Demo reset');
  }, [toast]);

  /* ---------- student ---------- */
  const submitRequest = useCallback(
    (r: NewRequest, who = { name: 'Rahul Sharma', course: 'B.Com', year: 'Second Year', studentId: 'STU-24-BC-0417' }) => {
      let id = '';
      setState((s) => {
        id = caseIdFor(s.next);
        const multi = r.categories.length > 1;
        const c: SupportCase = {
          id,
          studentId: who.studentId,
          studentName: who.name,
          course: who.course,
          year: who.year,
          email: `${who.name.toLowerCase().replace(/ /g, '.')}@student.demo-university.edu`,
          categories: r.categories,
          concerns: [],
          description: r.description,
          urgency: r.urgency,
          priority: r.urgency === 'Urgent (today)' || multi ? 'High' : 'Standard',
          status: 'New',
          coordinator: 'u-ananya',
          contactMethod: r.contactMethod,
          privateConversation: r.privateConversation,
          consent: { given: true, date: nowIso(), scope: 'Share with assigned departments on a need-to-know basis.' },
          createdAt: nowIso(),
          updatedAt: nowIso(),
          assessed: false,
          planReady: false,
          team: ['Coordinator'],
          actions: [],
          followUps: [],
          timeline: [
            ev('Request sent', 'Your request reached the support team.', who.name, 'submitted'),
            ev('Ananya is looking after you', 'She’ll be your one point of contact from here.', 'OneThread', 'assigned'),
          ],
          notes: [],
        };
        return { ...s, cases: [c, ...s.cases], next: s.next + 1 };
      });
      setTimeout(() => setFlash(id), 0);
      return caseIdFor(state.next);
    },
    [state.next],
  );

  const simulateRequest = useCallback(() => {
    const p = DEMO_STUDENTS[state.next % DEMO_STUDENTS.length];
    submitRequest(
      { categories: p.cats, description: p.text, urgency: 'Soon (this week)', contactMethod: 'Email', privateConversation: false },
      { name: p.name, course: p.course, year: p.year, studentId: `STU-DEMO-${state.next}` },
    );
    toast(`${p.name} just asked for help`);
  }, [state.next, submitRequest, toast]);

  const submitFeedback = useCallback(
    (id: string, f: Omit<Feedback, 'date'>) => {
      edit(id, (c) => {
        c.feedback = { ...f, date: nowIso() };
        if (c.status !== 'Closed') c.status = 'Awaiting Review';
        c.timeline.push(ev('Feedback sent', 'Thanks! Your coordinator will review it.', c.studentName, 'feedback'));
      });
      toast('Thank you. Ananya will read this.');
    },
    [edit, toast],
  );

  const requestUpdate = useCallback(
    (id: string) => {
      edit(id, (c) => {
        c.updateRequested = nowIso();
        c.timeline.push(ev('You asked for an update', 'Your coordinator has been notified.', c.studentName, 'message'));
      });
      toast('Ananya has been notified');
    },
    [edit, toast],
  );

  /* ---------- coordinator ---------- */
  const review = useCallback(
    (id: string) =>
      edit(id, (c) => {
        if (c.assessed) return;
        c.assessed = true;
        if (c.status === 'New') c.status = 'Under Assessment';
        c.timeline.push(ev('Needs reviewed', 'Your coordinator is putting a plan together.', me, 'assessed'));
      }),
    [edit, me],
  );

  const setPriority = useCallback(
    (id: string, p: Priority) => {
      edit(id, (c) => {
        c.priority = p;
        if (!c.assessed) {
          c.assessed = true;
          c.status = 'Under Assessment';
          c.timeline.push(ev('Needs reviewed', 'Your coordinator is putting a plan together.', me, 'assessed'));
        }
        c.timeline.push(ev(`Priority: ${p}`, p === 'Critical' ? 'Escalated to qualified professionals immediately.' : 'Priority confirmed.', me, p === 'Critical' ? 'escalation' : 'assessed', 'staff'));
      });
      if (p === 'Critical') toast('Critical: escalate to the on-call counsellor now', 'warn');
    },
    [edit, me, toast],
  );

  const toggleDept = useCallback(
    (id: string, d: Department) => {
      edit(id, (c) => {
        if (!c.assessed) {
          c.assessed = true;
          if (c.status === 'New') c.status = 'Under Assessment';
          c.timeline.push(ev('Needs reviewed', 'Your coordinator is putting a plan together.', me, 'assessed'));
        }
        const has = c.team.includes(d);
        if (has) {
          if (c.actions.some((a) => a.department === d && a.status !== 'Not Started')) return;
          c.team = c.team.filter((x) => x !== d);
          c.actions = c.actions.filter((a) => a.department !== d);
        } else {
          c.team.push(d);
          ACTION_TEMPLATES[d].slice(0, 2).forEach((t, i) =>
            c.actions.push({
              id: uid('act'),
              department: d,
              owner: DEPT_DEFAULT_OWNER[d],
              description: t.description,
              studentFacing: t.studentFacing,
              dueDate: dayOffset(3 + i * 4),
              priority: c.priority,
              status: 'Not Started',
              notes: '',
              updatedAt: nowIso(),
            }),
          );
        }
      });
    },
    [edit, me],
  );

  const addTask = useCallback(
    (id: string, d: Department, text: string) =>
      edit(id, (c) => {
        if (!c.team.includes(d)) c.team.push(d);
        c.actions.push({
          id: uid('act'),
          department: d,
          owner: DEPT_DEFAULT_OWNER[d],
          description: text,
          studentFacing: text,
          dueDate: dayOffset(5),
          priority: c.priority,
          status: 'Not Started',
          notes: '',
          updatedAt: nowIso(),
        });
      }),
    [edit],
  );

  const removeTask = useCallback((id: string, actionId: string) => edit(id, (c) => void (c.actions = c.actions.filter((a) => a.id !== actionId))), [edit]);

  const sharePlan = useCallback(
    (id: string) => {
      edit(id, (c) => {
        c.planReady = true;
        c.status = 'In Progress';
        const depts = Array.from(new Set(tasksOf(c).map((a) => a.department)));
        c.timeline.push(ev('Your plan is ready', `${depts.join(', ')} ${depts.length > 1 ? 'are' : 'is'} now working on it.`, me, 'plan'));
      });
      toast('Plan shared with the team');
    },
    [edit, me, toast],
  );

  const toggleTask = useCallback(
    (id: string, actionId: string) => {
      let done = false;
      edit(id, (c) => {
        const a = c.actions.find((x) => x.id === actionId);
        if (!a) return;
        const before = a.status;
        a.status = a.status === 'Completed' ? 'In Progress' : 'Completed';
        a.updatedAt = nowIso();
        done = a.status === 'Completed';
        if (done) {
          a.completedAt = nowIso();
          c.timeline.push(ev(`${a.department} finished a step`, a.studentFacing, me, 'action'));
        } else if (before === 'Completed') c.timeline.push(ev(`${a.department} reopened a task`, a.description, me, 'action', 'staff'));
      });
      setFlash(actionId);
      toast(done ? 'Marked as done. Ananya can see it now.' : 'Moved back to your list');
    },
    [edit, me, toast],
  );

  const startTask = useCallback(
    (id: string, actionId: string) =>
      edit(id, (c) => {
        const a = c.actions.find((x) => x.id === actionId);
        if (!a || a.status !== 'Not Started') return;
        a.status = 'In Progress';
        a.updatedAt = nowIso();
        c.timeline.push(ev(`${a.department} started work`, a.studentFacing, me, 'action'));
      }),
    [edit, me],
  );

  const scheduleCheckIn = useCallback(
    (id: string, date: string, mode: FollowUp['mode']) => {
      edit(id, (c) => {
        c.followUps.push({ id: uid('fu'), date, mode, purpose: 'See how things are going', status: 'Scheduled', createdBy: state.userId ?? 'u-ananya' });
        if (tasksOf(c).every((a) => a.status === 'Completed') && c.status === 'In Progress') c.status = 'Awaiting Follow-up';
        c.timeline.push(ev('Check-in booked', `${mode} on ${fmtDate(date)}`, me, 'followup'));
      });
      toast('Check-in booked. The student can see it.');
    },
    [edit, me, toast, state.userId],
  );

  const completeCheckIn = useCallback(
    (id: string, fuId: string) => {
      edit(id, (c) => {
        const f = c.followUps.find((x) => x.id === fuId);
        if (!f) return;
        f.status = 'Completed';
        f.outcome = 'Check-in held';
        if (c.status === 'In Progress') c.status = 'Awaiting Follow-up';
        c.timeline.push(ev('Check-in done', 'Your coordinator checked how things are going.', me, 'followup'));
      });
      toast('Check-in marked done');
    },
    [edit, me, toast],
  );

  const closeCase = useCallback(
    (id: string) => {
      edit(id, (c) => {
        c.status = 'Closed';
        c.closure = { date: nowIso(), reviewer: state.userId ?? 'u-ananya', outcome: 'Closed', summary: 'Needs met after review.' };
        c.timeline.push(ev('All done', 'Your case was closed after a final review. You can ask for help again anytime.', me, 'closure'));
      });
      toast('Case closed. Nicely done.');
    },
    [edit, me, toast, state.userId],
  );

  const reopen = useCallback(
    (id: string) =>
      edit(id, (c) => {
        c.status = 'In Progress';
        c.timeline.push(ev('Case reopened', 'Your coordinator reopened your case.', me, 'closure'));
      }),
    [edit, me],
  );

  /* ---------- messages ---------- */
  const say = useCallback((id: string, text: string, actor: string) => edit(id, (c) => void c.timeline.push(ev('Message', text, actor, 'message'))), [edit]);

  const REPLIES = [
    (n: string) => `Thanks ${n}, I've seen this. Let me check with the team and I'll get back to you today.`,
    () => `Noted. I'll pass it on to the right person, and only the part they need to know.`,
    () => `Of course. Message me here any time, even if it feels like something small.`,
  ];

  /** Demo only: the coordinator "types" for a moment, then replies. */
  const coordinatorSays = useCallback(
    (id: string, text: string, who = 'Ananya Mehta') => {
      setTimeout(() => setTyping(id), 1000);
      setTimeout(() => {
        setTyping(null);
        say(id, text, who);
      }, 3400);
    },
    [say],
  );

  const sendMessage = useCallback(
    (id: string, text: string) => {
      const t = text.trim();
      if (!t || !user) return;
      say(id, t, user.name);
      if (user.role !== 'student') return;
      // demo only: the coordinator replies after a short pause
      const c = live.current.cases.find((x) => x.id === id);
      const coord = userById(c?.coordinator ?? 'u-ananya')?.name ?? 'Ananya Mehta';
      const reply = REPLIES[replyNo.current++ % REPLIES.length](user.name.split(' ')[0]);
      coordinatorSays(id, reply, coord);
    },
    [say, user, coordinatorSays],
  );

  /* ---------- quick tickets ---------- */
  const editTicket = useCallback((id: string, fn: (t: Ticket) => void) => {
    setState((s) => ({
      ...s,
      tickets: s.tickets.map((t) => {
        if (t.id !== id) return t;
        const d = structuredClone(t);
        fn(d);
        d.updatedAt = nowIso();
        return d;
      }),
    }));
  }, []);

  const replyTicket = useCallback(
    (id: string, text: string, by = me) => {
      const t = text.trim();
      if (t) editTicket(id, (k) => void k.updates.push({ id: uid('tu'), date: nowIso(), by, text: t }));
    },
    [editTicket, me],
  );

  const setTicketStatus = useCallback(
    (id: string, status: TicketStatus, note?: string) => {
      editTicket(id, (k) => {
        k.status = status;
        if (note) k.updates.push({ id: uid('tu'), date: nowIso(), by: me, text: note });
      });
      toast(status === 'Resolved' ? `${id} marked resolved` : `${id} is ${status.toLowerCase()}`);
    },
    [editTicket, me, toast],
  );

  const raiseTicket = useCallback(
    (r: Pick<Ticket, 'topic' | 'subject' | 'details' | 'urgent'>) => {
      const id = ticketIdFor(live.current.nextTicket);
      const now = nowIso();
      setState((s) => ({
        ...s,
        nextTicket: s.nextTicket + 1,
        tickets: [{ ...r, id, studentName: me, status: 'Open', createdAt: now, updatedAt: now, updates: [] }, ...s.tickets],
      }));
      toast(`Ticket ${id} raised. Ananya will pick it up.`);
      // demo only: the coordinator picks it up after a short pause
      setTimeout(() => {
        editTicket(id, (k) => {
          if (k.status !== 'Open') return;
          k.status = 'In progress';
          k.updates.push({ id: uid('tu'), date: nowIso(), by: 'Ananya Mehta', text: r.urgent ? 'Got it. I’m on this today and will update you within a few hours.' : 'Got it, thanks. I’ve passed this to the right office and will update you here.' });
        });
      }, 4000);
      return id;
    },
    [me, toast, editTicket],
  );

  const setStatus = useCallback((id: string, status: SupportCase['status']) => edit(id, (c) => void (c.status = status)), [edit]);

  return {
    ...state,
    setStatus,
    raiseTicket,
    replyTicket,
    setTicketStatus,
    user,
    toasts,
    toast,
    flash,
    typing,
    theme,
    setTheme,
    sendMessage,
    coordinatorSays,
    login,
    markSeen,
    reset,
    submitRequest,
    simulateRequest,
    submitFeedback,
    requestUpdate,
    review,
    setPriority,
    toggleDept,
    addTask,
    removeTask,
    sharePlan,
    toggleTask,
    startTask,
    scheduleCheckIn,
    completeCheckIn,
    closeCase,
    reopen,
  };
}

export type Store = ReturnType<typeof useStoreValue>;
const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useStoreValue()}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside provider');
  return s;
}
