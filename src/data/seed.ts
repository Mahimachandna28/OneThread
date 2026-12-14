import type {
  ActionStatus,
  Category,
  Department,
  FollowUp,
  Priority,
  SupportAction,
  SupportCase,
  TimelineEvent,
  CaseStatus,
  Ticket,
} from '../types';
import { dayOffset } from '../lib/utils';
import { ACTION_TEMPLATES, DEPT_DEFAULT_OWNER } from './users';

/** All data below is fictional, for demonstration only. */
export const CASE_PREFIX = 'OT-2026-';
export const caseIdFor = (n: number) => `${CASE_PREFIX}${String(n).padStart(3, '0')}`;
export const RAHUL_CASE_ID = caseIdFor(1);

let seq = 0;
const sid = (p: string) => `${p}-seed-${++seq}`;

const act = (
  department: Department,
  description: string,
  status: ActionStatus,
  due: number,
  priority: Priority = 'Standard',
  notes = '',
  extra: Partial<SupportAction> = {},
): SupportAction => {
  const tpl = ACTION_TEMPLATES[department].find((t) => t.description === description);
  return {
    id: sid('act'),
    department,
    owner: DEPT_DEFAULT_OWNER[department],
    description,
    studentFacing: tpl?.studentFacing ?? description,
    dueDate: dayOffset(due),
    priority,
    status,
    notes,
    updatedAt: dayOffset(Math.min(due, 0) - 1, 15),
    completedAt: status === 'Completed' ? dayOffset(Math.min(due, -1), 16) : undefined,
    ...extra,
  };
};

const ev = (
  day: number,
  title: string,
  detail: string,
  actor: string,
  kind: TimelineEvent['kind'],
  visibility: TimelineEvent['visibility'] = 'student',
  hour = 11,
): TimelineEvent => ({ id: sid('ev'), date: dayOffset(day, hour), title, detail, actor, kind, visibility });

const fu = (day: number, purpose: string, status: FollowUp['status'], mode: FollowUp['mode'] = 'Phone call', outcome?: string, createdBy = 'u-ananya'): FollowUp => ({
  id: sid('fu'),
  date: dayOffset(day, 14),
  purpose,
  status,
  mode,
  outcome,
  createdBy,
});

