import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  Loader2,
  MapPin,
  MessageSquare,
  RefreshCw,
  Star,
  User,
  Zap,
} from 'lucide-react';
import { db } from '../services/firebase';
import { useToast } from '../hooks/useToast';
import { findBestVolunteerMatches } from '../services/gemini';
import Layout from '../components/Layout';

export default function AiMatchPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [task, setTask] = useState(null);
  const [volunteers, setVolunteers] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [assigning, setAssigning] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadPageData() {
      try {
        const taskSnapshot = await getDoc(doc(db, 'tasks', taskId));
        if (!taskSnapshot.exists()) {
          navigate('/ngo');
          return;
        }

        const taskData = taskSnapshot.data();
        setTask({ id: taskSnapshot.id, ...taskData });

        if (taskData.aiSuggestions?.length > 0) {
          setMatches(taskData.aiSuggestions);
        }

        const volunteersSnapshot = await getDocs(
          query(collection(db, 'users'), where('role', '==', 'volunteer'), where('availability', '==', true))
        );

        setVolunteers(volunteersSnapshot.docs.map((volunteerDoc) => ({ id: volunteerDoc.id, ...volunteerDoc.data() })));
      } catch (loadError) {
        addToast(`Error loading data: ${loadError.message}`, 'error');
      } finally {
        setFetching(false);
      }
    }

    loadPageData();
  }, [taskId, navigate, addToast]);

  async function runAiMatch() {
    if (!task) return;

    setLoading(true);
    setError('');
    setMatches([]);

    try {
      const results = await findBestVolunteerMatches(task, volunteers);
      if (!results.length) {
        setError('Unable to fetch suggestions. Please assign manually.');
      } else {
        setMatches(results);
        await updateDoc(doc(db, 'tasks', taskId), {
          aiSuggestions: results
        });
      }
    } catch (matchError) {
      setError('Unable to fetch suggestions. Please assign manually.');
    } finally {
      setLoading(false);
    }
  }

  async function assignVolunteer(match) {
    setAssigning(match.id);
    try {
      await updateDoc(doc(db, 'tasks', taskId), {
        assignedVolunteers: arrayUnion(match.id),
        status: 'assigned',
        assignedAt: serverTimestamp(),
      });
      addToast(`${match.name} has been assigned!`, 'success');
      setMatches((current) => current.map((item) => (item.id === match.id ? { ...item, assigned: true } : item)));
    } catch (assignError) {
      addToast(`Error assigning: ${assignError.message}`, 'error');
    } finally {
      setAssigning(null);
    }
  }

  if (fetching) {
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
      <div className="mb-8">
        <button
          onClick={() => navigate('/ngo')}
          className="flex items-center gap-2 text-white/40 hover:text-white text-sm mb-4 transition-colors"
        >
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">AI Volunteer Suggestions</h1>
            <p className="text-white/40 mt-1">
              Find the best volunteers for <span className="text-emerald-400">{task?.title}</span>
            </p>
          </div>
          <button
            onClick={runAiMatch}
            disabled={loading || volunteers.length === 0}
            className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-purple-600 to-emerald-600 hover:from-purple-500 hover:to-emerald-500 text-white font-semibold rounded-xl transition-all disabled:opacity-50 shadow-lg shadow-purple-500/20 shrink-0"
          >
            {loading ? <Loader2 size={17} className="animate-spin" /> : <Zap size={17} />}
            {loading ? 'Analyzing...' : 'Get Smart Recommendations'}
          </button>
        </div>
      </div>

      {task && (
        <div className="bg-gray-900 border border-white/8 rounded-2xl p-5 mb-8">
          <div className="grid sm:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-white/40 text-xs uppercase tracking-wider">Skills Needed</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {task.requiredSkills?.map((skill) => (
                  <span key={skill} className="px-2 py-0.5 bg-white/5 border border-white/8 rounded-full text-white/60 text-xs">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <span className="text-white/40 text-xs uppercase tracking-wider">Location</span>
              <p className="text-white mt-1">{task.location}</p>
            </div>
            <div>
              <span className="text-white/40 text-xs uppercase tracking-wider">Urgency</span>
              <p
                className={`mt-1 font-semibold capitalize ${
                  task.urgency === 'high'
                    ? 'text-red-400'
                    : task.urgency === 'medium'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                }`}
              >
                {task.urgency}
              </p>
            </div>
            <div>
              <span className="text-white/40 text-xs uppercase tracking-wider">Available Volunteers</span>
              <p className="text-white mt-1 font-mono">{volunteers.length}</p>
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="text-center py-20">
          <div className="inline-flex flex-col items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-2 border-purple-500/20 border-t-purple-500 animate-spin" />
              <Zap size={20} className="absolute inset-0 m-auto text-purple-400" />
            </div>
            <div>
              <p className="text-white font-medium">Generating decision support insights for {volunteers.length} volunteers.</p>
              <p className="text-white/40 text-sm mt-1">Analyzing skills, location, availability, urgency, and reliability.</p>
            </div>
          </div>
        </div>
      )}

      {error && !loading && (
        <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl mb-6 text-red-400">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-sm">Matching failed</p>
            <p className="text-sm opacity-80 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {!loading && !error && matches.length === 0 && (
        <div className="text-center py-20 text-white/30">
          <div className="w-20 h-20 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mx-auto mb-4">
            <Zap size={32} className="text-purple-400 opacity-60" />
          </div>
          <p className="text-lg font-medium text-white/50">Ready to find suggestions</p>
          <p className="text-sm mt-1">Click "Get Smart Recommendations" to let AI analyze your available volunteers.</p>
          {volunteers.length === 0 && (
            <div className="mt-4 text-amber-400 text-sm flex items-center justify-center gap-2">
              <AlertTriangle size={14} />
              No available volunteers were found. Load demo data or add volunteer profiles first.
            </div>
          )}
        </div>
      )}

      {matches.length > 0 && !loading && (
        <div>
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-lg font-bold text-white">Top Recommendations</h2>
            <span className="text-xs px-2 py-1 bg-purple-500/15 text-purple-400 border border-purple-500/20 rounded-full">
              {matches.length} result{matches.length !== 1 ? 's' : ''}
            </span>
            <button onClick={runAiMatch} className="ml-auto flex items-center gap-1.5 text-sm text-white/40 hover:text-white transition-colors">
              <RefreshCw size={14} /> Refresh Suggestions
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {matches.map((match, index) => {
              const volunteer = volunteers.find((item) => item.id === match.id);
              
              const completedTasks = volunteer?.completedTasks || 0;
              const assignedTasks = volunteer?.assignedTasks || 0;
              let reliabilityScore = 'N/A';
              let reliabilityColor = 'bg-gray-500';
              let reliabilityWidth = '0%';
              let isNew = assignedTasks === 0;
              
              if (!isNew) {
                const score = Math.round((completedTasks / assignedTasks) * 100);
                reliabilityScore = `${score}%`;
                reliabilityWidth = `${score}%`;
                if (score > 80) reliabilityColor = 'bg-emerald-500';
                else if (score >= 50) reliabilityColor = 'bg-amber-500';
                else reliabilityColor = 'bg-red-500';
              }

              return (
                <div
                  key={match.id || index}
                  className={`bg-gray-900 border rounded-2xl p-5 relative overflow-hidden transition-all ${
                    match.assigned ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-white/8 hover:border-purple-500/30'
                  }`}
                >
                  <div
                    className={`absolute top-4 right-4 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold font-mono ${
                      index === 0 ? 'bg-amber-500 text-amber-950' : index === 1 ? 'bg-gray-400 text-gray-900' : 'bg-amber-700 text-white'
                    }`}
                  >
                    #{index + 1}
                  </div>

                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-purple-500/15 border border-purple-500/20 flex items-center justify-center">
                      <span className="text-lg font-bold text-purple-400">{match.name?.[0]?.toUpperCase() || '?'}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-white">{match.name}</p>
                      {volunteer && (
                        <div className="flex items-center gap-1.5 text-xs text-white/40 mt-0.5">
                          <MapPin size={10} />
                          {volunteer.location}
                          <span className="w-1.5 h-1.5 rounded-full ml-1 bg-emerald-500" />
                          Available
                        </div>
                      )}
                    </div>
                  </div>

                  {volunteer?.skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {volunteer.skills.slice(0, 4).map((skill, sIdx) => {
                        const isVerified = sIdx === 0;
                        return (
                          <span
                            key={skill}
                            className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${
                              task?.requiredSkills?.includes(skill)
                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                                : 'bg-white/5 border-white/8 text-white/40'
                            }`}
                          >
                            {skill}
                            {isVerified && (
                              <span title="Verified Skill" className="w-1.5 h-1.5 bg-blue-400 rounded-full" />
                            )}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  <div className="mb-4">
                    <div className="flex justify-between items-end mb-1">
                      <span className="text-xs text-white/40">Reliability Score</span>
                      <span className={`text-xs font-mono font-medium ${isNew ? 'text-white/40' : reliabilityColor.replace('bg-', 'text-')}`}>
                        {isNew ? 'New' : reliabilityScore}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                      {!isNew && (
                        <div className={`h-full ${reliabilityColor}`} style={{ width: reliabilityWidth }} />
                      )}
                    </div>
                  </div>

                  <div className="bg-purple-500/8 border border-purple-500/15 rounded-xl p-3 mb-4">
                    <div className="flex items-center gap-1.5 text-xs text-purple-400 mb-1.5 font-medium">
                      <Star size={11} /> AI Reasoning
                    </div>
                    <p className="text-xs text-white/60 leading-relaxed">{match.reason}</p>
                  </div>

                  <div className="bg-white/4 border border-white/8 rounded-xl p-3 mb-4">
                    <div className="flex items-center gap-1.5 text-xs text-white/40 mb-1.5 font-medium">
                      <MessageSquare size={11} /> Draft Invite
                    </div>
                    <p className="text-xs text-white/50 leading-relaxed italic">"{match.draftMessage}"</p>
                  </div>

                  {match.assigned ? (
                    <div className="flex items-center justify-center gap-2 py-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-sm font-medium">
                      <CheckCircle size={15} /> Assigned
                    </div>
                  ) : (
                    <button
                      onClick={() => assignVolunteer(match)}
                      disabled={assigning === match.id}
                      className="w-full py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {assigning === match.id ? <Loader2 size={14} className="animate-spin" /> : <User size={14} />}
                      Assign Volunteer
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Layout>
  );
}
