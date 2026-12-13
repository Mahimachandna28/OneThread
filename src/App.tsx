import { useStore } from './store/AppStore';
import { Header, Toasts } from './components/bits';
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
        <div className="min-h-screen">
          <Header />
          <main key={user.id} className="animate-in">
            {user.role === 'student' ? <Student /> : user.role === 'coordinator' ? <Coordinator /> : <Staff />}
          </main>
        </div>
      )}
      <Toasts />
    </>
  );
}