/* ------------------------------------------------------------------ */
/* Rahul Sharma — the preloaded presentation case                      */
/* ------------------------------------------------------------------ */
const rahul = (): SupportCase => ({
  id: RAHUL_CASE_ID,
  studentId: 'STU-24-BC-0417',
  studentName: 'Rahul Sharma',
  course: 'B.Com',
  year: 'Second Year',
  email: 'rahul.sharma@student.demo-university.edu',
  categories: ['Multiple or interconnected issues', 'Academic difficulties', 'Financial assistance', 'Emotional wellbeing'],
  concerns: ['Declining attendance', 'Declining academic performance', 'Financial difficulties', 'Emotional stress'],
  description:
    "My attendance has dropped this semester and I failed two internal assessments. My father has been unwell, so I've been helping at the family shop in the evenings and I'm worried I won't be able to pay next term's fees. I'm finding it hard to sleep and I feel like I'm falling behind everyone.",
  urgency: 'Soon (this week)',
  priority: 'High',
  status: 'In Progress',
  coordinator: 'u-ananya',
  contactMethod: 'Phone',
  privateConversation: true,
  consent: {
    given: true,
    date: dayOffset(-14, 9),
    scope: 'Share relevant information with Faculty Mentor, Finance Office and Counselling, on a need-to-know basis.',
  },
  createdAt: dayOffset(-14, 9),
  updatedAt: dayOffset(-1, 16),
  assessed: true,
  planReady: true,
  team: ['Coordinator', 'Faculty', 'Finance', 'Counselling'],
  actions: [
    act('Faculty', 'Prepare academic recovery plan', 'In Progress', 2, 'High', 'Focus on Financial Accounting II and Business Law — two failed internals. Re-submission window open until month end.'),
    act('Faculty', 'Schedule mentoring session', 'Completed', -6, 'High', 'First session held. Rahul engaged well; agreed weekly 30-min check-ins.'),
    act('Faculty', 'Review attendance progress', 'Not Started', 7, 'Standard', 'Attendance currently 61%. Target 75% by end of term. Family commitments in the evenings (shared with consent).'),
    act('Finance', 'Assess scholarship eligibility', 'Completed', -5, 'High', 'Eligible for Merit-cum-Means Scholarship (income criteria met). Application form sent to student.'),
    act('Finance', 'Check fee-relief options', 'In Progress', 3, 'High', 'Exploring 3-instalment plan for next term + late-fee waiver.'),
    act('Counselling', 'Offer confidential consultation', 'Completed', -9, 'High', 'Consultation offered and accepted. Session content is confidential to Counselling.'),
    act('Counselling', 'Assess appropriate wellbeing support needs', 'In Progress', 4, 'High', 'Confidential — Counselling holds session records.'),
    act('Coordinator', 'Monitor all departmental actions', 'In Progress', 14, 'Standard', 'Weekly review every Monday.'),
    act('Coordinator', 'Schedule follow-up with student', 'Not Started', 0, 'High', 'Check in after finance decision and recovery plan are shared.'),
    act('Coordinator', 'Collect student feedback', 'Not Started', 14, 'Standard', ''),
  ],
  followUps: [fu(-7, 'Initial check-in after plan was shared', 'Completed', 'Phone call', 'Rahul understands the plan and knows who is doing what. Relieved that he only had to explain once.')],
  timeline: [
    ev(-14, 'Support request submitted', 'You asked for help with academic, financial and wellbeing concerns.', 'Rahul Sharma', 'submitted', 'student', 9),
    ev(-14, 'Coordinator assigned', 'Ananya Mehta is your coordinator and will look after your whole support journey.', 'OneThread', 'assigned', 'student', 10),
    ev(-13, 'Needs assessment conversation', 'You spoke with Ananya about what is happening and what would help most.', 'Ananya Mehta', 'assessed', 'student', 15),
    ev(-13, 'Priority set: High', 'Multiple interconnected needs; risk of disengagement. No immediate safety concern identified.', 'Ananya Mehta', 'assessed', 'staff', 16),
    ev(-12, 'Joint support plan prepared', 'Faculty Mentor, Finance Office and Counselling each have agreed actions on one shared plan.', 'Ananya Mehta', 'plan', 'student', 12),
    ev(-9, 'Confidential consultation offered', 'Counselling has offered you a private, confidential conversation.', 'Neha Kapoor', 'action', 'student', 11),
    ev(-7, 'Coordinator check-in completed', 'Ananya checked in to make sure the plan makes sense to you.', 'Ananya Mehta', 'followup', 'student', 14),
    ev(-6, 'First mentoring session held', 'You met Dr. Arjun Verma and agreed weekly check-ins.', 'Dr. Arjun Verma', 'action', 'student', 13),
    ev(-5, 'Scholarship eligibility confirmed', 'You are eligible for the Merit-cum-Means Scholarship. The application form has been sent to you.', 'Priya Singh', 'action', 'student', 16),
    ev(-1, 'Fee-relief review in progress', 'The finance office is preparing an instalment option for next term.', 'Priya Singh', 'action', 'student', 16),
    ev(-12, 'Message', "Hi Rahul, thanks for talking to me yesterday. I've spoken to Dr. Arjun, Priya in Finance and Neha in Counselling. You won't have to explain everything again. Each of them knows only the part they need.", 'Ananya Mehta', 'message', 'student', 17),
    ev(-12, 'Message', "Thank you. Honestly that's a big relief.", 'Rahul Sharma', 'message', 'student', 19),
    ev(-5, 'Message', 'Good news: Priya says you qualify for the Merit-cum-Means scholarship. The form is in your email. Tell me if any part of it is confusing.', 'Ananya Mehta', 'message', 'student', 16),
    ev(-4, 'Message', "Got it, I'll fill it in tonight. Is the deadline this week?", 'Rahul Sharma', 'message', 'student', 21),
    ev(-3, 'Message', 'End of the month, so no rush. Try to get some sleep too!', 'Ananya Mehta', 'message', 'student', 9),
  ],
  notes: [
    { id: sid('note'), date: dayOffset(-13, 16), author: 'u-ananya', restrictedTo: 'Coordinators only', text: "Father's illness → Rahul working evening shifts at family shop; this explains the evening-lecture absences. Shared with Faculty only as 'family commitments', with Rahul's consent." },
    { id: sid('note'), date: dayOffset(-9, 12), author: 'u-ananya', restrictedTo: 'Coordinators only', text: 'Counselling confirmed engagement. No safeguarding concern raised. Will not request session detail — confidentiality respected.' },
    { id: sid('note'), date: dayOffset(-5, 17), author: 'u-ananya', restrictedTo: 'Case team', text: 'Scholarship eligibility confirmed by Finance. Faculty informed so the recovery plan can assume Rahul reduces shop hours.' },
  ],
});

