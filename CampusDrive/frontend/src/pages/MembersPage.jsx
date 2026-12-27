import React, { useEffect, useState } from 'react';
import { Copy, Check, RefreshCw, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/format';

export default function MembersPage() {
  const { tenantData } = useAuth();
  const [members, setMembers] = useState([]);
  const [inviteCode, setInviteCode] = useState('');
  const [copied, setCopied] = useState(false);

  const loadMembers = async () => {
    const { data } = await api.get('/members');
    setMembers(data.members || []);
    setInviteCode(data.invite_code || '');
  };

  useEffect(() => {
    loadMembers().catch(() => toast.error('Failed to load members.'));
  }, []);

  const copyCode = async () => {
    if (!inviteCode) return;
    await navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    toast.success('Invitation code copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const regenerateInvite = async () => {
    try {
      const { data } = await api.post('/tenants/invite');
      setInviteCode(data.invite_code);
      toast.success(`New invite code generated: ${data.invite_code}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Only owners can generate invite codes.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Members</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage your club or department team and share the invitation code.
        </p>
      </div>

      {/* Invite code card */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Active Invitation Code
          </div>
          <div className="mt-1 font-mono text-xl font-bold tracking-wider text-emerald-400">
            {inviteCode || '—'}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={copyCode}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy Code'}
          </button>
          {tenantData?.role === 'owner' && (
            <button
              onClick={regenerateInvite}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-white hover:bg-white/10"
            >
              <RefreshCw className="h-4 w-4" /> New Code
            </button>
          )}
        </div>
      </div>

      {/* Members Table */}
      <div className="glass-card overflow-x-auto rounded-2xl">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/10 text-xs text-slate-400">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {members.map((m) => (
              <tr key={m.id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3 font-medium text-white">{m.full_name}</td>
                <td className="px-4 py-3 text-slate-400">{m.email}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      m.role === 'owner'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-cyan-500/15 text-cyan-300'
                    }`}
                  >
                    <Shield className="h-3 w-3" /> {m.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-400">{formatDate(m.joined_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
