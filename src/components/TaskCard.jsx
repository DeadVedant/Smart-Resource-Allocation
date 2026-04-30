import { MapPin, Clock, Zap, Tag } from 'lucide-react';

const urgencyConfig = {
  high: { label: 'High', bg: 'bg-red-500/15', text: 'text-red-400', border: 'border-red-500/30', dot: 'bg-red-500' },
  medium: { label: 'Medium', bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/30', dot: 'bg-amber-500' },
  low: { label: 'Low', bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/30', dot: 'bg-emerald-500' },
};

const statusConfig = {
  open: { label: 'Open', color: 'bg-emerald-500/15 text-emerald-400' },
  assigned: { label: 'Assigned', color: 'bg-blue-500/15 text-blue-400' },
  'in-progress': { label: 'In Progress', color: 'bg-amber-500/15 text-amber-400' },
  completed: { label: 'Completed', color: 'bg-gray-500/15 text-gray-400' },
};

export default function TaskCard({ task, actions, compact = false }) {
  const urg = urgencyConfig[task.urgency] || urgencyConfig.low;
  const stat = statusConfig[task.status] || statusConfig.open;

  return (
    <div className="bg-gray-900 border border-white/8 rounded-2xl p-5 hover:border-white/16 transition-all hover:shadow-lg group">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="font-semibold text-white text-base leading-snug group-hover:text-emerald-400 transition-colors">
          {task.title}
        </h3>
        <div className="flex gap-2 shrink-0">
          <span className={`text-xs px-2 py-0.5 rounded-full border font-mono ${urg.bg} ${urg.text} ${urg.border} flex items-center gap-1`}>
            <span className={`w-1.5 h-1.5 rounded-full ${urg.dot}`} />
            {urg.label}
          </span>
        </div>
      </div>

      {!compact && (
        <p className="text-sm text-white/50 mb-4 line-clamp-2">{task.description}</p>
      )}

      {/* Meta */}
      <div className="flex flex-wrap gap-3 mb-4 text-xs text-white/40">
        <span className="flex items-center gap-1">
          <MapPin size={12} />
          {task.location}
        </span>
        <span className="flex items-center gap-1">
          <Clock size={12} />
          ~{task.estimatedHours}h
        </span>
        <span className={`px-2 py-0.5 rounded-full text-xs ${stat.color}`}>
          {stat.label}
        </span>
      </div>

      {/* Skills */}
      {task.requiredSkills?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {task.requiredSkills.map(skill => (
            <span key={skill} className="text-xs px-2 py-0.5 bg-white/5 border border-white/8 rounded-full text-white/50">
              {skill}
            </span>
          ))}
        </div>
      )}

      {/* NGO */}
      {task.ngoName && (
        <p className="text-xs text-white/30 mb-3">By {task.ngoName}</p>
      )}

      {/* Actions */}
      {actions && (
        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-white/6">
          {actions}
        </div>
      )}
    </div>
  );
}
