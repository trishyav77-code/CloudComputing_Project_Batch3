import React, { useEffect, useState } from 'react';
import { Clock, Link2, Download } from 'lucide-react';
import api from '../services/api';
import { formatDate } from '../utils/format';

export default function SharesPage() {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/share/manage')
      .then(({ data }) => setLinks(data.share_links || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Share Links</h1>
        <p className="mt-1 text-sm text-slate-400">
          All share links expire automatically after 10 minutes and return HTTP 410 thereafter.
        </p>
      </div>

      <div className="glass-card overflow-x-auto rounded-2xl">
        {loading ? (
          <div className="py-12 text-center text-slate-400">Loading share links...</div>
        ) : links.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            No share links generated yet. Create one from the File Manager.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-slate-400">
              <tr>
                <th className="px-4 py-3">File</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Expires At</th>
                <th className="px-4 py-3">Downloads</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {links.map((l) => (
                <tr key={l.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-medium text-white flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-emerald-400" />
                    {l.filename}
                  </td>
                  <td className="px-4 py-3">
                    {l.is_expired || l.is_revoked ? (
                      <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs text-red-400">
                        {l.is_revoked ? 'Revoked' : 'Expired'}
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs text-emerald-300">
                        Active
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {formatDate(l.expires_at)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Download className="h-3.5 w-3.5 text-cyan-400" /> {l.download_count}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
