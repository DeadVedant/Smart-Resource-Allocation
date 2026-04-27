import { useEffect, useState } from 'react';
import {
  arrayUnion,
  collection,
  doc,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle, Clock, Loader2, Search, Star, Trophy, Zap } from 'lucide-react';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import Layout from '../components/Layout';
import TaskCard from '../components/TaskCard';

const BADGES = [
  { threshold: 1, label: 'First Step', icon: 'Seed' },
  { threshold: 5, label: 'Helper', icon: 'Support' },
  { threshold: 10, label: 'Champion', icon: 'Trophy' },
  { threshold: 20, label: 'Legend', icon: 'Star' },
];

export default function VolunteerDashboard() {
  const { userProfile, refreshProfile } = useAuth();
  const { addToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [filterSkill, setFilterSkill] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterUrgency, setFilterUrgency] = useState('');
  const [applying, setApplying] = useState(null);

  useEffect(() => {
    const tasksQuery = query(collection(db, 'tasks'));
    const unsubscribe = onSnapshot(tasksQuery, (snapshot) => {
      setTasks(snapshot.docs.map((taskDoc) => ({ id: taskDoc.id, ...taskDoc.data() })));
    });

    return unsubscribe;
  }, []);

  const myAssignedTasks = tasks.filter((task) => task.assignedVolunteers?.includes(userProfile?.id));
  const myAppliedTasks = tasks.filter((task) => task.applicants?.includes(userProfile?.id));

  const filteredTasks = tasks.filter((task) => {
    if (task.status !== 'open') return false;
    if (task.assignedVolunteers?.includes(userProfile?.id)) return false;
    if (task.applicants?.includes(userProfile?.id)) return false;
    if (
      filterSkill &&
      !task.requiredSkills?.some((skill) => skill.toLowerCase().includes(filterSkill.toLowerCase()))
    ) {
      return false;
    }
    if (filterLocation && !task.location?.toLowerCase().includes(filterLocation.toLowerCase())) return false;
    if (filterUrgency && task.urgency !== filterUrgency) return false;
    return true;
  });

  async function handleApply(task) {
    if (!userProfile) return;

    setApplying(task.id);
    try {
      await updateDoc(doc(db, 'tasks', task.id), {
        applicants: arrayUnion(userProfile.id),
        applicationsUpdatedAt: serverTimestamp(),
      });
      addToast('Application submitted!', 'success');
    } catch (error) {
      addToast(`Failed to apply: ${error.message}`, 'error');
    } finally {
      setApplying(null);
    }
  }

  async function handleComplete(task) {
    try {
      await updateDoc(doc(db, 'tasks', task.id), {
        status: 'completed',
        completedAt: serverTimestamp(),
        completedBy: userProfile.id,
      });
      await updateDoc(doc(db, 'users', userProfile.id), {
        completedTasks: increment(1),
        impactHours: increment(task.estimatedHours || 0),
      });
      await refreshProfile();
      addToast('Task marked as completed!', 'success');
    } catch (error) {
      addToast(`Error: ${error.message}`, 'error');
    }
  }

  const earnedBadges = BADGES.filter((badge) => (userProfile?.completedTasks || 0) >= badge.threshold);
  const chartData = [
    { name: 'Tasks', value: userProfile?.completedTasks || 0 },
    { name: 'Hours', value: userProfile?.impactHours || 0 },
  ];

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">
          Welcome back, {userProfile?.name?.split(' ')[0] || 'Volunteer'}
        </h1>
        <p className="text-white/40 mt-1">Here is your volunteer overview.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Tasks Done', value: userProfile?.completedTasks || 0, icon: CheckCircle, color: 'text-emerald-400' },
          { label: 'Impact Hours', value: userProfile?.impactHours || 0, icon: Clock, color: 'text-blue-400' },
          { label: 'Badges', value: earnedBadges.length, icon: Trophy, color: 'text-amber-400' },
          { label: 'Applied', value: myAppliedTasks.length, icon: Star, color: 'text-purple-400' },
        ].map((stat) => (
          <div key={stat.label} className="bg-gray-900 border border-white/8 rounded-2xl p-4">
            <stat.icon size={20} className={`${stat.color} mb-2`} />
            <div className="text-2xl font-bold text-white font-mono">{stat.value}</div>
            <div className="text-xs text-white/40 mt-0.5">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-gray-900 border border-white/8 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">Your Impact</h3>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={chartData}>
              <XAxis dataKey="name" tick={{ fill: '#ffffff40', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip contentStyle={{ background: '#111', border: '1px solid #ffffff20', borderRadius: '8px', color: '#fff' }} />
              <Bar dataKey="value" fill="#22c55e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-900 border border-white/8 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">Badges</h3>
          {earnedBadges.length === 0 ? (
            <p className="text-white/30 text-sm">Complete your first task to earn badges.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {earnedBadges.map((badge) => (
                <div
                  key={badge.label}
                  className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2"
                >
                  <span className="text-xs font-medium text-amber-300">{badge.icon}</span>
                  <span className="text-xs font-medium text-amber-300">{badge.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-gray-900 border border-white/8 rounded-2xl p-5">
          <h3 className="font-semibold text-white mb-4">Assigned to You ({myAssignedTasks.length})</h3>
          {myAssignedTasks.length === 0 ? (
            <p className="text-white/30 text-sm">No tasks assigned yet.</p>
          ) : (
            <div className="space-y-2">
              {myAssignedTasks.slice(0, 3).map((task) => (
                <div key={task.id} className="flex items-center justify-between text-sm gap-3">
                  <span className="text-white/70 truncate">{task.title}</span>
                  {task.status === 'completed' ? (
                    <span className="text-xs text-emerald-400">Completed</span>
                  ) : (
                    <button
                      onClick={() => handleComplete(task)}
                      className="text-xs px-2 py-1 bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 shrink-0"
                    >
                      Done
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div>
        <div className="flex items-center gap-4 mb-4">
          <h2 className="text-lg font-bold text-white">Available Tasks</h2>
          <span className="text-xs px-2 py-1 bg-emerald-500/10 text-emerald-400 rounded-full">
            {filteredTasks.length}
          </span>
        </div>

        <div className="flex flex-wrap gap-3 mb-5">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
            <input
              placeholder="Filter by skill..."
              value={filterSkill}
              onChange={(event) => setFilterSkill(event.target.value)}
              className="pl-8 pr-4 py-2 bg-gray-900 border border-white/10 rounded-lg text-sm text-white placeholder-white/30 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
            <input
              placeholder="Filter by location..."
              value={filterLocation}
              onChange={(event) => setFilterLocation(event.target.value)}
              className="pl-8 pr-4 py-2 bg-gray-900 border border-white/10 rounded-lg text-sm text-white placeholder-white/30 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>
          <select
            value={filterUrgency}
            onChange={(event) => setFilterUrgency(event.target.value)}
            className="px-4 py-2 bg-gray-900 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
          >
            <option value="">All Urgency</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="text-center py-16 text-white/30">
            <Zap size={40} className="mx-auto mb-3 opacity-20" />
            <p>No open tasks match your filters.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                actions={
                  <button
                    onClick={() => handleApply(task)}
                    disabled={applying === task.id}
                    className="flex-1 py-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {applying === task.id && <Loader2 size={14} className="animate-spin" />}
                    Apply
                  </button>
                }
              />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
