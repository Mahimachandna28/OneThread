/**
 * What Saathi is allowed to know, and the built-in answers it gives when no
 * AI is connected. Context is scoped by role: a student sees only their own
 * case, staff see only their own tasks, the coordinator sees her caseload.
 * Counselling notes are never included.
 */
import { tasksOf } from '../store/AppStore';
import { ROLE_DEPARTMENT, userById } from '../data/users';
import type { DemoUser, SupportCase, Ticket } from '../types';
import { daysFromToday, nextFollowUp } from './utils';
import { summary } from '../pages/Student';
import { statusLine } from '../pages/Coordinator';

const d = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const first = (n: string) => (n.startsWith('Dr.') ? n.split(' ').slice(0, 2).join(' ') : n.split(' ')[0]);
const owner = (id: string) => userById(id)?.name ?? 'someone';

export function buildContext(u: DemoUser, cases: SupportCase[], tickets: Ticket[] = []): string {
  const lines: string[] = [`Today: ${d(new Date().toISOString())}.`, `Signed in: ${u.name} (${u.title}).`];

  if (u.role === 'student') {
    const mine = cases.filter((c) => c.studentName === u.name);
    if (!mine.length) lines.push('They have not asked for help yet. The "Ask for help" page is where they can start.');
    mine.forEach((c) => {
      const t = tasksOf(c);
      const fu = nextFollowUp(c);
      lines.push(
        '',
        `Request sent ${d(c.createdAt)}. What they wrote: "${c.description}"`,
        `Where it is: ${summary(c, 'Ananya')}`,
        c.planReady && t.length
          ? `Plan (${t.filter((a) => a.status === 'Completed').length}/${t.length} done):\n` +
              t.map((a) => `- ${a.studentFacing} (${owner(a.owner)}, ${a.status === 'Completed' ? 'done' : a.status === 'In Progress' ? 'in progress' : 'not started'}, due ${d(a.dueDate)})`).join('\n')
          : 'Plan: not shared yet.',
        fu ? `Next check-in: ${d(fu.date)}, ${fu.mode.toLowerCase()}.` : 'No check-in booked yet.',
        c.feedback ? `They already said the support is helping: ${c.feedback.supportReceived}.` : '',
        'Recent messages with Ananya:\n' +
          c.timeline
            .filter((e) => e.kind === 'message')
            .slice(-5)
            .map((e) => `- ${first(e.actor)}: ${e.detail}`)
            .join('\n'),
      );
    });
  } else if (u.role === 'coordinator') {
    const mine = cases.filter((c) => c.coordinator === u.id);
    lines.push(`Their students (${mine.filter((c) => c.status !== 'Closed').length} open):`);
    mine.forEach((c) => {
      const t = tasksOf(c);
      const late = t.filter((a) => a.status !== 'Completed' && daysFromToday(a.dueDate) < 0).length;
      const fu = nextFollowUp(c);
      lines.push(
        `- ${c.studentName} (${c.course}, ${c.year}; priority ${c.priority}): ${statusLine(c).text}. ` +
          `Said: "${c.description.slice(0, 220)}". Tasks ${t.filter((a) => a.status === 'Completed').length}/${t.length} done${late ? `, ${late} late` : ''}.` +
          `${fu ? ` Next check-in ${d(fu.date)}.` : ''}${c.feedback ? ` Feedback: ${c.feedback.supportReceived}.` : ''}`,
      );
    });
  } else {
    const dept = ROLE_DEPARTMENT[u.role];
    const todo = cases
      .filter((c) => c.planReady && c.status !== 'Closed')
      .flatMap((c) => tasksOf(c).filter((a) => a.department === dept).map((a) => ({ a, c })));
    lines.push(`Department: ${dept}. Their tasks from Ananya:`);
    todo.forEach(({ a, c }) =>
      lines.push(`- ${a.description} for ${c.studentName} (${c.course}); ${a.status}; due ${d(a.dueDate)}; priority ${c.priority}.${a.notes && dept !== 'Counselling' ? ` Note: ${a.notes}` : ''}`),
    );
    if (!todo.length) lines.push('- none right now');
  }
  // quick tickets: a student sees their own, the coordinator sees all of them
  const tk = u.role === 'student' ? tickets.filter((t) => t.studentName === u.name) : u.role === 'coordinator' ? tickets : [];
  if (tk.length || u.role === 'student') {
    lines.push('', 'Quick tickets (small practical requests, raised from the "Raise a ticket" page):');
    tk.forEach((t) => {
      const last = t.updates[t.updates.length - 1];
      lines.push(`- ${t.id} "${t.subject}" (${t.topic})${u.role === 'coordinator' ? ` from ${t.studentName}` : ''}: ${t.status}${t.urgent ? ', urgent' : ''}.${last ? ` Latest from ${last.by}: ${last.text}` : ''}`);
    });
    if (!tk.length) lines.push('- none');
  }
  return lines.filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== '')).join('\n');
}

