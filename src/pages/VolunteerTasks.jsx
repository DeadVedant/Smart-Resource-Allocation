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
import { CheckCircle, Clock, Loader2, Search, Zap } from 'lucide-react';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import Layout from '../components/Layout';
import TaskCard from '../components/TaskCard';

export default function VolunteerTasks() {
  const { userProfile, refreshProfile } = useAuth();
  const { addToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [filterSkill, setFilterSkill] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterUrgency, setFilterUrgency] = useState('');
  const [filterStatus, setFilterStatus] = useState('open');
  const [applying, setApplying] = useState(null);

  useEffect(() => {
    const tasksQuery = query(collection(db, 'tasks'));
    return onSnapshot(tasksQuery, (snapshot) => {
      setTasks(snapshot.docs.map((taskDoc) => ({ id: taskDoc.id, ...taskDoc.data() })));
    });
  }, []);

  const isApplied = (task) => task.applicants?.includes(userProfile?.id);
  const isAssigned = (task) => task.assignedVolunteers?.includes(userProfile?.id);

  const filteredTasks = tasks.filter((task) => {
    if (filterStatus === 'open' && task.status !== 'open') return false;
    if (filterStatus === 'applied' && !isApplied(task)) return false;
    if (filterStatus === 'assigned' && !isAssigned(task)) return false;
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
      addToast('Task completed. Great work!', 'success');
    } catch (error) {
      addToast(`Error: ${error.message}`, 'error');
    }
  }

  const tabs = [
    { key: 'open', label: 'Open Tasks', count: tasks.filter((task) => task.status === 'open').length },
    { key: 'applied', label: 'Applied', count: tasks.filter((task) => isApplied(task)).length },
    { key: 'assigned', label: 'Assigned to Me', count: tasks.filter((task) => isAssigned(task)).length },
  ];

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Browse Tasks</h1>
        <p className="text-white/40 mt-1">Find opportunities that match your skills.</p>
      </div>

      <div className="flex gap-1 bg-gray-900 border border-white/8 rounded-xl p-1 mb-6 w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilterStatus(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              filterStatus === tab.key ? 'bg-emerald-600 text-white' : 'text-white/40 hover:text-white'
            }`}
          >
            {tab.label}
            <span
              className={`text-xs px-1.5 py-0.5 rounded-full font-mono ${
                filterStatus === tab.key ? 'bg-white/20 text-white' : 'bg-white/5 text-white/30'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <input
            value={filterSkill}
            onChange={(event) => setFilterSkill(event.target.value)}
            placeholder="Filter by skill..."
            className="pl-8 pr-4 py-2 bg-gray-900 border border-white/10 rounded-lg text-sm text-white placeholder-white/30 focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <input
            value={filterLocation}
            onChange={(event) => setFilterLocation(event.target.value)}
            placeholder="Filter by location..."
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
        {(filterSkill || filterLocation || filterUrgency) && (
          <button
            onClick={() => {
              setFilterSkill('');
              setFilterLocation('');
              setFilterUrgency('');
            }}
            className="px-3 py-2 text-white/40 hover:text-white text-sm border border-white/10 rounded-lg hover:border-white/20 transition-all"
          >
            Clear filters
          </button>
        )}
      </div>

      <p className="text-sm text-white/30 mb-4">
        {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''} found
      </p>

      {filteredTasks.length === 0 ? (
        <div className="text-center py-20 text-white/30">
          <Zap size={44} className="mx-auto mb-4 opacity-20" />
          <p className="text-lg">No tasks found</p>
          <p className="text-sm mt-1">
            {filterStatus === 'applied'
              ? 'You have not applied to any tasks yet.'
              : filterStatus === 'assigned'
                ? 'No tasks assigned to you yet.'
                : 'Try adjusting your filters.'}
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTasks.map((task) => {
            const applied = isApplied(task);
            const assigned = isAssigned(task);

            return (
              <TaskCard
                key={task.id}
                task={task}
                actions={
                  assigned ? (
                    <>
                      <span className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20">
                        <CheckCircle size={12} /> Assigned
                      </span>
                      {task.status !== 'completed' && (
                        <button
                          onClick={() => handleComplete(task)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium transition-all ml-auto"
                        >
                          <CheckCircle size={12} /> Mark Done
                        </button>
                      )}
                    </>
                  ) : applied ? (
                    <span className="flex items-center gap-1.5 text-xs text-amber-400 bg-amber-500/10 px-3 py-1.5 rounded-lg border border-amber-500/20">
                      <Clock size={12} /> Applied - Pending
                    </span>
                  ) : task.status === 'open' ? (
                    <button
                      onClick={() => handleApply(task)}
                      disabled={applying === task.id}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-lg transition-all disabled:opacity-50"
                    >
                      {applying === task.id ? <Loader2 size={13} className="animate-spin" /> : null}
                      Apply Now
                    </button>
                  ) : (
                    <span className="text-xs text-white/30">Not accepting applications</span>
                  )
                }
              />
            );
          })}
        </div>
      )}
    </Layout>
  );
}
