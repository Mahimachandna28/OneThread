import type { SupportCase, TimelineEvent } from '../types';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

let _n = 0;
export const uid = (p = 'id') => `${p}-${Date.now().toString(36)}-${(_n++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** Date helpers — demo dates are generated relative to "today" so the demo always looks current. */
export const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
export const dayOffset = (days: number, hour = 10, minute = 0) => {
  const d = startOfToday();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};
export const isoDate = (iso: string) => iso.slice(0, 10);
export const toInputDate = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
export const fromInputDate = (v: string, hour = 10) => {
  const [y, m, d] = v.split('-').map(Number);
  return new Date(y, m - 1, d, hour, 0, 0).toISOString();
};
export const nowIso = () => new Date().toISOString();

export const daysFromToday = (iso: string) => {
  const d = new Date(iso);
  d.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - startOfToday().getTime()) / 86400000);
};

export const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
export const fmtShort = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—';
export const fmtDateTime = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
    : '—';

export const relDay = (iso?: string) => {
  if (!iso) return '—';
  const n = daysFromToday(iso);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  if (n < 0) return `${-n} days ago`;
  if (n < 7) return `In ${n} days`;
  return fmtShort(iso);
};

export const timeAgo = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'yesterday' : `${d} days ago`;
};

/** Next scheduled follow-up for a case. */
export const nextFollowUp = (c: SupportCase) =>
  c.followUps
    .filter((f) => f.status === 'Scheduled')
    .sort((a, b) => a.date.localeCompare(b.date))[0];

export const isOverdue = (iso: string) => daysFromToday(iso) < 0;

export const openActions = (c: SupportCase) => c.actions.filter((a) => a.status !== 'Completed');

export const planProgress = (c: SupportCase) =>
  c.actions.length ? Math.round((c.actions.filter((a) => a.status === 'Completed').length / c.actions.length) * 100) : 0;

/** The seven-stage student journey. Returns index of current stage (0-6), 7 = complete. */
export const JOURNEY_STAGES = [
  { key: 'submitted', title: 'Request submitted', explain: 'Your request reached the OneThread coordination team securely.', next: 'A coordinator will be assigned to you.' },
  { key: 'assigned', title: 'Coordinator assigned', explain: 'One named coordinator now looks after your whole support journey.', next: 'Your coordinator will review your needs with you.' },
  { key: 'assessed', title: 'Needs assessed', explain: 'Your coordinator has understood what is going on and how urgent it is.', next: 'A joint support plan will be prepared.' },
  { key: 'plan', title: 'Joint support plan prepared', explain: 'The right departments have agreed actions — you do not need to repeat your story to each one.', next: 'Departments begin working on their actions.' },
  { key: 'working', title: 'Departments working on support', explain: 'Each department is completing its part, and your coordinator tracks all of it.', next: 'Your coordinator will check in with you.' },
  { key: 'followup', title: 'Follow-up scheduled', explain: 'Your coordinator will check that the support is actually working for you.', next: 'Tell us how it went through feedback.' },
  { key: 'closure', title: 'Support review and closure', explain: 'Your case is only closed after a review confirms your needs are met.', next: 'You can always reach out again.' },
];

export const journeyStage = (c: SupportCase): number => {
  if (c.status === 'Closed') return 7;
  if (c.feedback || c.status === 'Awaiting Review') return 6;
  if (c.followUps.some((f) => f.status === 'Scheduled') || (c.followUps.length > 0 && planProgress(c) === 100)) return 5;
  if (c.planReady) return 4;
  if (c.assessed) return 3;
  return 2; // coordinator assigned on submission; assessment pending
};

export const studentTimeline = (c: SupportCase): TimelineEvent[] =>
  c.timeline.filter((t) => t.visibility === 'student').sort((a, b) => b.date.localeCompare(a.date));

export const initials = (name: string) =>
  name
    .replace('Dr. ', '')
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