export const CRISIS = /\b(suicid\w*|kill(ing)? (my ?self|me)|end (my life|it all|it)|want to die|wanna die|self[- ]?harm|hurt(ing)? myself|cut(ting)? myself|no reason to live|hopeless|can'?t go on|better off dead|give up on life)\b/i;

export const SUGGESTIONS: Record<string, string[]> = {
  student: ['What happens next with my request?', 'Who is helping me?', 'I’m stressed about exams', 'How do scholarships work?'],
  coordinator: ['Who needs me most today?', 'Summarise Rahul’s case', 'Draft a kind message to Kabir', 'When can I close a case?'],
  staff: ['What should I do first?', 'Which tasks are late?', 'What can I see about students?', 'Write a short update for Ananya'],
};

/** Simple built-in answers, used when the AI isn't connected. */
export function offlineAnswer(q: string, u: DemoUser, cases: SupportCase[], tickets: Ticket[] = []): string {
  const t = q.toLowerCase();
  const name = first(u.name);
  const has = (...w: string[]) => w.some((x) => new RegExp(`\\b${x}`).test(t));

  if (CRISIS.test(q))
    return `${name}, I’m really glad you told me. If you’re in danger right now, please call **112**. You can talk to someone any time on **Tele-MANAS 14416** (free, 24/7). Please also message Ananya or Neha today, so they can be with you on this.`;
  if (/^(hi|hello|hey|namaste)\b/.test(t)) return `Hi ${name}! What would you like to know?`;

  if (has('ticket')) {
    const mine = u.role === 'student' ? tickets.filter((k) => k.studentName === u.name) : tickets;
    const open = mine.filter((k) => k.status !== 'Resolved');
    if (u.role === 'student')
      return open.length
        ? `You have ${open.length} open ticket${open.length > 1 ? 's' : ''}:\n${open.map((k) => `- **${k.id}** ${k.subject}: ${k.status.toLowerCase()}`).join('\n')}\nOpen **Raise a ticket** to see updates or reply.`
        : 'You have no open tickets. For quick, practical things (a fee receipt, a hall ticket, a broken fan), use **Raise a ticket** in the menu. For anything bigger, use **Ask for help**.';
    if (u.role === 'coordinator')
      return open.length ? `${open.length} tickets need you:\n${open.map((k) => `- **${k.id}** ${k.subject} (${k.studentName})${k.urgent ? ', urgent' : ''}: ${k.status.toLowerCase()}`).join('\n')}` : 'No open tickets right now.';
  }

  if (u.role === 'student') {
    const c = cases.filter((x) => x.studentName === u.name).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    if (!c) return 'You haven’t asked for help yet. Open **Ask for help**, write what’s going on in your own words, and Ananya will take it from there.';
    const fu = nextFollowUp(c);
    if (has('next', 'status', 'progress', 'update', 'happen', 'where'))
      return summary(c, 'Ananya') + (fu ? ` Your next check-in is on ${d(fu.date)}.` : '');
    if (has('who', 'team', 'helping'))
      return c.planReady
        ? `These people are helping you:\n${Array.from(new Set(tasksOf(c).map((a) => `- ${owner(a.owner)} (${a.department})`))).join('\n')}\nAnanya keeps them all on the same page.`
        : 'Ananya is still deciding who can help best. You’ll see them in **My support** once the plan is shared.';
    if (has('check-in', 'checkin', 'meeting', 'appointment')) return fu ? `Your next check-in with Ananya is on **${d(fu.date)}**, ${fu.mode.toLowerCase()}.` : 'No check-in is booked yet. Ananya will set one up once the plan is moving.';
  }
  if (u.role === 'coordinator') {
    const mine = cases.filter((c) => c.coordinator === u.id && c.status !== 'Closed');
    if (has('need', 'today', 'urgent', 'first', 'priority')) {
      const n = mine.filter((c) => statusLine(c).tone).slice(0, 5);
      return n.length ? `These need you first:\n${n.map((c) => `- **${c.studentName}**: ${statusLine(c).text}`).join('\n')}` : 'Nobody needs you urgently right now.';
    }
    if (has('close')) return 'You can close a case once **everything on the plan is done**, **a check-in has happened**, and **the student has said how it went**. Open the student and use the “Before you close this” section.';
    const who = mine.find((c) => t.includes(c.studentName.split(' ')[0].toLowerCase()));
    if (who) return `**${who.studentName}** (${who.course}): ${statusLine(who).text}. They wrote: “${who.description}”`;
  }
  if (u.role !== 'student' && u.role !== 'coordinator') {
    const dept = ROLE_DEPARTMENT[u.role];
    const todo = cases.filter((c) => c.planReady && c.status !== 'Closed').flatMap((c) => tasksOf(c).filter((a) => a.department === dept && a.status !== 'Completed').map((a) => ({ a, c })));
    if (has('late', 'overdue')) {
      const late = todo.filter((x) => daysFromToday(x.a.dueDate) < 0);
      return late.length ? `Running late:\n${late.map((x) => `- ${x.a.description} for ${x.c.studentName}`).join('\n')}` : 'Nothing is late. Nice work!';
    }
    if (has('task', 'do', 'first', 'next'))
      return todo.length
        ? `Start with the soonest:\n${todo
            .sort((a, b) => a.a.dueDate.localeCompare(b.a.dueDate))
            .slice(0, 3)
            .map((x) => `- ${x.a.description} for ${x.c.studentName}, due ${d(x.a.dueDate)}`)
            .join('\n')}`
        : 'Your list is empty right now.';
  }

  if (has('fee', 'money', 'scholarship', 'pay', 'loan'))
    return 'Priya in the Finance office can check which scholarships you qualify for and whether fees can be split into smaller payments. Mention it in **Ask for help** or message Ananya, and she’ll bring Priya in.';
  if (has('stress', 'anxious', 'anxiety', 'sleep', 'sad', 'overwhelm', 'lonely', 'exam'))
    return 'That sounds hard. A few small things help: short study blocks with breaks, a regular sleep time, and talking to someone you trust. Neha, the college counsellor, offers private chats, and Ananya can set one up. If it ever feels too much, Tele-MANAS (**14416**) is free and open all day and night.';
  if (has('private', 'privacy', 'who can see', 'confidential'))
    return 'Each person only sees what they need. Your mentor sees the study side, Finance sees the money side, and what you tell Counselling stays with Counselling. Ananya sees the whole picture so you only explain once.';
  if (has('what is onethread', 'how does', 'how do i', 'help'))
    return 'OneThread lets a student explain what’s going on **once**. Ananya brings in the right people, shares one plan, checks in, and only closes the case when the student says the support worked.';

  return `I’m in offline mode right now, so I can only answer questions about OneThread and your own support. To let me answer anything, the person running this demo can add a Claude API key (see the README).`;
}
