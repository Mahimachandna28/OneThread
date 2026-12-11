import { useStore } from './store/AppStore';
import { TopBar } from './components/TopBar';
import { Confetti, Toasts } from './components/Fx';
import { Landing } from './pages/Landing';
import { Student } from './pages/Student';
import { Coordinator } from './pages/Coordinator';
import { Staff } from './pages/Staff';

export default function App() {
  const { user } = useStore();
  return (
    <>
      {!user ? (
        <Landing />
      ) : (
        <div className="min-h-screen bg-canvas">
          <TopBar />
          <main key={user.id} className="animate-fadeUp">
            {user.role === 'student' ? <Student /> : user.role === 'coordinator' ? <Coordinator /> : <Staff />}
          </main>
        </div>
      )}
      <Toasts />
      <Confetti />
    </>
  );
}
