import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import Layout from '../components/Layout';
import { useToast } from '../hooks/useToast';
import { Loader2, ShieldAlert, ShieldCheck, Users, Search, Ban } from 'lucide-react';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [toggling, setToggling] = useState(null);
  const { addToast } = useToast();

  useEffect(() => {
    // Fetch all NGOs and Volunteers
    const usersQuery = query(collection(db, 'users'), where('role', 'in', ['ngo', 'volunteer']));
    
    const unsubscribe = onSnapshot(usersQuery, (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (error) => {
      addToast(`Error loading users: ${error.message}`, 'error');
      setLoading(false);
    });

    return unsubscribe;
  }, [addToast]);

  const handleToggleBan = async (user) => {
    setToggling(user.id);
    try {
      const isBanned = user.status === 'banned';
      const newStatus = isBanned ? 'active' : 'banned';
      
      await updateDoc(doc(db, 'users', user.id), {
        status: newStatus
      });
      
      addToast(`${user.name} has been ${isBanned ? 'unbanned' : 'banned'}`, isBanned ? 'success' : 'info');
    } catch (error) {
      addToast(`Error: ${error.message}`, 'error');
    } finally {
      setToggling(null);
    }
  };

  const filteredUsers = users.filter(user => 
    user.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
    user.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <Loader2 size={32} className="animate-spin text-emerald-500" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Manage Users</h1>
          <p className="text-white/40 mt-1">Monitor and manage NGOs and Volunteers</p>
        </div>
        
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 py-2.5 bg-gray-900 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors w-full sm:w-64"
          />
        </div>
      </div>

      <div className="bg-gray-900 border border-white/8 rounded-2xl overflow-hidden">
        {filteredUsers.length === 0 ? (
          <div className="text-center py-16 text-white/30">
            <Users size={48} className="mx-auto mb-4 opacity-20" />
            <p className="text-lg">No users found</p>
            <p className="text-sm mt-1">Try adjusting your search criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-white/60">
              <thead className="text-xs uppercase bg-gray-950/50 text-white/40 border-b border-white/8">
                <tr>
                  <th className="px-6 py-4 font-medium">User</th>
                  <th className="px-6 py-4 font-medium">Role</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredUsers.map((user) => {
                  const isBanned = user.status === 'banned';
                  return (
                    <tr key={user.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isBanned ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                            <span className="font-bold">{user.name?.[0]?.toUpperCase() || '?'}</span>
                          </div>
                          <div>
                            <div className={`font-medium ${isBanned ? 'text-red-400/70 line-through' : 'text-white'}`}>{user.name}</div>
                            <div className="text-xs text-white/30">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-md text-xs uppercase tracking-wider font-mono ${
                          user.role === 'ngo' ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5">
                          {isBanned ? (
                            <span className="flex items-center gap-1 text-red-400 text-xs font-medium">
                              <Ban size={14} /> Banned
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-emerald-400 text-xs font-medium">
                              <ShieldCheck size={14} /> Active
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleToggleBan(user)}
                          disabled={toggling === user.id}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-50 ${
                            isBanned 
                              ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' 
                              : 'bg-red-500/10 text-red-400 hover:bg-red-500/20'
                          }`}
                        >
                          {toggling === user.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : isBanned ? (
                            <ShieldCheck size={14} />
                          ) : (
                            <ShieldAlert size={14} />
                          )}
                          {isBanned ? 'Unban' : 'Ban'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
