import { useEffect, useState } from 'react';
import {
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
import { CheckCircle, Edit2, ListTodo, Loader2, Users, X, Zap, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import Layout from '../components/Layout';
import TaskCard from '../components/TaskCard';

const STATUS_TABS = ['all', 'open', 'assigned', 'in-progress', 'completed'];

export default function NgoTasks() {
  const { userProfile } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [applicantsModal, setApplicantsModal] = useState(null);
  const [volunteers, setVolunteers] = useState({});
  const [editModal, setEditModal] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!userProfile?.id) return undefined;

    const tasksQuery = query(collection(db, 'tasks'), where('createdBy', '==', userProfile.id));
    return onSnapshot(tasksQuery, (snapshot) => {
      setTasks(snapshot.docs.map((taskDoc) => ({ id: taskDoc.id, ...taskDoc.data() })));
    });
  }, [userProfile]);

  const filteredTasks = statusFilter === 'all' ? tasks : tasks.filter((task) => task.status === statusFilter);

  async function openApplicants(task) {
    setApplicantsModal(task);
    const ids = [...new Set([...(task.applicants || []), ...(task.assignedVolunteers || [])])];
    const unfetchedIds = ids.filter((volunteerId) => !volunteers[volunteerId]);

    if (!unfetchedIds.length) return;

    const fetchedVolunteers = {};
    await Promise.all(
      unfetchedIds.map(async (volunteerId) => {
        const volunteerSnapshot = await getDoc(doc(db, 'users', volunteerId));
        if (volunteerSnapshot.exists()) {
          fetchedVolunteers[volunteerId] = { id: volunteerSnapshot.id, ...volunteerSnapshot.data() };
        }
      })
    );

    setVolunteers((current) => ({ ...current, ...fetchedVolunteers }));
  }

  async function assignVolunteer(task, volunteerId) {
    await updateDoc(doc(db, 'tasks', task.id), {
      assignedVolunteers: arrayUnion(volunteerId),
      status: 'assigned',
      assignedAt: serverTimestamp(),
    });

    setApplicantsModal((current) => ({
      ...current,
      assignedVolunteers: [...(current.assignedVolunteers || []), volunteerId],
      status: 'assigned',
    }));
    addToast('Volunteer assigned!', 'success');
  }

  async function updateStatus(task, newStatus) {
    const payload = { status: newStatus };
    if (newStatus === 'completed') {
      payload.completedAt = serverTimestamp();
    }

    await updateDoc(doc(db, 'tasks', task.id), payload);
    addToast(`Status updated to "${newStatus}".`, 'success');
  }

  async function handleDelete(taskId) {
    if (!confirm('Delete this task permanently?')) return;

    await deleteDoc(doc(db, 'tasks', taskId));
    addToast('Task deleted.', 'info');
  }

  async function handleEditSave(event) {
    event.preventDefault();
    setSaving(true);

    try {
      const { id, ...taskData } = editModal;
      await updateDoc(doc(db, 'tasks', id), {
        ...taskData,
        requiredSkills:
          typeof taskData.requiredSkills === 'string'
            ? taskData.requiredSkills.split(',').map((skill) => skill.trim()).filter(Boolean)
            : taskData.requiredSkills,
        estimatedHours: Number(taskData.estimatedHours),
      });

      addToast('Task updated!', 'success');
      setEditModal(null);
    } catch (error) {
      addToast(`Error: ${error.message}`, 'error');
    } finally {
      setSaving(false);
    }
  }

  const counts = STATUS_TABS.reduce((result, status) => {
    result[status] = status === 'all' ? tasks.length : tasks.filter((task) => task.status === status).length;
    return result;
  }, {});

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Task Management</h1>
        <p className="text-white/40 mt-1">All tasks created by your NGO.</p>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-6">
        {STATUS_TABS.map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all flex items-center gap-1.5 ${
              statusFilter === status
                ? 'bg-emerald-600 text-white'
                : 'bg-gray-900 border border-white/8 text-white/40 hover:text-white hover:border-white/20'
            }`}
          >
            {status}
            <span className={`font-mono ${statusFilter === status ? 'text-white/70' : 'text-white/25'}`}>
              {counts[status]}
            </span>
          </button>
        ))}
      </div>

      {filteredTasks.length === 0 ? (
        <div className="text-center py-20 text-white/30">
          <ListTodo size={44} className="mx-auto mb-4 opacity-20" />
          <p>No {statusFilter !== 'all' ? statusFilter : ''} tasks found.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              actions={
                <>
                  <button
                    onClick={() => openApplicants(task)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-600/20 text-blue-400 rounded-lg text-xs hover:bg-blue-600/30 transition-all"
                  >
                    <Users size={12} />
                    {task.applicants?.length || 0}
                  </button>
                  <button
                    onClick={() => navigate(`/ngo/ai-match/${task.id}`)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-purple-600/20 text-purple-400 rounded-lg text-xs hover:bg-purple-600/30 transition-all"
                  >
                    <Zap size={12} /> AI Suggestions
                  </button>
                  <select
                    value={task.status}
                    onChange={(event) => updateStatus(task, event.target.value)}
                    className="flex-1 bg-gray-800 border border-white/10 rounded-lg text-xs text-white/60 px-2 py-1.5 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="open">Open</option>
                    <option value="assigned">Assigned</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                  <button
                    onClick={() => setEditModal({ ...task, requiredSkills: (task.requiredSkills || []).join(', ') })}
                    className="p-1.5 text-white/40 hover:text-white transition-colors"
                  >
                    <Edit2 size={13} />
                  </button>
                  <button
                    onClick={() => handleDelete(task.id)}
                    className="p-1.5 text-white/40 hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </>
              }
            />
          ))}
        </div>
      )}

      {applicantsModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-white/10 rounded-2xl w-full max-w-md p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5">
              <div>
                <h2 className="font-bold text-white">Applicants</h2>
                <p className="text-xs text-white/40 mt-0.5">{applicantsModal.title}</p>
              </div>
              <button onClick={() => setApplicantsModal(null)} className="text-white/40 hover:text-white">
                <X size={20} />
              </button>
            </div>

            {(applicantsModal.applicants?.length || 0) === 0 ? (
              <div className="text-center py-8 text-white/30">
                <Users size={32} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm">No applicants yet.</p>
                <p className="text-xs mt-1">Use AI Suggestions to find best volunteers.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {applicantsModal.applicants.map((volunteerId) => {
                  const volunteer = volunteers[volunteerId];
                  const isAssigned = applicantsModal.assignedVolunteers?.includes(volunteerId);

                  return (
                    <div key={volunteerId} className="flex items-center gap-3 p-3 bg-gray-950 rounded-xl border border-white/6">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
                        <span className="font-bold text-emerald-400 text-sm">{volunteer?.name?.[0] || '?'}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-white text-sm truncate">{volunteer?.name || 'Loading...'}</p>
                        <p className="text-xs text-white/40 truncate">
                          {volunteer?.location || 'Unknown'} - {(volunteer?.skills || []).slice(0, 2).join(', ')}
                        </p>
                      </div>
                      {isAssigned ? (
                        <span className="flex items-center gap-1 text-xs text-emerald-400 shrink-0">
                          <CheckCircle size={12} /> Assigned
                        </span>
                      ) : (
                        <button
                          onClick={() => assignVolunteer(applicantsModal, volunteerId)}
                          className="text-xs px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-all shrink-0"
                        >
                          Assign
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <button
              onClick={() => {
                setApplicantsModal(null);
                navigate(`/ngo/ai-match/${applicantsModal.id}`);
              }}
              className="w-full mt-4 py-2.5 flex items-center justify-center gap-2 bg-purple-600/20 border border-purple-500/20 text-purple-400 rounded-xl text-sm hover:bg-purple-600/30 transition-all"
            >
              <Zap size={14} /> Get Smart Recommendations
            </button>
          </div>
        </div>
      )}

      {editModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900 border border-white/10 rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5">
              <h2 className="font-bold text-white">Edit Task</h2>
              <button onClick={() => setEditModal(null)} className="text-white/40 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleEditSave} className="space-y-4">
              {[
                { label: 'Title', key: 'title', type: 'text' },
                { label: 'Location', key: 'location', type: 'text' },
                { label: 'Required Skills (comma separated)', key: 'requiredSkills', type: 'text' },
                { label: 'Estimated Hours', key: 'estimatedHours', type: 'number' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-xs text-white/40 mb-1 uppercase tracking-wider">{field.label}</label>
                  <input
                    type={field.type}
                    value={editModal[field.key] || ''}
                    onChange={(event) => setEditModal((current) => ({ ...current, [field.key]: event.target.value }))}
                    required
                    className="w-full px-4 py-2.5 bg-gray-950 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>
              ))}
              <div>
                <label className="block text-xs text-white/40 mb-1 uppercase tracking-wider">Description</label>
                <textarea
                  value={editModal.description || ''}
                  onChange={(event) => setEditModal((current) => ({ ...current, description: event.target.value }))}
                  rows={3}
                  className="w-full px-4 py-2.5 bg-gray-950 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500 resize-none transition-colors"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-white/40 mb-1 uppercase tracking-wider">Urgency</label>
                  <select
                    value={editModal.urgency}
                    onChange={(event) => setEditModal((current) => ({ ...current, urgency: event.target.value }))}
                    className="w-full px-3 py-2.5 bg-gray-950 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-white/40 mb-1 uppercase tracking-wider">Status</label>
                  <select
                    value={editModal.status}
                    onChange={(event) => setEditModal((current) => ({ ...current, status: event.target.value }))}
                    className="w-full px-3 py-2.5 bg-gray-950 border border-white/10 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500"
                  >
                    <option value="open">Open</option>
                    <option value="assigned">Assigned</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setEditModal(null)}
                  className="flex-1 py-2.5 border border-white/10 text-white/50 rounded-xl text-sm hover:border-white/20 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
