import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck, User, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user, tenantData, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="mt-1 text-sm text-slate-400">Your profile and active club/department vault details.</p>
      </div>

      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <User className="h-4 w-4 text-emerald-400" /> Profile
        </div>
        <div className="grid gap-3 text-sm">
          <div>
            <span className="text-slate-400">Name:</span>{' '}
            <span className="text-white font-medium">{user?.full_name || '—'}</span>
          </div>
          <div>
            <span className="text-slate-400">Email:</span>{' '}
            <span className="text-white font-medium">{user?.email || '—'}</span>
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Building2 className="h-4 w-4 text-cyan-400" /> Tenant Information
        </div>
        <div className="grid gap-3 text-sm">
          <div>
            <span className="text-slate-400">Club / Department:</span>{' '}
            <span className="text-white font-medium">{tenantData?.tenant?.name || '—'}</span>
          </div>
          <div>
            <span className="text-slate-400">Role:</span>{' '}
            <span className="inline-flex items-center gap-1 text-emerald-400 font-medium capitalize">
              <ShieldCheck className="h-3.5 w-3.5" /> {tenantData?.role || 'member'}
            </span>
          </div>
          <div>
            <span className="text-slate-400">Invitation Code:</span>{' '}
            <span className="font-mono text-emerald-300">{tenantData?.invite_code || '—'}</span>
          </div>
          <div>
            <span className="text-slate-400">Storage Quota:</span>{' '}
            <span className="text-white">
              {tenantData?.storage?.used_mb ?? 0} MB / 15 MB
            </span>
          </div>
        </div>
      </div>

      <button
        onClick={handleLogout}
        className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-2.5 text-sm font-medium text-red-400 transition hover:bg-red-500/20"
      >
        <LogOut className="h-4 w-4" /> Sign out
      </button>
    </div>
  );
}
