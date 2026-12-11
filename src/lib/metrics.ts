import type { Category, Department, SupportCase } from '../types';
import { daysFromToday } from './utils';

export interface ActionRef {
  caseId: string;
  c: SupportCase;
  a: SupportCase['actions'][number];
}

export const liveActions = (cases: SupportCase[]): ActionRef[] =>
  cases.flatMap((c) => (c.status !== 'Closed' && c.planReady ? c.actions.map((a) => ({ caseId: c.id, c, a })) : []));

export function computeMetrics(cases: SupportCase[]) {
  const active = cases.filter((c) => c.status !== 'Closed');
  const acts = liveActions(cases);
  const deptActs = acts.filter((x) => x.a.department !== 'Coordinator');
  const scheduled = cases.flatMap((c) => (c.status !== 'Closed' ? c.followUps.filter((f) => f.status === 'Scheduled').map((f) => ({ c, f })) : []));
  return {
    total: cases.length,
    active: active.length,
    newRequests: cases.filter((c) => c.status === 'New').length,
    highPriority: active.filter((c) => c.priority !== 'Standard').length,
    critical: active.filter((c) => c.priority === 'Critical').length,
    pendingDept: deptActs.filter((x) => x.a.status !== 'Completed').length,
    overdue: acts.filter((x) => x.a.status !== 'Completed' && daysFromToday(x.a.dueDate) < 0),
    followUpsDue: scheduled.filter(({ f }) => daysFromToday(f.date) <= 0),
    followUpsUpcoming: scheduled.sort((a, b) => a.f.date.localeCompare(b.f.date)),
    awaitingReview: cases.filter((c) => c.status === 'Awaiting Review').length,
    awaitingFeedback: active.filter((c) => !c.feedback && c.followUps.some((f) => f.status === 'Completed') && c.actions.filter((a) => a.department !== 'Coordinator').every((a) => a.status === 'Completed')),
    closed: cases.filter((c) => c.status === 'Closed').length,
  };
}

export const countBy = <T, K extends string>(items: T[], key: (t: T) => K | K[]) => {
  const out = {} as Record<K, number>;
  items.forEach((i) => {
    const k = key(i);
    (Array.isArray(k) ? k : [k]).forEach((kk) => (out[kk] = (out[kk] ?? 0) + 1));
  });
  return out;
};

export const deptWorkload = (cases: SupportCase[]) => {
  const depts: Department[] = ['Faculty', 'Finance', 'Counselling', 'Student Affairs'];
  const acts = liveActions(cases);
  return depts.map((d) => {
    const mine = acts.filter((x) => x.a.department === d);
    return {
      dept: d,
      open: mine.filter((x) => x.a.status !== 'Completed' && daysFromToday(x.a.dueDate) >= 0).length,
      overdue: mine.filter((x) => x.a.status !== 'Completed' && daysFromToday(x.a.dueDate) < 0).length,
      done: mine.filter((x) => x.a.status === 'Completed').length,
    };
  });
};

export const SHORT_CAT: Record<Category, string> = {
  'Academic difficulties': 'Academic',
  'Financial assistance': 'Financial',
  'Emotional wellbeing': 'Wellbeing',
  'Health-related assistance': 'Health',
  'Family or personal difficulties': 'Family',
  'Accommodation and campus support': 'Housing',
  'Multiple or interconnected issues': 'Multiple',
  Other: 'Other',
};
