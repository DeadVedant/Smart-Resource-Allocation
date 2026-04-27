import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Loader2, Heart } from 'lucide-react';

export default function RootRedirect() {
  const { user, userProfile, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) { navigate('/login'); return; }
    if (!userProfile) { navigate('/login'); return; }
    if (userProfile.role === 'volunteer') navigate('/volunteer');
    else if (userProfile.role === 'ngo') navigate('/ngo');
    else navigate('/admin');
  }, [user, userProfile, loading, navigate]);

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center gap-4">
      <div className="w-14 h-14 rounded-2xl bg-emerald-500 flex items-center justify-center shadow-2xl shadow-emerald-500/40">
        <Heart size={26} className="text-white" />
      </div>
      <Loader2 size={24} className="animate-spin text-emerald-500" />
      <p className="text-white/30 text-sm">Redirecting...</p>
    </div>
  );
}
