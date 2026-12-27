import React, { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import api from '../services/api';
import { formatDate } from '../utils/format';

const actionBadge = {
  UPLOAD: 'bg-emerald-500/15 text-emerald-300',
  DOWNLOAD: 'bg-cyan-500/15 text-cyan-300',
  SHARE: 'bg-amber-500/15 text-amber-300',
  RESTORE: 'bg-indigo-500/15 text-indigo-300',
  DELETE: 'bg-red-500/15 text-red-400',
};

export default function ActivityPage() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/activities?limit=100')
      .then(({ data }) => setActivities(data.activities || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Activity Log</h1>
        <p className="mt-1 text-sm text-slate-400">
          Immutable audit trail of every upload, download, share, restore, and delete event.
        </p>
      </div>

      <div className="glass-card overflow-x-auto rounded-2xl">
        {loading ? (
          <div className="py-12 text-center text-slate-400">Loading activity log...</div>
        ) : activities.length === 0 ? (
          <div className="py-12 text-center text-slate-400">No events recorded yet.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-slate-400">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">File</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {activities.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${actionBadge[a.action] || 'bg-white/10 text-white'}`}>
                      <Activity className="h-3 w-3" /> {a.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-white">{a.filename}</td>
                  <td className="px-4 py-3 text-slate-400">{a.user_name}</td>
                  <td className="px-4 py-3 text-slate-400">{formatDate(a.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
