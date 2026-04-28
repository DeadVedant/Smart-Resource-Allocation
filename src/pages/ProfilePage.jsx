import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import Layout from '../components/Layout';
import { User, MapPin, Tag, Save, Plus, X, Loader2 } from 'lucide-react';

export default function ProfilePage() {
  const { userProfile, refreshProfile } = useAuth();
  const { addToast } = useToast();
  const [name, setName] = useState(userProfile?.name || '');
  const [location, setLocation] = useState(userProfile?.location || '');
  const [availability, setAvailability] = useState(userProfile?.availability ?? true);
  const [skills, setSkills] = useState(userProfile?.skills || []);
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving] = useState(false);

  const isVolunteer = userProfile?.role === 'volunteer';

  const addSkill = () => {
    const s = newSkill.trim().toLowerCase();
    if (s && !skills.includes(s)) {
      setSkills([...skills, s]);
      setNewSkill('');
    }
  };

  const removeSkill = (s) => setSkills(skills.filter(sk => sk !== s));

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { name };
      if (isVolunteer) {
        payload.location = location;
        payload.availability = availability;
        payload.skills = skills;
      } else {
        // NGOs and Admins might have location, but let's allow saving location for them too
        payload.location = location;
      }
      
      await updateDoc(doc(db, 'users', userProfile.id), payload);
      await refreshProfile();
      addToast('Profile updated!', 'success');
    } catch (e) {
      addToast('Error: ' + e.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">My Profile</h1>
          <p className="text-white/40 mt-1">Update your details</p>
        </div>

        <div className="bg-gray-900 border border-white/8 rounded-2xl p-6 space-y-6">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
              <span className="text-2xl font-bold text-emerald-400">{name[0]?.toUpperCase() || '?'}</span>
            </div>
            <div>
              <p className="font-semibold text-white">{userProfile?.name}</p>
              <p className="text-sm text-white/40">{userProfile?.email}</p>
              <p className="text-xs text-emerald-400 capitalize mt-1">{userProfile?.role}</p>
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5 uppercase tracking-wider">Full Name</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-950 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          {/* Location */}
          <div>
            <label className="block text-xs font-medium text-white/50 mb-1.5 uppercase tracking-wider">Location</label>
            <div className="relative">
              <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
              <input
                value={location}
                onChange={e => setLocation(e.target.value)}
                placeholder="e.g. Pune, Maharashtra"
                className="w-full pl-9 pr-4 py-2.5 bg-gray-950 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
          </div>

          {/* Volunteer specific fields */}
          {isVolunteer && (
            <>
              {/* Availability */}
              <div>
                <label className="block text-xs font-medium text-white/50 mb-2 uppercase tracking-wider">Availability</label>
                <div className="flex gap-3">
                  {[true, false].map(val => (
                    <button
                      key={String(val)}
                      onClick={() => setAvailability(val)}
                      className={`flex-1 py-2.5 rounded-xl border text-sm font-medium transition-all
                        ${availability === val
                          ? val ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400' : 'border-red-500 bg-red-500/10 text-red-400'
                          : 'border-white/10 text-white/30 hover:border-white/20'
                        }`}
                    >
                      {val ? '✓ Available' : '✗ Unavailable'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Skills */}
              <div>
                <label className="block text-xs font-medium text-white/50 mb-2 uppercase tracking-wider">Skills</label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {skills.map(s => (
                    <span key={s} className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-sm text-emerald-400">
                      {s}
                      <button onClick={() => removeSkill(s)} className="hover:text-red-400 transition-colors">
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    value={newSkill}
                    onChange={e => setNewSkill(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addSkill()}
                    placeholder="Add a skill..."
                    className="flex-1 px-4 py-2 bg-gray-950 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                  <button
                    onClick={addSkill}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-all"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            </>
          )}

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Save Changes
          </button>
        </div>
      </div>
    </Layout>
  );
}
