import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building2, KeyRound, Loader2, Cloud, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import AnimatedBackground from '../components/AnimatedBackground';

export default function OnboardingPage() {
  const { refreshTenant, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('create');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/tenants', { name, description });
      toast.success(`Vault "${data.tenant.name}" created! Invite code: ${data.invite_code}`);
      await refreshTenant();
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create club/department.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/tenants/join', { code: inviteCode.trim().toUpperCase() });
      toast.success(data.message || 'Joined successfully!');
      await refreshTenant();
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Invalid invitation code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#080B12] px-4 py-12">
      <AnimatedBackground />
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card relative z-10 w-full max-w-lg rounded-2xl p-8"
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud className="h-6 w-6 text-emerald-400" />
            <span className="text-lg font-bold text-white">
              Campus<span className="text-emerald-400">Drive</span>
            </span>
          </div>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>

        <h1 className="text-2xl font-bold text-white">Set up your workspace</h1>
        <p className="mt-1 text-sm text-slate-400">
          Create a new ABES club/department vault or join one with an invite code.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-[#0D121C] p-1 border border-white/5">
          <button
            onClick={() => setTab('create')}
            className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
              tab === 'create'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Building2 className="h-4 w-4" /> Create Club
          </button>
          <button
            onClick={() => setTab('join')}
            className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
              tab === 'join'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <KeyRound className="h-4 w-4" /> Join with Code
          </button>
        </div>

        {tab === 'create' ? (
          <form onSubmit={handleCreate} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Club or Department Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., GDG ABES / CSE Department"
                className="w-full rounded-xl border border-white/10 bg-[#0D121C] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500/60"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Description (optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Shared notes, posters, and event assets"
                className="w-full rounded-xl border border-white/10 bg-[#0D121C] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500/60"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 shadow-glow transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create Vault (15 MB)'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Invitation Code
              </label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="e.g., ABES-7K4M-9P2Q"
                className="w-full rounded-xl border border-white/10 bg-[#0D121C] px-3.5 py-2.5 font-mono text-sm uppercase tracking-wider text-white placeholder-slate-500 outline-none focus:border-cyan-500/60"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-2.5 text-sm font-semibold text-slate-950 shadow-glow-cyan transition hover:bg-cyan-400 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Join Vault'}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
