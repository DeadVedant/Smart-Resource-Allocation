import { useEffect, useState } from 'react';
import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Database, Edit2, ListTodo, Loader2, Plus, Trash2, Users, X, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import Layout from '../components/Layout';
import TaskCard from '../components/TaskCard';
import { loadDemoData } from '../utils/demoData';

const EMPTY_TASK = {
  title: '',
  description: '',
  requiredSkills: '',
  location: '',
  urgency: 'medium',
  estimatedHours: 4,
};

export default function NgoDashboard() {
  const { userProfile } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(EMPTY_TASK);
  const [saving, setSaving] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [applicantsModal, setApplicantsModal] = useState(null);
  const [volunteers, setVolunteers] = useState({});

  useEffect(() => {
    if (!userProfile?.id) return undefined;

    const tasksQuery = query(collection(db, 'tasks'), where('createdBy', '==', userProfile.id));
    return onSnapshot(tasksQuery, (snapshot) => {
      setTasks(snapshot.docs.map((taskDoc) => ({ id: taskDoc.id, ...taskDoc.data() })));
    });
  }, [userProfile]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);

    try {
      const taskPayload = {
        ...form,
        requiredSkills: form.requiredSkills
          .split(',')
          .map((skill) => skill.trim())
          .filter(Boolean),
        estimatedHours: Number(form.estimatedHours),
        createdBy: userProfile.id,
        ngoName: userProfile.name,
        assignedVolunteers: editingTask?.assignedVolunteers || [],
        applicants: editingTask?.applicants || [],
        status: editingTask?.status || 'open',
      };

      if (editingTask) {
        await updateDoc(doc(db, 'tasks', editingTask.id), taskPayload);
        addToast('Task updated!', 'success');
      } else {
        await addDoc(collection(db, 'tasks'), {
          ...taskPayload,
          createdAt: serverTimestamp(),
        });
        addToast('Task created!', 'success');
      }

      setShowForm(false);
      setEditingTask(null);
      setForm(EMPTY_TASK);
    } catch (error) {
      addToast(`Error: ${error.message}`, 'error');
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(task) {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description,
      requiredSkills: (task.requiredSkills || []).join(', '),
      location: task.location,
      urgency: task.urgency,
      estimatedHours: task.estimatedHours,
    });
    setShowForm(true);
  }

  async function handleDelete(taskId) {
    if (!confirm('Delete this task?')) return;

    await deleteDoc(doc(db, 'tasks', taskId));
    addToast('Task deleted.', 'info');
  }

  async function openApplicants(task) {
    setApplicantsModal(task);
    const ids = [...new Set([...(task.applicants || []), ...(task.assignedVolunteers || [])])];
    const fetchedVolunteers = {};

    for (const volunteerId of ids) {
      if (!volunteers[volunteerId]) {
        const volunteerSnapshot = await getDoc(doc(db, 'users', volunteerId));
        if (volunteerSnapshot.exists()) {
          fetchedVolunteers[volunteerId] = { id: volunteerSnapshot.id, ...volunteerSnapshot.data() };
        }
      }
    }

    setVolunteers((current) => ({ ...current, ...fetchedVolunteers }));
  }

  async function assignVolunteer(task, volunteerId) {
    await updateDoc(doc(db, 'tasks', task.id), {
      assignedVolunteers: arrayUnion(volunteerId),
      status: 'assigned',
      assignedAt: serverTimestamp(),
    });

    addToast('Volunteer assigned!', 'success');
    setApplicantsModal((current) => ({
      ...current,
      assignedVolunteers: [...(current.assignedVolunteers || []), volunteerId],
      status: 'assigned',
    }));
  }

  async function handleLoadDemo() {
    setLoadingDemo(true);
    try {
      const result = await loadDemoData(userProfile.id, userProfile.name);
      addToast(`Demo sync complete: ${result.volunteers} volunteers added, ${result.tasks} tasks added.`, 'success');
    } catch (error) {
      addToast(`Error loading demo: ${error.message}`, 'error');
    } finally {
      setLoadingDemo(false);
    }
  }

  const stats = {
    total: tasks.length,
    open: tasks.filter((task) => task.status === 'open').length,
    assigned: tasks.filter((task) => task.status === 'assigned' || task.status === 'in-progress').length,
    completed: tasks.filter((task) => task.status === 'completed').length,
  };

  return (
    <Layout>
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">NGO Dashboard</h1>
          <p className="text-white/40 mt-1">{userProfile?.name}</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleLoadDemo}
            disabled={loadingDemo}
            className="flex items-center gap-2 px-4 py-2 bg-gray-800 border border-white/10 text-white/70 rounded-xl text-sm hover:border-white/20 hover:text-white transition-all disabled:opacity-50"
          >
            {loadingDemo ? <Loader2 size={15} className="animate-spin" /> : <Database size={15} />}
            Load Demo Data
          </button>
          <button
            onClick={() => {
              setShowForm(true);
              setEditingTask(null);
              setForm(EMPTY_TASK);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-medium transition-all"
          >
            <Plus size={16} />
            New Task
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Tasks', value: stats.total, color: 'text-white' },
          { label: 'Open', value: stats.open, color: 'text-emerald-400' },
          { label: 'In Progress', value: stats.assigned, color: 'text-blue-400' },
          { label: 'Tasks Completed', value: stats.completed, color: 'text-gray-400' },
        ].map((stat) => (
          <div key={stat.label} className="bg-gray-900 border border-white/8 rounded-2xl p-4">
            <div className={`text-2xl font-bold font-mono ${stat.color}`}>{stat.value}</div>
            <div className="text-xs text-white/40 mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      {tasks.length === 0 ? (
        <div className="text-center py-20 text-white/30">
          <ListTodo size={48} className="mx-auto mb-4 opacity-20" />
          <p className="text-lg">No tasks yet</p>
          <p className="text-sm mt-1">Create your first task or load demo data.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              actions={
                <>
                  <button
                    onClick={() => openApplicants(task)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600/20 text-blue-400 rounded-lg text-xs hover:bg-blue-600/30 transition-all"
                  >
                    <Users size={13} />
                    {task.applicants?.length || 0} Applicants
                  </button>
                  <button
                    onClick={() => navigate(`/ngo/ai-match/${task.id}`)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600/20 text-purple-400 rounded-lg text-xs hover:bg-purple-600/30 transition-all"
                  >
                    <Zap size={13} />
                    AI Suggestions
                  </button>
                  <button onClick={() => handleEdit(task)} className="p-1.5 text-white/40 hover:text-white transition-colors ml-auto">
                    <Edit2 size={14} />
                  </button>
                  <button onClick={() => handleDelete(task.id)} className="p-1.5 text-white/40 hover:text-red-400 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </>
              }
            />
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-white/10 rounded-2xl w-full max-w-lg p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-white">{editingTask ? 'Edit Task' : 'Create Task'}</h2>
              <button onClick={() => setShowForm(false)} className="text-white/40 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {[
                { label: 'Title', key: 'title', type: 'text', placeholder: 'Task title' },
                { label: 'Location', key: 'location', type: 'text', placeholder: 'e.g. Pune' },
                { label: 'Required Skills (comma separated)', key: 'requiredSkills', type: 'text', placeholder: 'medical, first-aid' },
                { label: 'Estimated Hours', key: 'estimatedHours', type: 'number', placeholder: '4' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-xs text-white/40 mb-1 uppercase tracking-wider">{field.label}</label>
                  <input
                    type={field.type}
                    value={form[field.key]}
                    onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))}
                    placeholder={field.placeholder}
                    required
                    className="w-full px-4 py-2.5 bg-gray-950 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>
              ))}
              <div>
                <label className="block text-xs text-white/40 mb-1 uppercase tracking-wider">Description</label>
                <textarea
                  value={form.description}
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                  rows={3}
                  required
                  className="w-full px-4 py-2.5 bg-gray-950 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors resize-none"
                />
              </div>
              <div>
                <label className="block text-xs text-white/40 mb-1 uppercase tracking-wider">Urgency</label>
                <select
                  value={form.urgency}
                  onChange={(event) => setForm((current) => ({ ...current, urgency: event.target.value }))}
                  className="w-full px-4 py-2.5 bg-gray-950 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 py-2.5 border border-white/10 text-white/60 rounded-xl text-sm hover:border-white/20 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  {editingTask ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {applicantsModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-white/10 rounded-2xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-white">Applicants - {applicantsModal.title}</h2>
              <button onClick={() => setApplicantsModal(null)} className="text-white/40 hover:text-white">
                <X size={20} />
              </button>
            </div>
            {(applicantsModal.applicants?.length || 0) === 0 ? (
              <p className="text-white/30 text-sm">No applicants yet.</p>
            ) : (
              <div className="space-y-3">
                {applicantsModal.applicants.map((volunteerId) => {
                  const volunteer = volunteers[volunteerId];
                  const isAssigned = applicantsModal.assignedVolunteers?.includes(volunteerId);

                  return (
                    <div key={volunteerId} className="flex items-center justify-between p-3 bg-gray-950 rounded-xl border border-white/6 gap-3">
                      <div>
                        <p className="font-medium text-white text-sm">{volunteer?.name || 'Loading...'}</p>
                        <p className="text-xs text-white/40">
                          {volunteer?.location || 'Unknown'} - {(volunteer?.skills || []).slice(0, 2).join(', ')}
                        </p>
                      </div>
                      {isAssigned ? (
                        <span className="text-xs text-emerald-400">Assigned</span>
                      ) : (
                        <button
                          onClick={() => assignVolunteer(applicantsModal, volunteerId)}
                          className="text-xs px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-all"
                        >
                          Assign
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