/* ------------------------------------------------------------------ */
/* Other fictional cases so dashboards look like a real caseload       */
/* ------------------------------------------------------------------ */
interface Mini {
  n: number;
  name: string;
  course: string;
  year: string;
  cats: Category[];
  concerns: string[];
  desc: string;
  priority: Priority;
  status: CaseStatus;
  coord: string;
  created: number;
  actions: SupportAction[];
  followUps?: FollowUp[];
  feedback?: SupportCase['feedback'];
  closedDay?: number;
  escalation?: string;
}

const mini = (m: Mini): SupportCase => {
  const assessed = m.status !== 'New';
  const team = Array.from(new Set<Department>(['Coordinator', ...m.actions.map((a) => a.department)]));
  const tl: TimelineEvent[] = [
    ev(m.created, 'Support request submitted', 'Request received by the coordination team.', m.name, 'submitted', 'student', 9),
    ev(m.created, 'Coordinator assigned', `Your coordinator will look after your whole support journey.`, 'OneThread', 'assigned', 'student', 10),
  ];
  if (assessed) {
    tl.push(ev(m.created + 1, 'Needs assessed', 'Your coordinator reviewed your needs with you.', m.coord === 'u-ananya' ? 'Ananya Mehta' : 'Vikram Rao', 'assessed', 'student', 12));
    tl.push(ev(m.created + 1, 'Joint support plan prepared', `Plan agreed with ${team.filter((t) => t !== 'Coordinator').join(', ')}.`, 'Coordinator', 'plan', 'student', 15));
  }
  if (m.escalation) tl.push(ev(m.created, 'Escalated — critical pathway', m.escalation, 'Ananya Mehta', 'escalation', 'staff', 9));
  if (m.feedback) tl.push(ev(-1, 'Feedback received', 'Thank you for telling us how the support worked for you.', m.name, 'feedback', 'student', 12));
  if (m.closedDay !== undefined) tl.push(ev(m.closedDay, 'Case closed after review', 'Your coordinator confirmed your needs were met. You can reach out again anytime.', 'Coordinator', 'closure', 'student', 16));
  return {
    id: caseIdFor(m.n),
    studentId: `STU-${24 - (parseInt(m.year) || 1)}-${m.course.replace(/[^A-Z]/g, '').slice(0, 2)}-0${300 + m.n * 7}`,
    studentName: m.name,
    course: m.course,
    year: m.year,
    email: `${m.name.toLowerCase().replace(/ /g, '.')}@student.demo-university.edu`,
    categories: m.cats,
    concerns: m.concerns,
    description: m.desc,
    urgency: m.priority === 'Critical' ? 'Urgent (today)' : m.priority === 'High' ? 'Soon (this week)' : 'Not urgent',
    priority: m.priority,
    status: m.status,
    coordinator: m.coord,
    contactMethod: 'Email',
    privateConversation: m.priority !== 'Standard',
    consent: { given: true, date: dayOffset(m.created, 9), scope: 'Share relevant information with assigned departments on a need-to-know basis.' },
    createdAt: dayOffset(m.created, 9),
    updatedAt: dayOffset(Math.min(-1, m.created + 3), 15),
    assessed,
    planReady: assessed,
    team: assessed ? team : ['Coordinator'],
    actions: m.actions,
    followUps: m.followUps ?? [],
    timeline: tl,
    notes: [],
    feedback: m.feedback,
    closure:
      m.closedDay !== undefined
        ? { date: dayOffset(m.closedDay, 16), reviewer: m.coord, outcome: 'Closed', summary: 'All actions complete, follow-up done and student confirmed needs met.' }
        : undefined,
  };
};

