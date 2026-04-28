import { Link } from 'react-router-dom';
import Sidebar from './Sidebar';
import NotificationsBell from './NotificationsBell';
import { useAuth } from '../hooks/useAuth';

export default function Layout({ children }) {
  const { userProfile } = useAuth();

  return (
    <div className="min-h-screen bg-gray-950 flex">
      <Sidebar />
      <main className="flex-1 lg:ml-64 min-h-screen flex flex-col">
        {/* Top bar */}
        <div className="sticky top-0 z-30 h-14 bg-gray-950/80 backdrop-blur-sm border-b border-white/5 flex items-center justify-end px-4 sm:px-6 gap-3">
          <NotificationsBell />
          <Link to="/profile" className="block hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center">
              <span className="text-sm font-bold text-emerald-400">
                {userProfile?.name?.[0]?.toUpperCase() || '?'}
              </span>
            </div>
          </Link>
        </div>

        {/* Page content */}
        <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
