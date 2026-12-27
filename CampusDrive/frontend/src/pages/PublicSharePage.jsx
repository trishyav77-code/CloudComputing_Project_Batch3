import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Cloud, Download, Clock, AlertTriangle, FileText, Loader2 } from 'lucide-react';
import api, { API_URL } from '../services/api';
import { formatBytes, formatDate } from '../utils/format';
import AnimatedBackground from '../components/AnimatedBackground';

export default function PublicSharePage() {
  const { token } = useParams();
  const [info, setInfo] = useState(null);
  const [error, setError] = useState(null);
  const [statusCode, setStatusCode] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get(`/share/${token}`);
        setInfo(data);
      } catch (err) {
        setStatusCode(err.response?.status || 500);
        setError(err.response?.data?.error || 'This share link is unavailable.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#080B12] px-4 py-12">
      <AnimatedBackground />
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card relative z-10 w-full max-w-md rounded-2xl p-8 text-center"
      >
        <Link to="/" className="mb-6 inline-flex items-center gap-2">
          <Cloud className="h-6 w-6 text-emerald-400" />
          <span className="text-lg font-bold text-white">
            Campus<span className="text-emerald-400">Drive</span>
          </span>
        </Link>

        {loading ? (
          <div className="py-10">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-400" />
            <p className="mt-3 text-sm text-slate-400">Verifying share link...</p>
          </div>
        ) : error ? (
          <div className="py-4">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15 border border-red-500/30">
              <AlertTriangle className="h-7 w-7 text-red-400" />
            </div>
            <div className="text-xs font-semibold uppercase tracking-wider text-red-400">
              HTTP {statusCode || 410}
            </div>
            <h1 className="mt-1 text-xl font-bold text-white">
              {statusCode === 410 ? 'Share Link Expired' : 'Link Not Found'}
            </h1>
            <p className="mt-2 text-sm text-slate-400">{error}</p>
            <Link
              to="/"
              className="mt-6 inline-block rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/10"
            >
              Back to CampusDrive
            </Link>
          </div>
        ) : (
          <div className="py-2">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 shadow-glow">
              <FileText className="h-7 w-7 text-emerald-400" />
            </div>
            <h1 className="truncate text-lg font-bold text-white">{info.filename}</h1>
            <p className="mt-1 text-sm text-slate-400">{formatBytes(info.size_bytes)}</p>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs text-amber-300 border border-amber-500/20">
              <Clock className="h-3.5 w-3.5" />
              Expires {formatDate(info.expires_at)}
            </div>

            <a
              href={`${API_URL}/share/${token}?download=1`}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 py-3 text-sm font-semibold text-slate-950 shadow-glow transition hover:opacity-95"
            >
              <Download className="h-4 w-4" /> Download File
            </a>
          </div>
        )}
      </motion.div>
    </div>
  );
}
