import React from 'react';
import { motion } from 'framer-motion';

export default function AnimatedBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#080B12]">
      {/* Slowly drifting grid */}
      <div className="grid-bg animated-grid absolute inset-0 opacity-60" />

      {/* Emerald ambient orb */}
      <motion.div
        animate={{
          x: [0, 45, -20, 0],
          y: [0, -30, 25, 0],
          scale: [1, 1.08, 0.96, 1],
        }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full bg-emerald-500/15 blur-[110px]"
      />

      {/* Cyan ambient orb */}
      <motion.div
        animate={{
          x: [0, -50, 30, 0],
          y: [0, 40, -25, 0],
          scale: [1, 0.94, 1.06, 1],
        }}
        transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-40 -right-32 h-[480px] w-[480px] rounded-full bg-cyan-500/12 blur-[120px]"
      />

      {/* Subtle center vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#080B12_85%)]" />
    </div>
  );
}
