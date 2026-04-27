import { useEffect, useRef, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { Bell, CheckCircle, Clock, X, Zap } from 'lucide-react';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';

function timeAgo(timestamp) {
  if (!timestamp?.seconds) return 'just now';

  const diff = Math.floor(Date.now() / 1000 - timestamp.seconds);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function NotificationsBell() {
  const { userProfile } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    const onMouseDown = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  useEffect(() => {
    if (!userProfile?.id || userProfile.role !== 'volunteer') return undefined;

    const volunteerQuery = query(
      collection(db, 'tasks'),
      where('assignedVolunteers', 'array-contains', userProfile.id),
      limit(10)
    );

    return onSnapshot(volunteerQuery, (snapshot) => {
      const items = snapshot.docs
        .map((taskDoc) => ({
          id: taskDoc.id,
          type: 'assigned',
          title: 'You were assigned a task',
          body: taskDoc.data().title,
          ts: taskDoc.data().assignedAt || taskDoc.data().createdAt,
        }))
        .sort((left, right) => (right.ts?.seconds || 0) - (left.ts?.seconds || 0));

      setNotifications(items);
      setUnread(items.length);
    });
  }, [userProfile]);

  useEffect(() => {
    if (!userProfile?.id || userProfile.role !== 'ngo') return undefined;

    const ngoQuery = query(collection(db, 'tasks'), where('createdBy', '==', userProfile.id), limit(10));

    return onSnapshot(ngoQuery, (snapshot) => {
      const items = snapshot.docs
        .filter((taskDoc) => (taskDoc.data().applicants || []).length > 0)
        .map((taskDoc) => ({
          id: `${taskDoc.id}-applications`,
          type: 'applicant',
          title: 'New volunteer application',
          body: `Someone applied to "${taskDoc.data().title}"`,
          ts: taskDoc.data().applicationsUpdatedAt || taskDoc.data().createdAt,
        }))
        .sort((left, right) => (right.ts?.seconds || 0) - (left.ts?.seconds || 0))
        .slice(0, 10);

      setNotifications(items);
      setUnread(items.length);
    });
  }, [userProfile]);

  function handleOpen() {
    setOpen((current) => !current);
    if (!open) {
      setUnread(0);
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={handleOpen}
        className="relative p-2 text-white/40 hover:text-white transition-colors rounded-lg hover:bg-white/5"
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center font-bold">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 w-80 bg-gray-900 border border-white/10 rounded-2xl shadow-2xl shadow-black/50 z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/8">
            <h3 className="font-semibold text-white text-sm">Notifications</h3>
            <button onClick={() => setOpen(false)} className="text-white/30 hover:text-white">
              <X size={15} />
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="text-center py-10 text-white/30">
                <Bell size={28} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No notifications yet.</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className="flex items-start gap-3 px-4 py-3 border-b border-white/5 hover:bg-white/3 transition-colors"
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      notification.type === 'assigned' ? 'bg-emerald-500/15' : 'bg-blue-500/15'
                    }`}
                  >
                    {notification.type === 'assigned' ? (
                      <CheckCircle size={14} className="text-emerald-400" />
                    ) : (
                      <Zap size={14} className="text-blue-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-xs font-medium">{notification.title}</p>
                    <p className="text-white/50 text-xs mt-0.5 truncate">{notification.body}</p>
                    <p className="text-white/25 text-xs mt-1 flex items-center gap-1">
                      <Clock size={10} /> {timeAgo(notification.ts)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
