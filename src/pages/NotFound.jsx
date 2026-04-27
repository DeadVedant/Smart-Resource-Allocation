import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Home, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  const navigate = useNavigate();
  const { userProfile } = useAuth();

  const home = userProfile?.role === 'volunteer' ? '/volunteer'
    : userProfile?.role === 'ngo' ? '/ngo'
    : '/login';

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="text-center">
        <div className="text-8xl font-black text-white/5 font-mono select-none mb-4">404</div>
        <h1 className="text-2xl font-bold text-white mb-2">Page not found</h1>
        <p className="text-white/40 mb-8 text-sm">The page you're looking for doesn't exist.</p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-4 py-2.5 border border-white/10 text-white/60 rounded-xl text-sm hover:border-white/20 hover:text-white transition-all"
          >
            <ArrowLeft size={15} /> Go Back
          </button>
          <button
            onClick={() => navigate(home)}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-medium transition-all"
          >
            <Home size={15} /> Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
