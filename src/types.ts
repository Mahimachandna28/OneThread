export type Role = 'student' | 'coordinator' | 'faculty' | 'finance' | 'counsellor' | 'affairs';

export type Department = 'Faculty' | 'Finance' | 'Counselling' | 'Student Affairs' | 'Coordinator';

export type Priority = 'Critical' | 'High' | 'Standard';

export type CaseStatus =
  | 'New'
  | 'Under Assessment'
  | 'In Progress'
  | 'Awaiting Follow-up'
  | 'Awaiting Review'
  | 'Closed';

export type ActionStatus = 'Not Started' | 'In Progress' | 'Blocked' | 'Completed';

export type Category =
  | 'Academic difficulties'
  | 'Financial assistance'
  | 'Emotional wellbeing'
  | 'Health-related assistance'
  | 'Family or personal difficulties'
  | 'Accommodation and campus support'
  | 'Multiple or interconnected issues'
  | 'Other';

export interface DemoUser {
  id: string;
  name: string;
  role: Role;
  title: string;
  department: Department | 'Student';
  initials: string;
  color: string;
}

export interface SupportAction {
  id: string;
  department: Department;
  owner: string; // staff user id
  description: string;
  studentFacing: string; // what the student is allowed to see
  dueDate: string; // ISO date
  priority: Priority;
  status: ActionStatus;
  notes: string; // coordinator brief / department notes (staff-only)
  updatedAt: string;
  escalated?: boolean;
  completedAt?: string;
}

export type FollowUpStatus = 'Scheduled' | 'Completed' | 'Rescheduled' | 'Missed';

export interface FollowUp {
  id: string;
  date: string;
  mode: 'In person' | 'Phone call' | 'Video call' | 'Email check-in';
  purpose: string;
  status: FollowUpStatus;
  outcome?: string;
  notes?: string;
  createdBy: string;
}

export interface TimelineEvent {
  id: string;
  date: string; // ISO datetime
  title: string;
  detail: string;
  actor: string;
  visibility: 'student' | 'staff';
  kind: 'submitted' | 'assigned' | 'assessed' | 'plan' | 'action' | 'followup' | 'feedback' | 'escalation' | 'closure' | 'note' | 'message';
}

export interface InternalNote {
  id: string;
  date: string;
  author: string;
  text: string;
  restrictedTo: 'Coordinators only' | 'Case team' ;
}

export interface Feedback {
  date: string;
  supportReceived: 'Yes' | 'Partly' | 'No';
  feltHeard: number; // 1-5
  processClear: number; // 1-5
  unresolved: string;
  comments: string;
}

export interface ClosureReview {
  date: string;
  reviewer: string;
  summary: string;
  outcome: 'Closed' | 'Kept open';
}

export interface SupportCase {
  id: string;
  studentId: string;
  studentName: string;
  course: string;
  year: string;
  email: string;
  categories: Category[];
  concerns: string[]; // identified concerns after assessment
  description: string;
  urgency: 'Not urgent' | 'Soon (this week)' | 'Urgent (today)';
  priority: Priority;
  status: CaseStatus;
  coordinator: string; // staff user id
  contactMethod: 'Email' | 'Phone' | 'In person' | 'Video call';
  privateConversation: boolean;
  consent: { given: boolean; date: string; scope: string };
  createdAt: string;
  updatedAt: string;
  assessed: boolean;
  planReady: boolean;
  team: Department[];
  actions: SupportAction[];
  followUps: FollowUp[];
  timeline: TimelineEvent[];
  notes: InternalNote[];
  feedback?: Feedback;
  closure?: ClosureReview;
  updateRequested?: string;
}

/* ---------- quick tickets: small, practical issues that don't need a full support plan ---------- */
export type TicketTopic = 'Fees & payments' | 'Exams & results' | 'ID card & documents' | 'Hostel & campus' | 'Portal & login' | 'Something else';
export type TicketStatus = 'Open' | 'In progress' | 'Resolved';
export interface TicketUpdate {
  id: string;
  date: string;
  by: string; // person's name
  text: string;
}
export interface Ticket {
  id: string; // e.g. TK-104
  studentName: string;
  topic: TicketTopic;
  subject: string;
  details: string;
  urgent: boolean;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  updates: TicketUpdate[];
}
