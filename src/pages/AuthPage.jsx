import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { auth } from '../services/firebase';
import { saveUserProfile, getUserProfile } from '../services/userProfiles';
import { useAuth } from '../hooks/useAuth';
import { Heart, Eye, EyeOff, Loader2 } from 'lucide-react';

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      window.setTimeout(() => {
        reject(new Error(`${label} is taking too long. Please refresh and try again.`));
      }, ms);
    }),
  ]);
}

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('volunteer');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        const cred = await withTimeout(
          createUserWithEmailAndPassword(auth, email, password),
          15000,
          'Account creation'
        );

        await withTimeout(
          saveUserProfile(cred.user, {
            name,
            email,
            role,
            skills: [],
            location: '',
            availability: true,
            completedTasks: 0,
            impactHours: 0,
            createdAt: new Date(),
          }),
          12000,
          'Profile setup'
        );

        await refreshProfile();
        navigate(role === 'volunteer' ? '/volunteer' : role === 'ngo' ? '/ngo' : '/admin');
      } else {
        const cred = await withTimeout(
          signInWithEmailAndPassword(auth, email, password),
          15000,
          'Sign in'
        );
        
        // Fetch the profile to ensure it exists in the new database
        let profile = await getUserProfile(cred.user);
        
        if (profile?.status === 'banned') {
          await signOut(auth);
          throw new Error('Your account has been banned by an administrator.');
        }

        if (!profile) {
          // Auto-recreate missing profile
          const assumedRole = email.includes('admin') ? 'admin' : (email.includes('ngo') ? 'ngo' : 'volunteer');
          profile = await saveUserProfile(cred.user, {
            name: cred.user.displayName || email.split('@')[0],
            email,
            role: assumedRole,
            skills: [],
            location: '',
            availability: true,
            completedTasks: 0,
            impactHours: 0,
            createdAt: new Date(),
          });
        }

        await refreshProfile();
        // Redirect handled by router after profile load
        navigate('/');
      }
    } catch (err) {
      console.error('Authentication flow failed:', err);

      let errorMessage = err.message || 'An unknown error occurred.';
      if (err.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already in use. Please sign in instead.';
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        errorMessage = 'Invalid email or password.';
      } else if (err.code === 'auth/weak-password') {
        errorMessage = 'Password should be at least 6 characters.';
      } else {
        errorMessage = errorMessage.replace('Firebase: ', '').replace(/\(auth\/[^)]+\)\.?/, '').trim();
        if (errorMessage === 'Error' || !errorMessage) {
          errorMessage = err.code ? `Authentication error: ${err.code}` : 'An unknown authentication error occurred.';
        }
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      {/* Background pattern */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-500/8 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-500/8 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-emerald-500 rounded-2xl mb-4 shadow-2xl shadow-emerald-500/40">
            <Heart size={26} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">VolunteerLink</h1>
          <p className="text-white/40 text-sm mt-1">Smart Resource Allocation</p>
        </div>

        {/* Card */}
        <div className="bg-gray-900 border border-white/10 rounded-2xl p-8">
          {/* Tabs */}
          <div className="flex rounded-xl bg-gray-950 p-1 mb-6">
            {['login', 'signup'].map(m => (
              <button
                key={m}
                onClick={() => { setMode(m); setError(''); }}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all capitalize
                  ${mode === m ? 'bg-emerald-600 text-white shadow' : 'text-white/40 hover:text-white/70'}`}
              >
                {m === 'login' ? 'Sign In' : 'Sign Up'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-white/50 mb-1.5 uppercase tracking-wider">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your name"
                  required
                  className="w-full px-4 py-2.5 bg-gray-950 border border-white/10 rounded-xl text-white placeholder-white/20 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-white/50 mb-1.5 uppercase tracking-wider">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full px-4 py-2.5 bg-gray-950 border border-white/10 rounded-xl text-white placeholder-white/20 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-white/50 mb-1.5 uppercase tracking-wider">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="w-full px-4 py-2.5 bg-gray-950 border border-white/10 rounded-xl text-white placeholder-white/20 text-sm focus:outline-none focus:border-emerald-500 transition-colors pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-white/50 mb-2 uppercase tracking-wider">I am a</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'volunteer', label: '🙋 Volunteer', desc: 'Help with tasks' },
                    { value: 'ngo', label: '🏢 NGO', desc: 'Post opportunities' },
                  ].map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setRole(opt.value)}
                      className={`p-3 rounded-xl border text-left transition-all
                        ${role === opt.value
                          ? 'border-emerald-500 bg-emerald-500/10 text-white'
                          : 'border-white/10 text-white/40 hover:border-white/20 hover:text-white/70'
                        }`}
                    >
                      <div className="text-sm font-medium">{opt.label}</div>
                      <div className="text-xs opacity-60 mt-0.5">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>

        <p className="text-center text-white/20 text-xs mt-6">
          Demo: Try loading demo data after signing up as an NGO
        </p>
      </div>
    </div>
  );
}
