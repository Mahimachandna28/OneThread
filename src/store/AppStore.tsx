import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type {
  Category,
  ClosureReview,
  Department,
  Feedback,
  FollowUp,
  InternalNote,
  Priority,
  Role,
  SupportAction,
  SupportCase,
  TimelineEvent,
} from '../types';
import { buildSeedCases, caseIdFor, SEED_NEXT_CASE_NUMBER } from '../data/seed';
import { userById, userName } from '../data/users';
import { nowIso, uid, fmtDate } from '../lib/utils';

export type Screen =
  // student
  | 'student-home'
  | 'student-request'
  | 'student-journey'
  | 'student-team'
  | 'student-feedback'
  // coordinator
  | 'overview'
  | 'cases'
  | 'case'
  | 'departments'
  | 'followups'
  | 'insights'
  | 'safeguarding'
  // department roles
  | 'dept-tasks';

export type CaseTab = 'overview' | 'assessment' | 'plan' | 'followups' | 'notes' | 'feedback';

export interface NewRequest {
  studentName: string;
  studentId: string;
  course: string;
  year: string;
  categories: Category[];
  description: string;
  contactMethod: SupportCase['contactMethod'];
  urgency: SupportCase['urgency'];
  privateConversation: boolean;
  consent: boolean;
}

interface PersistedState {
  version: number;
  cases: SupportCase[];
  nextCaseNumber: number;
  userId: string | null;
  screen: Screen;
  caseId: string | null;
  studentCaseId: string | null; // which of the student's cases they're viewing
}

interface Toast {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warn';
}

const STORAGE_KEY = 'onethread-demo-v1';
const VERSION = 3;

const initialState = (): PersistedState => ({
  version: VERSION,
  cases: buildSeedCases(),
  nextCaseNumber: SEED_NEXT_CASE_NUMBER,
  userId: null,
  screen: 'overview',
  caseId: null,
  studentCaseId: null,
});

const load = (): PersistedState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed.version === VERSION && Array.isArray(parsed.cases)) return parsed;
    }
  } catch {
    /* storage unavailable — fall back to in-memory demo */
  }
  return initialState();
};

export const homeFor = (role: Role): Screen =>
  role === 'student' ? 'student-home' : role === 'coordinator' ? 'overview' : 'dept-tasks';

const event = (
  title: string,
  detail: string,
  actor: string,
  kind: TimelineEvent['kind'],
  visibility: TimelineEvent['visibility'] = 'student',
): TimelineEvent => ({ id: uid('ev'), date: nowIso(), title, detail, actor, kind, visibility });

