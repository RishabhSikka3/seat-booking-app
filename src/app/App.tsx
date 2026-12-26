import { AuthScreen } from "../features/auth/AuthScreen";
import { useAuth } from "../features/auth/useAuth";
import { BookingPage } from "../features/booking/BookingPage";

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="app-shell auth-loading type-body" role="status">
        Checking your session…
      </main>
    );
  }

  return user ? <BookingPage /> : <AuthScreen />;
}
