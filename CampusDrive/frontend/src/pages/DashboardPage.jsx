import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HardDrive,
  Files,
  Users,
  Upload,
  ArrowUpRight,
  Clock,
  Activity as ActivityIcon,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import StorageRing from '../components/StorageRing';
import { formatBytes, formatRelativeTime } from '../utils/format';

const CHART_COLORS = ['#10B981', '#22D3EE', '#6366F1'];

export default function DashboardPage() {
  const { user, tenantData, refreshTenant } = useAuth();
  const [usage, setUsage] = useState(null);
  const [recentFiles, setRecentFiles] = useState([]);
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    refreshTenant();
    Promise.all([
      api.get('/storage/usage'),
      api.get('/files?sort=date&order=desc'),
      api.get('/activities?limit=6'),
    ])
      .then(([uRes, fRes, aRes]) => {
        setUsage(uRes.data);
        setRecentFiles((fRes.data.files || []).slice(0, 5));
        setActivities(aRes.data.activities || []);
      })
      .catch(() => {});
  }, [refreshTenant]);

  const storage = usage || tenantData?.storage || { used_mb: 0, remaining_mb: 15, quota_mb: 15, percent_used: 0 };

  const cards = [
    {
      label: 'Storage Used',
      value: `${storage.used_mb} MB`,
      sub: `of ${storage.quota_mb} MB quota`,
      icon: HardDrive,
      color: 'text-emerald-400',
    },
    {
      label: 'Storage Remaining',
      value: `${storage.remaining_mb} MB`,
      sub: 'Available immediately',
      icon: Clock,
      color: 'text-cyan-400',
    },
    {
      label: 'Total Files',
      value: tenantData?.total_files ?? recentFiles.length,
      sub: 'Max 3 versions each',
      icon: Files,
      color: 'text-indigo-400',
    },
    {
      label: 'Club Members',
      value: tenantData?.total_members ?? 1,
      sub: `Role: ${tenantData?.role || 'member'}`,
      icon: Users,
      color: 'text-amber-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Welcome back, <span className="text-emerald-400">{user?.full_name || 'Member'}</span>
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Active vault: <span className="font-medium text-white">{tenantData?.tenant?.name}</span>
          </p>
        </div>
        <Link
          to="/files"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-glow transition hover:bg-emerald-400"
        >
          <Upload className="h-4 w-4" /> Quick Upload
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <motion.div
              key={c.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              className="glass-card glass-card-hover rounded-2xl p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{c.label}</span>
                <Icon className={`h-4 w-4 ${c.color}`} />
              </div>
              <div className="mt-3 text-2xl font-bold text-white">{c.value}</div>
              <div className="mt-1 text-xs text-slate-500">{c.sub}</div>
            </motion.div>
          );
        })}
      </div>

      {/* Storage Ring + Breakdown Chart */}
      <div className="grid gap-5 lg:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card flex flex-col items-center justify-center rounded-2xl p-6 text-center"
        >
          <h3 className="mb-4 text-sm font-semibold text-white">Quota Utilization</h3>
          <StorageRing
            percent={storage.percent_used}
            usedMb={storage.used_mb}
            quotaMb={storage.quota_mb}
          />
          <p className="mt-4 text-xs text-slate-400">
            All retained versions (up to 3) count toward the 15 MB tenant quota.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card rounded-2xl p-6 lg:col-span-2"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Storage Breakdown by File Type (MB)</h3>
            <span className="text-xs text-slate-400">Live from PostgreSQL</span>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={usage?.breakdown || [{ name: 'PDF', mb: 0 }, { name: 'Images', mb: 0 }, { name: 'DOCX', mb: 0 }]}>
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '10px',
                    color: '#F8FAFC',
                  }}
                />
                <Bar dataKey="mb" radius={[8, 8, 0, 0]}>
                  {(usage?.breakdown || []).map((_, index) => (
                    <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Recent Uploads + Activity */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="glass-card rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Recent Uploads</h3>
            <Link to="/files" className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline">
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentFiles.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No files uploaded yet.</p>
          ) : (
            <div className="divide-y divide-white/5">
              {recentFiles.map((f) => (
                <div key={f.id} className="flex items-center justify-between py-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-white">{f.filename}</div>
                    <div className="text-xs text-slate-400">
                      v{f.version_number} · {formatBytes(f.size_bytes)} · {f.uploaded_by_name}
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">{formatRelativeTime(f.updated_at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Recent Activity</h3>
            <Link to="/activity" className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:underline">
              Audit log <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {activities.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No activity recorded yet.</p>
          ) : (
            <div className="divide-y divide-white/5">
              {activities.map((a) => (
                <div key={a.id} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ActivityIcon className="h-4 w-4 shrink-0 text-cyan-400" />
                    <div className="min-w-0 text-sm text-slate-300">
                      <span className="font-semibold text-white">{a.action}</span>{' '}
                      <span className="truncate text-slate-400">{a.filename}</span>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">{formatRelativeTime(a.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
