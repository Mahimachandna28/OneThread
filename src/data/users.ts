import type { Category, DemoUser, Department, Role } from '../types';

// Fictional demo identities — not real people.
export const USERS: DemoUser[] = [
  { id: 'u-rahul', name: 'Rahul Sharma', role: 'student', title: 'B.Com, Second Year', department: 'Student', initials: 'RS', color: '#3B82F6' },
  { id: 'u-ananya', name: 'Ananya Mehta', role: 'coordinator', title: 'OneThread Case Coordinator', department: 'Coordinator', initials: 'AM', color: '#246443' },
  { id: 'u-arjun', name: 'Dr. Arjun Verma', role: 'faculty', title: 'Faculty Mentor, Commerce', department: 'Faculty', initials: 'AV', color: '#7C3AED' },
  { id: 'u-priya', name: 'Priya Singh', role: 'finance', title: 'Finance & Scholarships Office', department: 'Finance', initials: 'PS', color: '#D97706' },
  { id: 'u-neha', name: 'Neha Kapoor', role: 'counsellor', title: 'Student Counsellor', department: 'Counselling', initials: 'NK', color: '#DB2777' },
  { id: 'u-meera', name: 'Meera Iyer', role: 'affairs', title: 'Student Affairs Officer', department: 'Student Affairs', initials: 'MI', color: '#0891B2' },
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
    { description: 'Prepare academic recovery plan', studentFacing: 'Your faculty mentor is preparing an academic recovery plan with you.' },
    { description: 'Schedule mentoring session', studentFacing: 'A mentoring session with your faculty mentor is being arranged.' },
    { description: 'Review attendance progress', studentFacing: 'Your mentor will review attendance progress with you.' },
    { description: 'Arrange study support / tutoring', studentFacing: 'Study support sessions are being arranged.' },
  ],
  Finance: [
    { description: 'Assess scholarship eligibility', studentFacing: 'The finance office is checking which scholarships you may be eligible for.' },
    { description: 'Check fee-relief options', studentFacing: 'Fee-relief and instalment options are being reviewed for you.' },
    { description: 'Review emergency financial assistance', studentFacing: 'Your request for financial assistance is being reviewed.' },
  ],
  Counselling: [
    { description: 'Offer confidential consultation', studentFacing: 'You have been offered a confidential conversation with a counsellor.' },
    { description: 'Assess appropriate wellbeing support needs', studentFacing: 'A counsellor will talk with you about the support that suits you.' },
    { description: 'Refer to qualified external professional if appropriate', studentFacing: 'Counselling may connect you with additional specialist support if you wish.' },
  ],
  'Student Affairs': [
    { description: 'Review accommodation situation', studentFacing: 'Student Affairs is looking at your accommodation needs.' },
    { description: 'Connect student with peer-support / engagement activities', studentFacing: 'You will be introduced to peer-support and campus activities.' },
    { description: 'Arrange campus support adjustments', studentFacing: 'Campus support arrangements are being put in place.' },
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
