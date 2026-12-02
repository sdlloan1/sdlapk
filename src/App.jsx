import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import TrafficTracker from './components/TrafficTracker';
import ProtectedRoute from '@/components/ProtectedRoute';
import NeuAppLoader from '@/components/NeuAppLoader';
import { Navigate } from 'react-router-dom';
import Onboarding from './pages/Onboarding';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Home from './pages/Home';
import PartnerPage from './pages/app/PartnerPage';
import AdminLogin from './pages/AdminLogin';
import AdminPage from './pages/AdminPage';
import DownloadsPage from './pages/DownloadsPage';

// The admin APK is built with VITE_ADMIN_APP=true: it opens the admin panel and
// every other route (user login, onboarding, home) is unavailable.
const ADMIN_APP = import.meta.env.VITE_ADMIN_APP === "true";

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return <NeuAppLoader label="Starting SDL..." />;
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Public auth pages must render as-is: a redirect here would drop the
      // reset-password token carried in the email link's query string.
      const publicPaths = ['/onboarding', '/login', '/register', '/forgot-password', '/reset-password', '/sdlsubr1250noida/login'];
      if (!publicPaths.includes(window.location.pathname)) {
        window.location.href = `${import.meta.env.BASE_URL}onboarding`;
        return null;
      }
    }
  }

  if (ADMIN_APP) {
    return (
      <Routes>
        <Route path="/sdlsubr1250noida/login" element={<AdminLogin />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/sdlsubr1250noida/login" replace />} />}>
          <Route path="/sdlsubr1250noida" element={<AdminPage adminOnly />} />
        </Route>
        <Route path="*" element={<Navigate to="/sdlsubr1250noida" replace />} />
      </Routes>
    );
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/downloads" element={<DownloadsPage />} />
      <Route path="/sdlsubr1250noida/login" element={<AdminLogin />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/sdlsubr1250noida/login" replace />} />}>
        <Route path="/sdlsubr1250noida" element={<AdminPage />} />
      </Route>
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/onboarding" replace />} />}>
        <Route path="/" element={<Home />} />
        <Route path="/partner" element={<PartnerPage />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        {/* The app is served from "/" locally and on Base44, but GitHub Pages
            hosts it under /<repo>/, so routes follow Vite's base path. */}
        <Router basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <ScrollToTop />
          <TrafficTracker />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App