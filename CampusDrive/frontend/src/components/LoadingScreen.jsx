import React from 'react';
import { motion } from 'framer-motion';
import { Cloud } from 'lucide-react';

export default function LoadingScreen({ message = 'Initializing CampusDrive vault...' }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080B12]">
      <div className="relative flex h-28 w-28 items-center justify-center">
        {/* Outer rotating orbital ring */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 rounded-full border-2 border-transparent border-t-emerald-400 border-r-cyan-400/70"
        />
        {/* Inner counter-rotating ring */}
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-3 rounded-full border border-transparent border-b-cyan-400/80 border-l-emerald-500/40"
        />
        {/* Pulsing logo */}
        <motion.div
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 shadow-glow border border-emerald-500/30"
        >
          <Cloud className="h-7 w-7 text-emerald-400" />
        </motion.div>
      </div>

      <motion.h2
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-6 text-xl font-bold tracking-tight text-white"
      >
        Campus<span className="text-emerald-400">Drive</span>
      </motion.h2>
      <p className="mt-2 text-sm text-slate-400">{message}</p>

      <div className="mt-5 h-1 w-48 overflow-hidden rounded-full bg-slate-800">
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          className="h-full w-1/2 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
        />
      </div>
    </div>
  );
}