export const buildSeedCases = (): SupportCase[] => {
  seq = 0;
  const all: SupportCase[] = [
    rahul(),
    mini({
      n: 2, name: 'Aisha Khan', course: 'B.Sc Computer Science', year: 'First Year', cats: ['Accommodation and campus support'],
      concerns: ['Hostel room allocation issue', 'Long commute affecting attendance'], desc: 'I still have not been allotted a hostel room and travel 2.5 hours each way.',
      priority: 'Standard', status: 'In Progress', coord: 'u-vikram', created: -9,
      actions: [act('Student Affairs', 'Review accommodation situation', 'In Progress', 1), act('Coordinator', 'Schedule follow-up with student', 'Completed', -3)],
      followUps: [fu(3, 'Confirm hostel allotment', 'Scheduled', 'Email check-in', undefined, 'u-vikram')],
    }),
    mini({
      n: 3, name: 'Rohan Das', course: 'B.A. Economics', year: 'Third Year', cats: ['Academic difficulties'],
      concerns: ['Dissertation supervision gap'], desc: 'My dissertation supervisor left mid-year and I have had no guidance for six weeks.',
      priority: 'Standard', status: 'Awaiting Follow-up', coord: 'u-ananya', created: -18,
      actions: [act('Faculty', 'Arrange study support / tutoring', 'Completed', -6), act('Faculty', 'Schedule mentoring session', 'Completed', -4)],
      followUps: [fu(0, 'Check new supervisor arrangement is working', 'Scheduled', 'Video call')],
    }),
    mini({
      n: 4, name: 'Fatima Sheikh', course: 'B.Tech Mechanical', year: 'Second Year', cats: ['Emotional wellbeing', 'Family or personal difficulties'],
      concerns: ['Acute distress disclosed', 'Family bereavement'], desc: 'Shared during intake: experiencing severe distress following a family bereavement.',
      priority: 'Critical', status: 'In Progress', coord: 'u-ananya', created: -3,
      escalation: 'Same-day referral to Counselling and on-call qualified professional. Did not wait for the weekly case meeting.',
      actions: [
        act('Counselling', 'Offer confidential consultation', 'Completed', -3, 'Critical', 'Seen same day.'),
        act('Counselling', 'Refer to qualified external professional if appropriate', 'In Progress', 1, 'Critical', 'Confidential.'),
        act('Faculty', 'Arrange study support / tutoring', 'Not Started', 5, 'High', 'Deadline extensions only — no personal detail shared.'),
      ],
      followUps: [fu(1, 'Coordinator wellbeing check-in (with consent)', 'Scheduled', 'Phone call')],
    }),
    mini({
      n: 5, name: 'Kabir Nair', course: 'BBA', year: 'First Year', cats: ['Financial assistance'],
      concerns: [], desc: 'My family business closed and I cannot afford the semester fee due in three weeks. I may need to drop out.',
      priority: 'High', status: 'New', coord: 'u-ananya', created: -1, actions: [],
    }),
    mini({
      n: 6, name: 'Sneha Patil', course: 'B.Com', year: 'Third Year', cats: ['Multiple or interconnected issues', 'Financial assistance', 'Health-related assistance'],
      concerns: ['Chronic health condition flare-up', 'Missed exams', 'Medical bills'], desc: 'Missed end-semester exams due to hospitalisation; medical bills are high.',
      priority: 'High', status: 'In Progress', coord: 'u-vikram', created: -12,
      actions: [
        act('Faculty', 'Prepare academic recovery plan', 'Completed', -4, 'High'),
        act('Finance', 'Review emergency financial assistance', 'In Progress', -2, 'High', 'Awaiting hospital invoices.'),
        act('Student Affairs', 'Arrange campus support adjustments', 'Not Started', 2),
      ],
      followUps: [fu(-5, 'Check-in after discharge', 'Completed', 'Phone call', 'Recovering well. Wants to sit supplementary exams.', 'u-vikram')],
    }),
    mini({
      n: 7, name: 'Arnav Gupta', course: 'B.Sc Physics', year: 'Second Year', cats: ['Health-related assistance'],
      concerns: ['Lab access after injury'], desc: 'I broke my leg and cannot reach the second-floor physics lab.',
      priority: 'Standard', status: 'Awaiting Review', coord: 'u-ananya', created: -20,
      actions: [act('Student Affairs', 'Arrange campus support adjustments', 'Completed', -10), act('Faculty', 'Arrange study support / tutoring', 'Completed', -8)],
      followUps: [fu(-3, 'Confirm lab adjustments are working', 'Completed', 'In person', 'Ground-floor lab slot working well.')],
      feedback: { date: dayOffset(-1, 12), supportReceived: 'Yes', feltHeard: 5, processClear: 4, unresolved: '', comments: 'Quick and I only had to explain once.' },
    }),
    mini({
      n: 8, name: 'Divya Menon', course: 'M.A. English', year: 'First Year', cats: ['Family or personal difficulties'],
      concerns: ['Caring responsibilities'], desc: 'I am caring for my grandmother and need flexibility with attendance.',
      priority: 'Standard', status: 'Closed', coord: 'u-vikram', created: -40,
      actions: [act('Faculty', 'Review attendance progress', 'Completed', -30), act('Counselling', 'Offer confidential consultation', 'Completed', -32)],
      followUps: [fu(-25, 'Review flexible attendance arrangement', 'Completed', 'In person', 'Arrangement working.', 'u-vikram')],
      feedback: { date: dayOffset(-24, 12), supportReceived: 'Yes', feltHeard: 5, processClear: 5, unresolved: '', comments: 'Felt genuinely supported.' },
      closedDay: -22,
    }),
    mini({
      n: 9, name: 'Ishaan Bose', course: 'B.Com', year: 'First Year', cats: ['Academic difficulties'],
      concerns: [], desc: 'I am struggling with accounting and statistics and do not know where to get help.',
      priority: 'Standard', status: 'New', coord: 'u-ananya', created: 0, actions: [],
    }),
    mini({
      n: 10, name: 'Zoya Ali', course: 'B.A. Psychology', year: 'Second Year', cats: ['Accommodation and campus support', 'Financial assistance'],
      concerns: ['Unsafe rented accommodation', 'Rent arrears'], desc: 'My landlord is asking me to leave and I have rent arrears.',
      priority: 'High', status: 'Awaiting Follow-up', coord: 'u-ananya', created: -10,
      actions: [
        act('Student Affairs', 'Review accommodation situation', 'In Progress', -1, 'High', 'Temporary hostel bed identified.'),
        act('Finance', 'Review emergency financial assistance', 'Completed', -4, 'High'),
      ],
      followUps: [fu(0, 'Confirm move to temporary hostel bed', 'Scheduled', 'Phone call')],
    }),
    mini({
      n: 11, name: 'Manav Joshi', course: 'B.Tech Computer Science', year: 'Fourth Year', cats: ['Other'],
      concerns: ['Placement anxiety'], desc: 'Very anxious about placements and not sleeping well.',
      priority: 'Standard', status: 'Closed', coord: 'u-ananya', created: -35,
      actions: [act('Counselling', 'Offer confidential consultation', 'Completed', -30), act('Student Affairs', 'Connect student with peer-support / engagement activities', 'Completed', -28)],
      followUps: [fu(-20, 'Check-in', 'Completed', 'Video call', 'Feeling more settled; joined peer group.')],
      feedback: { date: dayOffset(-19, 12), supportReceived: 'Partly', feltHeard: 4, processClear: 4, unresolved: 'Would like more mock interviews.', comments: '' },
      closedDay: -18,
    }),
    mini({
      n: 12, name: 'Tanvi Reddy', course: 'B.Sc Chemistry', year: 'Second Year', cats: ['Financial assistance'],
      concerns: ['Scholarship disbursement delay'], desc: 'My scholarship has not been credited and I cannot buy lab materials.',
      priority: 'Standard', status: 'In Progress', coord: 'u-vikram', created: -6,
      actions: [act('Finance', 'Assess scholarship eligibility', 'Not Started', -1, 'Standard', 'Chase disbursement with the scholarship portal team.')],
      followUps: [fu(4, 'Confirm disbursement', 'Scheduled', 'Email check-in', undefined, 'u-vikram')],
    }),
  ];
  // keep the demo board light: department tasks only, and a smaller caseload
  return all
    .filter((c) => !['OT-2026-011', 'OT-2026-012'].includes(c.id))
    .map((c) => ({ ...c, actions: c.actions.filter((a) => a.department !== 'Coordinator') }));
};

