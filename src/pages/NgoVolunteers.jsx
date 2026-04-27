import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import Layout from '../components/Layout';
import { Search, MapPin, CheckCircle, XCircle, User, Clock, Star } from 'lucide-react';

export default function NgoVolunteers() {
  const [volunteers, setVolunteers] = useState([]);
  const [search, setSearch] = useState('');
  const [filterAvail, setFilterAvail] = useState('all');

  useEffect(() => {
    const q = query(collection(db, 'users'), where('role', '==', 'volunteer'));
    return onSnapshot(q, snap => {
      setVolunteers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
  }, []);

  const filtered = volunteers.filter(v => {
    const term = search.toLowerCase();
    const matchSearch = !term ||
      v.name?.toLowerCase().includes(term) ||
      v.location?.toLowerCase().includes(term) ||
      v.skills?.some(s => s.toLowerCase().includes(term));
    const matchAvail = filterAvail === 'all' || (filterAvail === 'available' ? v.availability : !v.availability);
    return matchSearch && matchAvail;
  });

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Volunteer Pool</h1>
        <p className="text-white/40 mt-1">{volunteers.length} volunteers registered</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, skill, location..."
            className="w-full pl-9 pr-4 py-2.5 bg-gray-900 border border-white/10 rounded-xl text-white text-sm placeholder-white/30 focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>
        <div className="flex rounded-xl bg-gray-900 border border-white/10 p-1 gap-1">
          {[['all', 'All'], ['available', 'Available'], ['unavailable', 'Unavailable']].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setFilterAvail(val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                ${filterAvail === val ? 'bg-emerald-600 text-white' : 'text-white/40 hover:text-white'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 text-white/30">
          <User size={48} className="mx-auto mb-4 opacity-20" />
          <p>No volunteers found</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(vol => (
            <div key={vol.id} className="bg-gray-900 border border-white/8 rounded-2xl p-5 hover:border-white/16 transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center">
                    <span className="text-lg font-bold text-emerald-400">{vol.name?.[0]?.toUpperCase()}</span>
                  </div>
                  <div>
                    <p className="font-semibold text-white text-sm">{vol.name}</p>
                    <div className="flex items-center gap-1 text-xs text-white/40 mt-0.5">
                      <MapPin size={10} /> {vol.location || 'No location'}
                    </div>
                  </div>
                </div>
                {vol.availability
                  ? <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-full border border-emerald-500/20">
                      <CheckCircle size={10} /> Available
                    </span>
                  : <span className="flex items-center gap-1 text-xs text-red-400 bg-red-500/10 px-2 py-1 rounded-full border border-red-500/20">
                      <XCircle size={10} /> Busy
                    </span>
                }
              </div>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {(vol.skills || []).slice(0, 5).map(s => (
                  <span key={s} className="text-xs px-2 py-0.5 bg-white/5 border border-white/8 rounded-full text-white/50">{s}</span>
                ))}
                {(vol.skills || []).length > 5 && (
                  <span className="text-xs px-2 py-0.5 text-white/30">+{vol.skills.length - 5}</span>
                )}
              </div>

              <div className="flex gap-4 text-xs text-white/40 pt-3 border-t border-white/6">
                <span className="flex items-center gap-1">
                  <Star size={11} className="text-amber-400" /> {vol.completedTasks || 0} tasks
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={11} className="text-blue-400" /> {vol.impactHours || 0} hrs
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
