import { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';
import Layout from '../components/Layout';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { Users, ListTodo, CheckCircle, Clock, TrendingUp, Loader2 } from 'lucide-react';

const COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#6b7280'];

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [usersSnap, tasksSnap] = await Promise.all([
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'tasks')),
      ]);

      const users = usersSnap.docs.map(d => d.data());
      const tasks = tasksSnap.docs.map(d => d.data());

      const volunteers = users.filter(u => u.role === 'volunteer');
      const ngos = users.filter(u => u.role === 'ngo');

      const tasksByStatus = ['open', 'assigned', 'in-progress', 'completed'].map(s => ({
        name: s.charAt(0).toUpperCase() + s.slice(1),
        value: tasks.filter(t => t.status === s).length,
      }));

      const tasksByUrgency = ['high', 'medium', 'low'].map(u => ({
        name: u.charAt(0).toUpperCase() + u.slice(1),
        value: tasks.filter(t => t.urgency === u).length,
      }));

      const totalHours = volunteers.reduce((sum, v) => sum + (v.impactHours || 0), 0);

      setStats({ volunteers, ngos, tasks, tasksByStatus, tasksByUrgency, totalHours });
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return (
    <Layout>
      <div className="flex items-center justify-center h-64">
        <Loader2 size={32} className="animate-spin text-emerald-500" />
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Admin Analytics</h1>
        <p className="text-white/40 mt-1">Platform-wide overview</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Volunteers', value: stats.volunteers.length, icon: Users, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
          { label: 'NGOs', value: stats.ngos.length, icon: TrendingUp, color: 'text-blue-400', bg: 'bg-blue-500/10' },
          { label: 'Active Tasks', value: stats.tasks.filter(t => t.status !== 'completed').length, icon: ListTodo, color: 'text-amber-400', bg: 'bg-amber-500/10' },
          { label: 'Completed Tasks', value: stats.tasks.filter(t => t.status === 'completed').length, icon: CheckCircle, color: 'text-purple-400', bg: 'bg-purple-500/10' },
        ].map(kpi => (
          <div key={kpi.label} className="bg-gray-900 border border-white/8 rounded-2xl p-5">
            <div className={`w-10 h-10 ${kpi.bg} rounded-xl flex items-center justify-center mb-3`}>
              <kpi.icon size={18} className={kpi.color} />
            </div>
            <div className="text-3xl font-bold text-white font-mono">{kpi.value}</div>
            <div className="text-xs text-white/40 mt-1">{kpi.label}</div>
          </div>
        ))}
      </div>

      {/* Total impact */}
      <div className="bg-gradient-to-r from-emerald-900/40 to-blue-900/40 border border-emerald-500/20 rounded-2xl p-6 mb-8">
        <div className="flex items-center gap-4">
          <Clock size={32} className="text-emerald-400" />
          <div>
            <p className="text-white/40 text-sm">Total Community Impact</p>
            <p className="text-4xl font-bold text-white font-mono">{stats.totalHours}<span className="text-xl font-normal text-white/40 ml-1">hours</span></p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Tasks by status */}
        <div className="bg-gray-900 border border-white/8 rounded-2xl p-6">
          <h3 className="font-semibold text-white mb-5">Tasks by Status</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stats.tasksByStatus}>
              <XAxis dataKey="name" tick={{ fill: '#ffffff40', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#ffffff40', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#111', border: '1px solid #ffffff20', borderRadius: '8px', color: '#fff' }} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {stats.tasksByStatus.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Tasks by urgency */}
        <div className="bg-gray-900 border border-white/8 rounded-2xl p-6">
          <h3 className="font-semibold text-white mb-5">Tasks by Urgency</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={stats.tasksByUrgency}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={4}
                dataKey="value"
              >
                {stats.tasksByUrgency.map((_, i) => (
                  <Cell key={i} fill={['#ef4444', '#f59e0b', '#22c55e'][i]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#111', border: '1px solid #ffffff20', borderRadius: '8px', color: '#fff' }} />
              <Legend formatter={(value) => <span className="text-white/60 text-xs">{value}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Top volunteers */}
        <div className="bg-gray-900 border border-white/8 rounded-2xl p-6 lg:col-span-2">
          <h3 className="font-semibold text-white mb-5">Top Volunteers by Impact Hours</h3>
          <div className="space-y-3">
            {[...stats.volunteers]
              .sort((a, b) => (b.impactHours || 0) - (a.impactHours || 0))
              .slice(0, 5)
              .map((vol, i) => (
                <div key={vol.email} className="flex items-center gap-4">
                  <span className="text-white/30 text-xs font-mono w-5">#{i + 1}</span>
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center text-sm font-bold text-emerald-400">
                    {vol.name?.[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium">{vol.name}</p>
                    <p className="text-white/30 text-xs">{vol.location}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-white font-mono text-sm">{vol.impactHours || 0}h</p>
                    <p className="text-white/30 text-xs">{vol.completedTasks || 0} tasks</p>
                  </div>
                  <div className="w-32 h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${Math.min(100, ((vol.impactHours || 0) / 120) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
