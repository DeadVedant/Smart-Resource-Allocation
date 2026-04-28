import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  LayoutDashboard, ListTodo, User, LogOut, Zap, Heart,
  ClipboardList, Users, BarChart3, Menu, X
} from 'lucide-react';
import { useState } from 'react';

const volunteerNav = [
  { to: '/volunteer', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/volunteer/tasks', label: 'Browse Tasks', icon: ListTodo },
  { to: '/profile', label: 'My Profile', icon: User },
];

const ngoNav = [
  { to: '/ngo', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/ngo/tasks', label: 'My Tasks', icon: ClipboardList },
  { to: '/ngo/volunteers', label: 'Volunteers', icon: Users },
];

const adminNav = [
  { to: '/admin', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/users', label: 'Manage Users', icon: Users },
];

export default function Sidebar() {
  const { userProfile, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = userProfile?.role === 'volunteer' ? volunteerNav
    : userProfile?.role === 'ngo' ? ngoNav
    : adminNav;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-6 pt-6 pb-8">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center">
            <Heart size={16} className="text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight text-white">VolunteerLink</span>
        </div>
        <div className="mt-4 px-3 py-2 rounded-lg bg-white/5 border border-white/10">
          <p className="text-xs text-white/40 uppercase tracking-widest font-mono">Signed in as</p>
          <p className="text-sm font-semibold text-white mt-0.5 truncate">{userProfile?.name || 'User'}</p>
          <span className={`text-xs px-2 py-0.5 rounded-full font-mono mt-1 inline-block
            ${userProfile?.role === 'volunteer' ? 'bg-emerald-500/20 text-emerald-400' : ''}
            ${userProfile?.role === 'ngo' ? 'bg-blue-500/20 text-blue-400' : ''}
            ${userProfile?.role === 'admin' ? 'bg-purple-500/20 text-purple-400' : ''}
          `}>
            {userProfile?.role}
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-4 space-y-1">
        {navItems.map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all
                ${active
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/25'
                  : 'text-white/60 hover:text-white hover:bg-white/8'
                }`}
            >
              <Icon size={17} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-white/8">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-white/50 hover:text-white hover:bg-white/8 transition-all w-full"
        >
          <LogOut size={17} />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-gray-900 rounded-lg border border-white/10 text-white"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/60" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile sidebar */}
      <div className={`lg:hidden fixed left-0 top-0 h-full w-64 bg-gray-950 border-r border-white/8 z-40 transform transition-transform
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <SidebarContent />
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:flex w-64 min-h-screen bg-gray-950 border-r border-white/8 flex-col fixed top-0 left-0 h-full">
        <SidebarContent />
      </div>
    </>
  );
}
