import { useStore, homeFor, type Screen } from './store/AppStore';
import type { Role } from './types';
import { Layout, Toaster } from './components/Layout';
import { DemoGuide } from './components/DemoGuide';
import { Login } from './pages/Login';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { RequestSupport } from './pages/student/RequestSupport';
import { Journey } from './pages/student/Journey';
import { Team } from './pages/student/Team';
import { Feedback } from './pages/student/Feedback';
import { Overview } from './pages/staff/Overview';
import { Cases } from './pages/staff/Cases';
import { CaseDetail } from './pages/staff/CaseDetail';
import { Departments } from './pages/staff/Departments';
import { FollowUps } from './pages/staff/FollowUps';
import { Insights } from './pages/staff/Insights';
import { Safeguarding } from './pages/staff/Safeguarding';
import { DeptTasks } from './pages/staff/DeptTasks';

const ALLOWED: Record<Role, Screen[]> = {
  student: ['student-home', 'student-request', 'student-journey', 'student-team', 'student-feedback'],
  coordinator: ['overview', 'cases', 'case', 'departments', 'followups', 'insights', 'safeguarding'],
  faculty: ['dept-tasks', 'safeguarding'],
  finance: ['dept-tasks', 'safeguarding'],
  counsellor: ['dept-tasks', 'safeguarding'],
  affairs: ['dept-tasks', 'safeguarding'],
};

function Screen({ id }: { id: Screen }) {
  switch (id) {
    case 'student-home': return <StudentDashboard />;
    case 'student-request': return <RequestSupport />;
    case 'student-journey': return <Journey />;
    case 'student-team': return <Team />;
    case 'student-feedback': return <Feedback />;
    case 'overview': return <Overview />;
    case 'cases': return <Cases />;
    case 'case': return <CaseDetail />;
    case 'departments': return <Departments />;
    case 'followups': return <FollowUps />;
    case 'insights': return <Insights />;
    case 'safeguarding': return <Safeguarding />;
    case 'dept-tasks': return <DeptTasks />;
  }
}

export default function App() {
  const s = useStore();
  return (
    <>
      {!s.user ? (
        <Login />
      ) : (
        <Layout>
          <Screen id={ALLOWED[s.user.role].includes(s.screen) ? s.screen : homeFor(s.user.role)} />
        </Layout>
      )}
      <DemoGuide />
      <Toaster />
    </>
  );
}
