import { useStore } from '../../store/AppStore';
import type { CaseStatus, SupportCase } from '../../types';

/** The student's cases (matched by name in this demo) and the one currently in view. */
export function useStudentCases() {
  const s = useStore();
  const mine = s.cases
    .filter((c) => c.studentName === s.user?.name)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const active = mine.filter((c) => c.status !== 'Closed');
  const current: SupportCase | null = mine.find((c) => c.id === s.studentCaseId) ?? active[0] ?? mine[0] ?? null;
  return { mine, active, current };
}

export const STUDENT_STATUS: Record<CaseStatus, { label: string; text: string }> = {
  New: { label: 'Received', text: 'Your coordinator is reviewing your request.' },
  'Under Assessment': { label: 'Understanding your needs', text: 'Your coordinator is working out the right support with you.' },
  'In Progress': { label: 'Support in progress', text: 'Your support team is working on your plan.' },
  'Awaiting Follow-up': { label: 'Check-in coming up', text: 'Your coordinator will check in to see how things are going.' },
  'Awaiting Review': { label: 'Reviewing your support', text: 'Your coordinator is reviewing your feedback before anything is closed.' },
  Closed: { label: 'Completed', text: 'Your support is complete. You can reach out again any time.' },
};
