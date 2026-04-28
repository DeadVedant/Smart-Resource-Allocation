import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { Loader2, Heart } from 'lucide-react';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const RootRedirect = lazy(() => import('./pages/RootRedirect'));
const VolunteerDashboard = lazy(() => import('./pages/VolunteerDashboard'));
const VolunteerTasks = lazy(() => import('./pages/VolunteerTasks'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const NgoDashboard = lazy(() => import('./pages/NgoDashboard'));
const NgoTasks = lazy(() => import('./pages/NgoTasks'));
const NgoVolunteers = lazy(() => import('./pages/NgoVolunteers'));
const AiMatchPage = lazy(() => import('./pages/AiMatchPage'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const AdminUsers = lazy(() => import('./pages/AdminUsers'));
const NotFound = lazy(() => import('./pages/NotFound'));

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center gap-4">
      <div className="w-14 h-14 rounded-2xl bg-emerald-500 flex items-center justify-center shadow-2xl shadow-emerald-500/40">
        <Heart size={26} className="text-white" />
      </div>
      <Loader2 size={24} className="animate-spin text-emerald-500" />
    </div>
  );
}

function ProtectedRoute({ children, roles }) {
  const { user, userProfile, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (!userProfile) return <Navigate to="/login" replace />;
  if (roles && userProfile && !roles.includes(userProfile.role)) {
    const redirect =
      userProfile.role === 'volunteer' ? '/volunteer' :
      userProfile.role === 'ngo' ? '/ngo' : '/admin';
    return <Navigate to={redirect} replace />;
  }
  return children;
}

export default function App() {
  const { loading } = useAuth();
  if (loading) return <LoadingScreen />;

  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/" element={<RootRedirect />} />

          <Route path="/volunteer" element={
            <ProtectedRoute roles={['volunteer']}><VolunteerDashboard /></ProtectedRoute>
          } />
          <Route path="/volunteer/tasks" element={
            <ProtectedRoute roles={['volunteer']}><VolunteerTasks /></ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute><ProfilePage /></ProtectedRoute>
          } />

          <Route path="/ngo" element={
            <ProtectedRoute roles={['ngo']}><NgoDashboard /></ProtectedRoute>
          } />
          <Route path="/ngo/tasks" element={
            <ProtectedRoute roles={['ngo']}><NgoTasks /></ProtectedRoute>
          } />
          <Route path="/ngo/volunteers" element={
            <ProtectedRoute roles={['ngo']}><NgoVolunteers /></ProtectedRoute>
          } />
          <Route path="/ngo/ai-match/:taskId" element={
            <ProtectedRoute roles={['ngo']}><AiMatchPage /></ProtectedRoute>
          } />

          <Route path="/admin" element={
            <ProtectedRoute roles={['admin']}><AdminPanel /></ProtectedRoute>
          } />
          <Route path="/admin/users" element={
            <ProtectedRoute roles={['admin']}><AdminUsers /></ProtectedRoute>
          } />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
