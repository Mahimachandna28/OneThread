import type { SupportCase } from '../types';
import type { DemoUser } from '../types';
import { ROLE_DEPARTMENT } from '../data/users';
import { tasksOf } from '../store/AppStore';

export interface Note {
  id: string;
  title: string;
  detail: string;
  date: string;
}

/** What each person would be notified about, newest first. */
export function notesFor(u: DemoUser, cases: SupportCase[]): Note[] {
  let out: Note[] = [];
  if (u.role === 'student') {
    out = cases
      .filter((c) => c.studentName === u.name)
      .flatMap((c) => c.timeline.filter((t) => t.visibility === 'student' && t.actor !== u.name).map((t) => ({ id: t.id, title: t.title, detail: t.detail, date: t.date })));
  } else if (u.role === 'coordinator') {
    out = cases.flatMap((c) =>
      c.timeline
        .filter((t) => ['submitted', 'feedback', 'message'].includes(t.kind) || t.title.endsWith('finished a step'))
        .map((t) => ({ id: t.id, title: t.kind === 'submitted' ? `New request · ${c.studentName}` : `${t.title} · ${c.studentName}`, detail: t.detail, date: t.date })),
    );
  } else {
    const d = ROLE_DEPARTMENT[u.role];
    out = cases
      .filter((c) => c.planReady && c.status !== 'Closed')
      .flatMap((c) => tasksOf(c).filter((a) => a.department === d).map((a) => ({ id: a.id, title: a.status === 'Not Started' ? 'New task' : `Task ${a.status.toLowerCase()}`, detail: `${a.description} · ${c.studentName}`, date: a.updatedAt })));
  }
  const seen = new Set<string>();
  return out
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((n) => {
      const k = n.title + '|' + n.detail;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 12);
}
