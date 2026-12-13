import type { Category, DemoUser, Department, Role } from '../types';

// Fictional demo identities — not real people.
export const USERS: DemoUser[] = [
  { id: 'u-rahul', name: 'Rahul Sharma', role: 'student', title: 'B.Com, Second Year', department: 'Student', initials: 'RS', color: '#5B7A99' },
  { id: 'u-ananya', name: 'Ananya Mehta', role: 'coordinator', title: 'OneThread Case Coordinator', department: 'Coordinator', initials: 'AM', color: '#2F5D50' },
  { id: 'u-arjun', name: 'Dr. Arjun Verma', role: 'faculty', title: 'Faculty Mentor, Commerce', department: 'Faculty', initials: 'AV', color: '#7A6A9B' },
  { id: 'u-priya', name: 'Priya Singh', role: 'finance', title: 'Finance & Scholarships Office', department: 'Finance', initials: 'PS', color: '#B07A3B' },
  { id: 'u-neha', name: 'Neha Kapoor', role: 'counsellor', title: 'Student Counsellor', department: 'Counselling', initials: 'NK', color: '#A65E72' },
  { id: 'u-meera', name: 'Meera Iyer', role: 'affairs', title: 'Student Affairs Officer', department: 'Student Affairs', initials: 'MI', color: '#4E8A8C' },
  { id: 'u-vikram', name: 'Vikram Rao', role: 'coordinator', title: 'OneThread Case Coordinator', department: 'Coordinator', initials: 'VR', color: '#475569' },
];

export const DEMO_LOGINS: { userId: string; blurb: string }[] = [
  { userId: 'u-rahul', blurb: 'Request help and follow your support journey' },
  { userId: 'u-ananya', blurb: 'Coordinate the whole case from one shared view' },
  { userId: 'u-arjun', blurb: 'Academic mentoring and recovery actions' },
  { userId: 'u-priya', blurb: 'Scholarships, fee relief and financial aid' },
  { userId: 'u-neha', blurb: 'Confidential wellbeing support' },
  { userId: 'u-meera', blurb: 'Campus, accommodation and engagement' },
];

export const userById = (id: string) => USERS.find((u) => u.id === id);
export const userName = (id: string) => userById(id)?.name ?? 'Unassigned';

export const ROLE_LABEL: Record<Role, string> = {
  student: 'Student',
  coordinator: 'Coordinator',
  faculty: 'Faculty Mentor',
  finance: 'Finance',
  counsellor: 'Counsellor',
  affairs: 'Student Affairs',
};

export const ROLE_DEPARTMENT: Partial<Record<Role, Department>> = {
  faculty: 'Faculty',
  finance: 'Finance',
  counsellor: 'Counselling',
  affairs: 'Student Affairs',
};

export const DEPARTMENTS: Department[] = ['Faculty', 'Finance', 'Counselling', 'Student Affairs'];

export const DEPT_DEFAULT_OWNER: Record<Department, string> = {
  Faculty: 'u-arjun',
  Finance: 'u-priya',
  Counselling: 'u-neha',
  'Student Affairs': 'u-meera',
  Coordinator: 'u-ananya',
};

export const DEPT_META: Record<Department, { color: string; bg: string; scope: string; services: string[] }> = {
  Faculty: {
    color: '#7C3AED',
    bg: '#F3EEFF',
    scope: 'Academic standing, attendance and the agreed academic actions. No financial or counselling detail.',
    services: ['Academic mentoring', 'Attendance recovery plan', 'Study support'],
  },
  Finance: {
    color: '#D97706',
    bg: '#FEF3E2',
    scope: 'Fee status and eligibility information needed to assess aid. No academic or wellbeing detail.',
    services: ['Scholarship eligibility assessment', 'Fee-relief options', 'Financial assistance review'],
  },
  Counselling: {
    color: '#DB2777',
    bg: '#FDEBF3',
    scope: 'Referral reason and consent to contact. Session content stays with Counselling and is never shared back.',
    services: ['Confidential consultation', 'Wellbeing support', 'Referral to qualified professionals where appropriate'],
  },
  'Student Affairs': {
    color: '#0891B2',
    bg: '#E3F5F9',
    scope: 'Campus, housing and engagement needs only.',
    services: ['Campus support', 'Accommodation support', 'Student engagement'],
  },
  Coordinator: {
    color: '#246443',
    bg: '#E3EFE8',
    scope: 'Full case view, under consent. Responsible for the whole journey.',
    services: ['Monitor all actions', 'Schedule follow-up', 'Collect feedback', 'Closure review'],
  },
};

export const ACTION_TEMPLATES: Record<Department, { description: string; studentFacing: string }[]> = {
  Faculty: [
    { description: 'Prepare academic recovery plan', studentFacing: 'Dr. Arjun is working out a catch-up plan for the classes you missed.' },
    { description: 'Schedule mentoring session', studentFacing: 'A short weekly chat with Dr. Arjun to keep you on track.' },
    { description: 'Review attendance progress', studentFacing: 'Dr. Arjun will look at your attendance with you, no pressure.' },
    { description: 'Arrange study support / tutoring', studentFacing: 'Extra study sessions are being set up for you.' },
  ],
  Finance: [
    { description: 'Assess scholarship eligibility', studentFacing: 'Priya is checking which scholarships you can apply for.' },
    { description: 'Check fee-relief options', studentFacing: 'Priya is looking at splitting next term’s fees into smaller payments.' },
    { description: 'Review emergency financial assistance', studentFacing: 'Finance is looking at emergency help with money.' },
  ],
  Counselling: [
    { description: 'Offer confidential consultation', studentFacing: 'A private chat with Neha, just between the two of you.' },
    { description: 'Assess appropriate wellbeing support needs', studentFacing: 'Neha will talk with you about what would help you feel better.' },
    { description: 'Refer to qualified external professional if appropriate', studentFacing: 'If you’d like, Neha can connect you with a specialist.' },
  ],
  'Student Affairs': [
    { description: 'Review accommodation situation', studentFacing: 'Meera is looking into your housing.' },
    { description: 'Connect student with peer-support / engagement activities', studentFacing: 'Meera will introduce you to a peer-support group.' },
    { description: 'Arrange campus support adjustments', studentFacing: 'Meera is sorting out changes on campus to make things easier.' },
  ],
  Coordinator: [
    { description: 'Monitor all departmental actions', studentFacing: 'Your coordinator is keeping track of every action on your plan.' },
    { description: 'Schedule follow-up with student', studentFacing: 'Your coordinator will check in with you.' },
    { description: 'Collect student feedback', studentFacing: 'Your coordinator will ask how the support is working for you.' },
  ],
};

export const CATEGORIES: Category[] = [
  'Academic difficulties',
  'Financial assistance',
  'Emotional wellbeing',
  'Health-related assistance',
  'Family or personal difficulties',
  'Accommodation and campus support',
  'Multiple or interconnected issues',
  'Other',
];

export const CATEGORY_TO_DEPT: Partial<Record<Category, Department>> = {
  'Academic difficulties': 'Faculty',
  'Financial assistance': 'Finance',
  'Emotional wellbeing': 'Counselling',
  'Health-related assistance': 'Counselling',
  'Family or personal difficulties': 'Counselling',
  'Accommodation and campus support': 'Student Affairs',
};