export const SEED_NEXT_CASE_NUMBER = 13;

/* ---------- quick tickets ---------- */
export const TICKET_TOPICS = ['Fees & payments', 'Exams & results', 'ID card & documents', 'Hostel & campus', 'Portal & login', 'Something else'] as const;
export const ticketIdFor = (n: number) => `TK-${n}`;
export const SEED_NEXT_TICKET_NUMBER = 105;

const tk = (n: number, studentName: string, topic: Ticket['topic'], subject: string, details: string, status: Ticket['status'], day: number, urgent: boolean, updates: [number, string, string][] = []): Ticket => ({
  id: ticketIdFor(n),
  studentName,
  topic,
  subject,
  details,
  urgent,
  status,
  createdAt: dayOffset(day, 11),
  updatedAt: dayOffset(updates.length ? updates[updates.length - 1][0] : day, 15),
  updates: updates.map(([d, by, text]) => ({ id: sid('tu'), date: dayOffset(d, 15), by, text })),
});

export const buildSeedTickets = (): Ticket[] => [
  tk(101, 'Rahul Sharma', 'Fees & payments', 'Fee receipt won’t download', 'The receipt for my last fee payment shows an error when I try to download it from the portal.', 'Resolved', -9, false, [
    [-8, 'Ananya Mehta', 'Thanks Rahul, I’ve asked the accounts office to resend it.'],
    [-7, 'Ananya Mehta', 'Your receipt has been emailed to your college address. Closing this one, reply if it didn’t arrive.'],
  ]),
  tk(102, 'Meher Kaur', 'Hostel & campus', 'Broken fan in hostel room B-214', 'The ceiling fan in my room stopped working two days ago.', 'Open', -1, false),
  tk(103, 'Aditya Rao', 'Exams & results', 'Hall ticket not generated', 'My hall ticket for the semester exams isn’t showing on the portal. Exams start Monday.', 'Open', 0, true),
  tk(104, 'Sara Thomas', 'Portal & login', 'Can’t log in to the library portal', 'It says my account is locked after a password reset.', 'In progress', -2, false, [[-1, 'Ananya Mehta', 'I’ve raised it with IT. They’ll unlock it by tomorrow.']]),
];