function useStoreValue() {
  const [state, setState] = useState<PersistedState>(load);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [demoStep, setDemoStep] = useState<number | null>(null);
  const [flash, setFlash] = useState<string | null>(null); // id of a recently changed item, for highlight
  const [caseTab, setCaseTab] = useState<CaseTab>('overview');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);

  // keep multiple browser tabs (e.g. student + coordinator side by side) in sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const incoming = JSON.parse(e.newValue) as PersistedState;
        setState((s) => ({ ...s, cases: incoming.cases, nextCaseNumber: incoming.nextCaseNumber }));
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toast = useCallback((text: string, tone: Toast['tone'] = 'success') => {
    const id = uid('t');
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  const user = state.userId ? userById(state.userId) ?? null : null;
  const actorName = user?.name ?? 'System';

  const mutateCase = useCallback((caseId: string, fn: (c: SupportCase) => void) => {
    setState((s) => ({
      ...s,
      cases: s.cases.map((c) => {
        if (c.id !== caseId) return c;
        const draft = structuredClone(c);
        fn(draft);
        draft.updatedAt = nowIso();
        return draft;
      }),
    }));
  }, []);

  /* ---------------- navigation & session ---------------- */
  const navigate = useCallback((screen: Screen, caseId?: string | null, tab?: CaseTab) => {
    if (screen === 'case') setCaseTab(tab ?? 'overview');
    setState((s) => ({ ...s, screen, caseId: caseId === undefined ? s.caseId : caseId }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const login = useCallback((userId: string, screen?: Screen, caseId?: string | null, tab?: CaseTab) => {
    const u = userById(userId);
    if (!u) return;
    if (tab) setCaseTab(tab);
    setState((s) => ({ ...s, userId, screen: screen ?? homeFor(u.role), caseId: caseId === undefined ? s.caseId : caseId }));
    window.scrollTo({ top: 0 });
  }, []);

  const logout = useCallback(() => setState((s) => ({ ...s, userId: null })), []);

  const setStudentCase = useCallback((id: string) => setState((s) => ({ ...s, studentCaseId: id })), []);

  const resetDemo = useCallback(() => {
    const fresh = initialState();
    setState((s) => ({ ...fresh, userId: s.userId, screen: s.userId ? homeFor(userById(s.userId)!.role) : fresh.screen }));
    toast('Demo reset — all data restored to the original scenario.', 'info');
  }, [toast]);

  /* ---------------- STEP 1: student submits ---------------- */
  const submitRequest = useCallback(
    (r: NewRequest): string => {
      const id = caseIdFor(state.nextCaseNumber);
      const now = nowIso();
      const multi = r.categories.length > 1 || r.categories.includes('Multiple or interconnected issues');
      const suggested: Priority = r.urgency === 'Urgent (today)' ? 'High' : multi ? 'High' : 'Standard';
      const c: SupportCase = {
        id,
        studentId: r.studentId,
        studentName: r.studentName,
        course: r.course,
        year: r.year,
        email: `${r.studentName.toLowerCase().replace(/[^a-z ]/g, '').replace(/ /g, '.')}@student.demo-university.edu`,
        categories: r.categories,
        concerns: [],
        description: r.description,
        urgency: r.urgency,
        priority: suggested,
        status: 'New',
        coordinator: 'u-ananya',
        contactMethod: r.contactMethod,
        privateConversation: r.privateConversation,
        consent: {
          given: r.consent,
          date: now,
          scope: 'Share relevant information with assigned departments on a need-to-know basis.',
        },
        createdAt: now,
        updatedAt: now,
        assessed: false,
        planReady: false,
        team: ['Coordinator'],
        actions: [],
        followUps: [],
        timeline: [
          event('Support request submitted', `You asked for help with: ${r.categories.join(', ')}.`, r.studentName, 'submitted'),
          event('Coordinator assigned', 'Ananya Mehta (duty coordinator) will look after your whole support journey.', 'OneThread', 'assigned'),
          event(
            'Auto-triage suggestion',
            `Suggested priority ${suggested} from urgency "${r.urgency}" and ${r.categories.length} categor${r.categories.length > 1 ? 'ies' : 'y'}. Coordinator must confirm.`,
            'OneThread',
            'note',
            'staff',
          ),
        ],
        notes: [],
      };
      setState((s) => ({ ...s, cases: [c, ...s.cases], nextCaseNumber: s.nextCaseNumber + 1, studentCaseId: id }));
      setFlash(id);
      return id;
    },
    [state.nextCaseNumber],
  );

  /* ---------------- STEP 4–5: assessment & team ---------------- */
  const assessCase = useCallback(
    (caseId: string, p: { priority: Priority; concerns: string[]; team: Department[]; note?: string }) => {
      mutateCase(caseId, (c) => {
        const prev = c.priority;
        c.priority = p.priority;
        c.concerns = p.concerns;
        const added = p.team.filter((d) => !c.team.includes(d));
        c.team = Array.from(new Set<Department>(['Coordinator', ...p.team]));
        if (!c.assessed) {
          c.assessed = true;
          c.timeline.push(event('Needs assessed', 'Your coordinator has reviewed your needs and is preparing your support plan.', actorName, 'assessed'));
        }
        if (c.status === 'New') c.status = 'Under Assessment';
        if (prev !== p.priority || !c.timeline.some((t) => t.title.startsWith('Priority set')))
          c.timeline.push(event(`Priority set: ${p.priority}`, p.note || 'Priority confirmed after assessment.', actorName, 'assessed', 'staff'));
        if (added.length)
          c.timeline.push(event('Departments added to the case team', added.join(', '), actorName, 'assigned', 'staff'));
        if (p.priority === 'Critical') {
          c.timeline.push(
            event('Escalated — critical pathway', 'Immediate escalation to qualified professionals. Not waiting for the weekly case meeting.', actorName, 'escalation', 'staff'),
          );
        }
      });
      setFlash(caseId);
      toast(p.priority === 'Critical' ? 'Critical pathway activated — escalate immediately.' : 'Assessment saved.', p.priority === 'Critical' ? 'warn' : 'success');
    },
    [mutateCase, actorName, toast],
  );

  const publishPlan = useCallback(
    (caseId: string) => {
      mutateCase(caseId, (c) => {
        c.planReady = true;
        if (c.status === 'New' || c.status === 'Under Assessment') c.status = 'In Progress';
        const depts = Array.from(new Set(c.actions.map((a) => a.department))).filter((d) => d !== 'Coordinator');
        c.timeline.push(
          event('Joint support plan prepared', `${depts.join(', ') || 'Your coordinator'} ${depts.length > 1 ? 'each have' : 'has'} agreed actions on one shared plan.`, actorName, 'plan'),
        );
      });
      toast('Support plan shared with the case team. Departments can now see their actions.');
    },
    [mutateCase, actorName, toast],
  );

  /* ---------------- STEP 5–7: actions ---------------- */
  const addAction = useCallback(
    (caseId: string, a: Omit<SupportAction, 'id' | 'updatedAt'>) => {
      const id = uid('act');
      mutateCase(caseId, (c) => {
        c.actions.push({ ...a, id, updatedAt: nowIso() });
        if (!c.team.includes(a.department)) c.team.push(a.department);
        c.timeline.push(event(`Action assigned to ${a.department}`, `${a.description} — ${userName(a.owner)}, due ${fmtDate(a.dueDate)}`, actorName, 'action', 'staff'));
      });
      setFlash(id);
      toast(`Action assigned to ${a.department} (${userName(a.owner)}).`);
    },
    [mutateCase, actorName, toast],
  );

  const updateAction = useCallback(
    (caseId: string, actionId: string, patch: Partial<SupportAction>, opts?: { silent?: boolean }) => {
      let allDone = false;
      mutateCase(caseId, (c) => {
        const a = c.actions.find((x) => x.id === actionId);
        if (!a) return;
        const before = a.status;
        Object.assign(a, patch, { updatedAt: nowIso() });
        if (patch.status && patch.status !== before) {
          if (patch.status === 'Completed') a.completedAt = nowIso();
          c.timeline.push(event(`${a.department}: ${a.description}`, `Status changed ${before} → ${patch.status}`, actorName, 'action', 'staff'));
          if (patch.status === 'Completed' && a.department !== 'Coordinator')
            c.timeline.push(event(`${a.department} completed an action`, a.studentFacing, actorName, 'action', 'student'));
          if (patch.status === 'In Progress' && before === 'Not Started' && a.department !== 'Coordinator')
            c.timeline.push(event(`${a.department} started work`, a.studentFacing, actorName, 'action', 'student'));
        }
        if (patch.dueDate && !patch.status)
          c.timeline.push(event('Due date changed', `${a.description} → ${fmtDate(patch.dueDate)}`, actorName, 'action', 'staff'));
        allDone = c.actions.length > 0 && c.actions.every((x) => x.status === 'Completed');
      });
      setFlash(actionId);
      if (!opts?.silent) {
        if (patch.status === 'Completed')
          toast(allDone ? 'Action completed. All actions done — case stays open until a closure review.' : 'Action marked complete. Coordinator view updated.');
        else if (patch.status) toast(`Status updated to "${patch.status}".`);
        else toast('Action updated.');
      }
    },
    [mutateCase, actorName, toast],
  );

  const removeAction = useCallback(
    (caseId: string, actionId: string) => {
      mutateCase(caseId, (c) => {
        c.actions = c.actions.filter((a) => a.id !== actionId);
      });
      toast('Action removed.', 'info');
    },
    [mutateCase, toast],
  );

  const escalateAction = useCallback(
    (caseId: string, actionId: string, reason: string) => {
      mutateCase(caseId, (c) => {
        const a = c.actions.find((x) => x.id === actionId);
        if (!a) return;
        a.escalated = true;
        a.priority = a.priority === 'Standard' ? 'High' : a.priority;
        c.timeline.push(event(`Delay escalated: ${a.department}`, `${a.description}. ${reason}`, actorName, 'escalation', 'staff'));
        c.notes.push({ id: uid('note'), date: nowIso(), author: userByIdSafe(actorName), restrictedTo: 'Case team', text: `Escalated delay on "${a.description}" to ${a.department} lead. ${reason}` });
      });
      toast('Delay escalated to the department lead.', 'warn');
    },
    [mutateCase, actorName, toast],
  );

  /* ---------------- STEP 9: follow-ups ---------------- */
  const scheduleFollowUp = useCallback(
    (caseId: string, f: Omit<FollowUp, 'id' | 'status' | 'createdBy'>) => {
      mutateCase(caseId, (c) => {
        c.followUps.push({ ...f, id: uid('fu'), status: 'Scheduled', createdBy: state.userId ?? 'u-ananya' });
        c.timeline.push(event('Follow-up scheduled', `${f.mode} with your coordinator on ${fmtDate(f.date)} — ${f.purpose}`, actorName, 'followup'));
        const sched = c.actions.find((a) => a.department === 'Coordinator' && /follow-up/i.test(a.description) && a.status !== 'Completed');
        if (sched) {
          sched.status = 'Completed';
          sched.completedAt = nowIso();
          sched.updatedAt = nowIso();
        }
        if (c.actions.filter((a) => a.department !== 'Coordinator').every((a) => a.status === 'Completed') && c.status === 'In Progress')
          c.status = 'Awaiting Follow-up';
      });
      toast('Follow-up scheduled. The student can now see it in their portal.');
    },
    [mutateCase, actorName, toast, state.userId],
  );

  const updateFollowUp = useCallback(
    (caseId: string, fuId: string, patch: Partial<FollowUp>, kind: 'outcome' | 'reschedule' | 'missed') => {
      mutateCase(caseId, (c) => {
        const f = c.followUps.find((x) => x.id === fuId);
        if (!f) return;
        Object.assign(f, patch);
        if (kind === 'outcome') c.timeline.push(event('Coordinator check-in completed', 'Your coordinator recorded how things are going.', actorName, 'followup'));
        if (kind === 'reschedule') c.timeline.push(event('Follow-up rescheduled', `New date: ${fmtDate(patch.date)}`, actorName, 'followup'));
        if (kind === 'missed') c.timeline.push(event('Follow-up missed', 'Coordinator to re-contact student.', actorName, 'followup', 'staff'));
        if (kind === 'outcome' && c.status === 'Awaiting Follow-up') c.status = 'In Progress';
      });
      toast(kind === 'reschedule' ? 'Follow-up rescheduled.' : kind === 'missed' ? 'Marked as missed — re-contact the student.' : 'Outcome recorded.', kind === 'missed' ? 'warn' : 'success');
    },
    [mutateCase, actorName, toast],
  );

  /* ---------------- notes, feedback, messages ---------------- */
  const addNote = useCallback(
    (caseId: string, text: string, restrictedTo: InternalNote['restrictedTo']) => {
      mutateCase(caseId, (c) => {
        c.notes.push({ id: uid('note'), date: nowIso(), author: state.userId ?? 'u-ananya', text, restrictedTo });
      });
      toast('Internal note added (not visible to the student).');
    },
    [mutateCase, toast, state.userId],
  );

  const requestUpdate = useCallback(
    (caseId: string, message: string) => {
      mutateCase(caseId, (c) => {
        c.updateRequested = nowIso();
        c.timeline.push(event('You asked for an update', message || 'Update requested.', c.studentName, 'message'));
      });
      toast('Your message has been added to your case for your coordinator.');
    },
    [mutateCase, toast],
  );

  const submitFeedback = useCallback(
    (caseId: string, f: Omit<Feedback, 'date'>) => {
      mutateCase(caseId, (c) => {
        c.feedback = { ...f, date: nowIso() };
        c.timeline.push(event('Feedback received', 'Thank you for telling us how the support worked for you.', c.studentName, 'feedback'));
        const col = c.actions.find((a) => a.department === 'Coordinator' && /feedback/i.test(a.description));
        if (col) {
          col.status = 'Completed';
          col.completedAt = nowIso();
        }
        if (c.status !== 'Closed') c.status = 'Awaiting Review';
      });
      setFlash(caseId);
      toast('Feedback submitted. Your coordinator will review it before anything is closed.');
    },
    [mutateCase, toast],
  );

  /* ---------------- STEP 12: closure review ---------------- */
  const closureReview = useCallback(
    (caseId: string, r: Omit<ClosureReview, 'date' | 'reviewer'>) => {
      mutateCase(caseId, (c) => {
        c.closure = { ...r, date: nowIso(), reviewer: state.userId ?? 'u-ananya' };
        if (r.outcome === 'Closed') {
          c.status = 'Closed';
          c.actions.forEach((a) => {
            if (a.department === 'Coordinator' && a.status !== 'Completed') {
              a.status = 'Completed';
              a.completedAt = nowIso();
            }
          });
          c.timeline.push(event('Case closed after review', 'Your coordinator confirmed your needs were met. You can reach out again any time.', actorName, 'closure'));
        } else {
          c.status = 'In Progress';
          c.timeline.push(event('Support continues', 'Your coordinator reviewed your case and is keeping it open so remaining needs are addressed.', actorName, 'closure'));
          c.timeline.push(event('Closure review: kept open', r.summary, actorName, 'closure', 'staff'));
        }
      });
      toast(r.outcome === 'Closed' ? 'Case closed after review.' : 'Case kept open — unresolved needs remain.', r.outcome === 'Closed' ? 'success' : 'info');
    },
    [mutateCase, actorName, toast, state.userId],
  );

  const reopenCase = useCallback(
    (caseId: string) => {
      mutateCase(caseId, (c) => {
        c.status = 'In Progress';
        c.timeline.push(event('Case reopened', 'Your coordinator reopened your case.', actorName, 'closure'));
      });
      toast('Case reopened.', 'info');
    },
    [mutateCase, actorName, toast],
  );

  const setCaseCoordinator = useCallback(
    (caseId: string, coordId: string) => {
      mutateCase(caseId, (c) => {
        c.coordinator = coordId;
        c.timeline.push(event('Coordinator assigned', `${userName(coordId)} is now your coordinator.`, actorName, 'assigned'));
      });
      toast(`Coordinator set to ${userName(coordId)}.`);
    },
    [mutateCase, actorName, toast],
  );

  return {
    ...state,
    user,
    toasts,
    toast,
    flash,
    demoStep,
    setDemoStep,
    caseTab,
    setCaseTab,
    navigate,
    login,
    logout,
    setStudentCase,
    resetDemo,
    submitRequest,
    assessCase,
    publishPlan,
    addAction,
    updateAction,
    removeAction,
    escalateAction,
    scheduleFollowUp,
    updateFollowUp,
    addNote,
    requestUpdate,
    submitFeedback,
    closureReview,
    reopenCase,
    setCaseCoordinator,
  };
}

// map an actor display-name back to a user id for notes (fallback to coordinator)
const userByIdSafe = (name: string) => {
  const map: Record<string, string> = { 'Ananya Mehta': 'u-ananya', 'Vikram Rao': 'u-vikram' };
  return map[name] ?? 'u-ananya';
};

export type Store = ReturnType<typeof useStoreValue>;
const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside provider');
  return s;
}

export function useCase(id: string | null | undefined) {
  const { cases } = useStore();
  return cases.find((c) => c.id === id) ?? null;
}
