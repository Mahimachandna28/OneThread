import { useState } from 'react';
import { CalendarDays, CheckCircle2, ClipboardList, HeartHandshake, LayoutGrid, MessageCircle, PlusCircle, Ticket, Users } from 'lucide-react';
import { tasksOf, useStore } from './store/AppStore';
import { ROLE_DEPARTMENT } from './data/users';
import { Toasts } from './components/bits';
import { Saathi } from './components/Saathi';
import { Intro } from './components/Intro';
import { Shell, type NavItem } from './components/Shell';
import { Landing } from './pages/Landing';
import { AskForm, StudentAside, StudentHome, StudentMessages, StudentSupport } from './pages/Student';
import { CaseView, CheckInsPage, CoordAside, CoordHome, MessagesPage, StudentsPage, myCases, needsMe, waitingOnMe } from './pages/Coordinator';
import { CoordTickets, StudentTickets, openTickets } from './pages/Tickets';
import { StaffAside, StaffHome, StaffTasks } from './pages/Staff';

function RoleApp() {
  const s = useStore();
  const me = s.user!;
  const [page, setPage] = useState('home');
  const [caseId, setCaseId] = useState<string | null>(null);
  const go = (p: string) => {
    setPage(p);
    if (p !== 'students') setCaseId(null);
  };

  if (me.role === 'student') {
    const mine = s.cases.filter((c) => c.studentName === me.name).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const c = mine.find((x) => x.id === caseId) ?? mine[0];
    const nav: NavItem[] = [
      { id: 'home', label: 'Dashboard', icon: LayoutGrid },
      { id: 'support', label: 'My support', icon: HeartHandshake },
      { id: 'messages', label: 'Messages', icon: MessageCircle },
      { id: 'tickets', label: 'Raise a ticket', icon: Ticket, badge: openTickets(s.tickets.filter((t) => t.studentName === me.name)).length },
      { id: 'ask', label: 'Ask for help', icon: PlusCircle },
    ];
    const p = !c && page !== 'home' && page !== 'tickets' ? 'ask' : page;
    return (
      <Shell nav={nav} page={p} go={go} aside={<StudentAside c={c} go={go} />}>
        {p === 'home' && <StudentHome c={c} go={go} />}
        {p === 'support' && c && <StudentSupport c={c} mine={mine} pick={setCaseId} />}
        {p === 'messages' && c && <StudentMessages c={c} />}
        {p === 'tickets' && <StudentTickets />}
        {p === 'ask' && (
          <AskForm
            first={!c}
            onSent={(id) => {
              setCaseId(id);
              setPage('home');
            }}
          />
        )}
      </Shell>
    );
  }

  if (me.role === 'coordinator') {
    const mine = myCases(s.cases, me.id);
    const open = (id: string) => {
      setCaseId(id);
      setPage('students');
    };
    const current = page === 'students' && caseId ? s.cases.find((x) => x.id === caseId) : null;
    const nav: NavItem[] = [
      { id: 'home', label: 'Dashboard', icon: LayoutGrid },
      { id: 'students', label: 'Students', icon: Users, badge: needsMe(mine).length },
      { id: 'messages', label: 'Messages', icon: MessageCircle, badge: mine.filter(waitingOnMe).length },
      { id: 'tickets', label: 'Tickets', icon: Ticket, badge: s.tickets.filter((t) => t.status === 'Open').length },
      { id: 'checkins', label: 'Check-ins', icon: CalendarDays },
    ];
    return (
      <Shell nav={nav} page={page} go={go} aside={current ? undefined : <CoordAside go={go} open={open} />}>
        {page === 'home' && <CoordHome go={go} open={open} />}
        {page === 'students' && (current ? <CaseView key={current.id} c={current} onBack={() => setCaseId(null)} /> : <StudentsPage open={open} />)}
        {page === 'messages' && <MessagesPage />}
        {page === 'tickets' && <CoordTickets />}
        {page === 'checkins' && <CheckInsPage open={open} />}
      </Shell>
    );
  }

  const dept = ROLE_DEPARTMENT[me.role];
  const todo = s.cases.filter((c) => c.planReady && c.status !== 'Closed').flatMap((c) => tasksOf(c)).filter((a) => a.department === dept && a.status !== 'Completed').length;
  const nav: NavItem[] = [
    { id: 'home', label: 'Dashboard', icon: LayoutGrid },
    { id: 'tasks', label: 'My tasks', icon: ClipboardList, badge: todo },
    { id: 'done', label: 'Done', icon: CheckCircle2 },
  ];
  return (
    <Shell nav={nav} page={page} go={go} aside={<StaffAside go={go} />}>
      {page === 'home' && <StaffHome go={go} />}
      {page === 'tasks' && <StaffTasks />}
      {page === 'done' && <StaffTasks done />}
    </Shell>
  );
}

export default function App() {
  const { user } = useStore();
  return (
    <>
      {user ? <RoleApp key={user.id} /> : <Landing />}
      {user && <Saathi key={`saathi-${user.id}`} />}
      <Intro />
      <Toasts />
    </>
  );
}
