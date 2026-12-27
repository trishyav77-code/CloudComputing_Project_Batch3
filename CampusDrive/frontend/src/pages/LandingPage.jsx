import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Cloud,
  Shield,
  Lock,
  Layers,
  Clock,
  HardDrive,
  ArrowRight,
  CheckCircle2,
  Activity,
} from 'lucide-react';
import AnimatedBackground from '../components/AnimatedBackground';

const features = [
  {
    icon: Shield,
    title: 'Strict Tenant Isolation',
    desc: 'Every club and department operates in an isolated vault backed by JWT verification and PostgreSQL RLS.',
  },
  {
    icon: HardDrive,
    title: '15 MB Measured Quota',
    desc: 'Real-time storage accounting across all retained versions with instant HTTP 413 protection.',
  },
  {
    icon: Layers,
    title: '3-Version Retention',
    desc: 'Upload updated files seamlessly. Keep the latest 3 versions and restore any previous version in one click.',
  },
  {
    icon: Clock,
    title: '10-Minute Share Links',
    desc: 'Cryptographically random, hashed share tokens that expire automatically with HTTP 410 enforcement.',
  },
  {
    icon: Lock,
    title: 'Private Cloud Storage',
    desc: 'All objects live inside a private Supabase Storage bucket—never public URLs, never local disk.',
  },
  {
    icon: Activity,
    title: 'Immutable Audit Trail',
    desc: 'Track every upload, download, share, restore, and delete event with user and timestamp details.',
  },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-[#080B12] text-[#F8FAFC]">
      <AnimatedBackground />

      {/* Navbar */}
      <header className="relative z-10 border-b border-white/5 bg-[#080B12]/60 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/25 to-cyan-500/25 border border-emerald-500/30 shadow-glow">
              <Cloud className="h-5 w-5 text-emerald-400" />
            </div>
            <span className="text-lg font-bold tracking-tight">
              Campus<span className="text-emerald-400">Drive</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white"
            >
              Login
            </Link>
            <Link
              to="/signup"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 shadow-glow"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pb-20 pt-20 text-center sm:px-6 sm:pt-28">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-4 py-1.5 text-xs font-medium text-emerald-300"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          ABES Cloud Hackathon 2026 · Problem 3
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mx-auto mt-6 max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl"
        >
          Your Campus.{' '}
          <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            Your Cloud.
          </span>{' '}
          Your Control.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mx-auto mt-6 max-w-2xl text-base text-slate-400 sm:text-lg"
        >
          A multi-tenant cloud file vault built for ABES clubs and departments. Isolated private
          storage, strict 15 MB quotas, 3-version history, and expiring share links—all on a zero-cost
          serverless stack.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <Link
            to="/signup"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-glow transition hover:opacity-95"
          >
            Create Club Vault <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/10"
          >
            Sign in to existing vault
          </Link>
        </motion.div>

        {/* Cloud Stats Strip */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.45 }}
          className="glass-card mx-auto mt-16 grid max-w-4xl grid-cols-2 gap-6 rounded-2xl p-6 sm:grid-cols-4"
        >
          {[
            { label: 'Tenant Quota', value: '15 MB' },
            { label: 'Version History', value: '3 Retained' },
            { label: 'Share Expiry', value: '10 Mins' },
            { label: 'Isolation', value: 'RLS + JWT' },
          ].map((stat) => (
            <div key={stat.label}>
              <div className="text-2xl font-bold text-white">{stat.value}</div>
              <div className="mt-1 text-xs text-slate-400">{stat.label}</div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Feature Grid */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            Enterprise-grade cloud primitives
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Designed around real SaaS multi-tenancy, security, and measured service.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, idx) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.06 }}
                className="glass-card glass-card-hover rounded-2xl p-6"
              >
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-white">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Security Banner */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="glass-card rounded-3xl p-8 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Zero-Trust Architecture
              </span>
              <h3 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                Tenant A can never touch Tenant B&apos;s files.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                Every request verifies the Supabase JWT on the backend, resolves tenant membership
                from PostgreSQL, checks object ownership, and streams files from a private bucket.
              </p>
            </div>
            <ul className="space-y-3 text-sm text-slate-300">
              {[
                'Magic-byte content inspection for PDF, PNG, JPG, and DOCX',
                'Service-role credentials isolated strictly on the Render backend',
                'Hashed cryptographically random tokens for public share links',
                'Automatic oldest-version pruning to prevent quota overflow',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 py-8 text-center text-xs text-slate-500">
        CampusDrive · Built for ABES Cloud Hackathon 2026 (Problem 3) · React · Express · Supabase
      </footer>
    </div>
  );
}
