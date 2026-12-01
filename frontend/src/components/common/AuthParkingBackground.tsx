import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface AuthParkingBackgroundProps {
  children: React.ReactNode;
}

const ParkedSlots = [
  { id: 'A-01', status: 'AVAILABLE', left: '8%', occupied: false },
  { id: 'A-02', status: 'RESERVED', left: '34%', occupied: true },
  { id: 'A-03', status: 'EV READY', left: '62%', occupied: false },
  { id: 'A-04', status: 'ACTIVE', left: '84%', occupied: false },
];

const CityNodes = [
  { top: '16%', left: '12%', delay: 0 },
  { top: '24%', left: '84%', delay: 0.8 },
  { top: '42%', left: '8%', delay: 1.5 },
  { top: '38%', left: '90%', delay: 0.4 },
  { top: '62%', left: '16%', delay: 1.2 },
  { top: '58%', left: '82%', delay: 2.0 },
];

export const AuthParkingBackground: React.FC<AuthParkingBackgroundProps> = ({ children }) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#071D18] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Background Layer (Non-interactive) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none" aria-hidden="true">
        {/* Ambient Emerald Glows */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[36rem] h-[22rem] bg-emerald-500/15 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-1/4 w-96 h-64 bg-emerald-400/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-8 right-1/4 w-80 h-56 bg-teal-400/10 rounded-full blur-[100px]" />

        {/* Urban Blueprint Grid */}
        <svg className="absolute inset-0 w-full h-full opacity-35">
          <defs>
            <pattern id="authUrbanGrid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#10B981" strokeWidth="0.6" strokeOpacity="0.28" />
            </pattern>
            <radialGradient id="authCenterVignette" cx="50%" cy="46%" r="55%">
              <stop offset="0%" stopColor="#071D18" stopOpacity="0.25" />
              <stop offset="70%" stopColor="#071D18" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#04120F" stopOpacity="0.92" />
            </radialGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#authUrbanGrid)" />
          <rect width="100%" height="100%" fill="url(#authCenterVignette)" />
        </svg>

        {/* Subtle Scanning City Radar Lines */}
        {!prefersReducedMotion && (
          <motion.div
            initial={{ y: '-20%', opacity: 0 }}
            animate={{ y: ['-20%', '120%'], opacity: [0, 0.35, 0] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-emerald-400/10 to-transparent"
          />
        )}

        {/* Smart Parking Map Nodes */}
        {CityNodes.map((node, index) => (
          <div
            key={index}
            className="hidden sm:flex items-center justify-center absolute"
            style={{ top: node.top, left: node.left }}
          >
            {!prefersReducedMotion && (
              <motion.span
                initial={{ scale: 0.9, opacity: 0.45 }}
                animate={{ scale: [1, 2.2, 1], opacity: [0.55, 0, 0.55] }}
                transition={{ duration: 3.4, delay: node.delay, repeat: Infinity, ease: 'easeOut' }}
                className="absolute w-7 h-7 rounded-full border border-emerald-400/50"
              />
            )}
            <div className="w-6 h-6 rounded-lg bg-emerald-950/90 border border-emerald-500/40 flex items-center justify-center text-[10px] font-extrabold text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.25)]">
              P
            </div>
          </div>
        ))}

        {/* Bottom Smart Parking Driveway & Parking Bays */}
        <div className="absolute inset-x-0 bottom-0 h-44 sm:h-48 bg-gradient-to-t from-[#04110E] via-[#08221C]/90 to-transparent border-t border-emerald-500/15">
          {/* Top Road Curb */}
          <div className="w-full h-16 sm:h-20 border-b border-emerald-500/20 bg-[#0A2720]/40 relative flex items-center overflow-hidden">
            {/* Animated Road Lane Dashes */}
            <motion.div
              animate={prefersReducedMotion ? undefined : { x: [0, -96] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'linear' }}
              className="flex items-center space-x-12 w-[200%] px-6 opacity-35"
            >
              {[...Array(24)].map((_, i) => (
                <div key={i} className="w-12 h-1 rounded-full bg-emerald-400 shrink-0" />
              ))}
            </motion.div>

            {/* Cruising ParkShare Vector Vehicle */}
            <motion.div
              initial={{ x: '-22vw' }}
              animate={
                prefersReducedMotion
                  ? { x: '18vw' }
                  : { x: ['-22vw', '35vw', '35vw', '115vw'] }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : {
                      duration: 11,
                      times: [0, 0.42, 0.58, 1],
                      repeat: Infinity,
                      ease: ['easeOut', 'linear', 'easeIn'],
                    }
              }
              className="absolute bottom-1 sm:bottom-2 z-10 w-44 sm:w-52 h-20"
            >
              {/* Ground shadow */}
              <div className="absolute bottom-1 left-4 right-4 h-3 bg-black/60 rounded-full blur-xs" />

              {/* Headlight beam */}
              <div
                className="absolute top-6 -right-24 w-28 h-12 bg-gradient-to-r from-emerald-200/35 via-emerald-300/10 to-transparent"
                style={{ clipPath: 'polygon(0 40%, 100% 0, 100% 100%, 0 60%)' }}
              />

              {/* Taillight glow */}
              <div className="absolute top-7 -left-2 w-3 h-3 rounded-full bg-red-500/45 blur-xs" />

              <svg viewBox="0 0 280 110" className="w-full h-full drop-shadow-lg">
                <defs>
                  <linearGradient id="authCarBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="30%" stopColor="#E2E8F0" />
                    <stop offset="70%" stopColor="#94A3B8" />
                    <stop offset="100%" stopColor="#475569" />
                  </linearGradient>
                  <linearGradient id="authGlassGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0F172A" />
                    <stop offset="50%" stopColor="#1E293B" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.35" />
                  </linearGradient>
                  <linearGradient id="authWheelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#64748B" />
                    <stop offset="50%" stopColor="#1E293B" />
                    <stop offset="100%" stopColor="#0F172A" />
                  </linearGradient>
                </defs>

                <path
                  d="M 25 78
                     C 30 78, 35 62, 55 62
                     C 75 62, 80 78, 105 78
                     L 175 78
                     C 180 78, 185 62, 205 62
                     C 225 62, 230 78, 255 78
                     C 268 78, 275 72, 273 62
                     C 270 52, 250 48, 235 46
                     C 215 44, 185 30, 160 25
                     L 95 25
                     C 70 25, 45 42, 28 48
                     C 15 52, 10 65, 12 72
                     C 14 77, 18 78, 25 78 Z"
                  fill="url(#authCarBodyGrad)"
                  stroke="#CBD5E1"
                  strokeWidth="1.2"
                />

                <path
                  d="M 95 27
                     L 155 27
                     C 178 32, 205 44, 218 45
                     L 82 45
                     C 86 38, 90 31, 95 27 Z"
                  fill="url(#authGlassGrad)"
                  stroke="#334155"
                  strokeWidth="1"
                />
                <line x1="145" y1="27" x2="148" y2="45" stroke="#0F172A" strokeWidth="2.5" />
                <path d="M 35 54 Q 130 50 255 52" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.55" />
                <path d="M 265 52 L 274 58 L 260 59 Z" fill="#34D399" />
                <circle cx="270" cy="56" r="2" fill="#FFFFFF" />
                <path d="M 14 58 L 22 57 L 20 62 Z" fill="#EF4444" />

                <path d="M 36 78 C 36 65, 74 65, 74 78 Z" fill="#0A0F1D" />
                <path d="M 186 78 C 186 65, 224 65, 224 78 Z" fill="#0A0F1D" />

                {/* Front & Rear Wheels */}
                {[205, 55].map((cx) => (
                  <g key={cx} transform={`translate(${cx}, 78)`}>
                    <motion.g
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : { rotate: [0, 720, 720, 1800] }
                      }
                      transition={
                        prefersReducedMotion
                          ? undefined
                          : {
                              duration: 11,
                              times: [0, 0.42, 0.58, 1],
                              repeat: Infinity,
                              ease: ['easeOut', 'linear', 'easeIn'],
                            }
                      }
                    >
                      <circle cx="0" cy="0" r="16" fill="#0F172A" stroke="#334155" strokeWidth="2" />
                      <circle cx="0" cy="0" r="12" fill="url(#authWheelGrad)" stroke="#94A3B8" strokeWidth="1" />
                      <line x1="0" y1="-11" x2="0" y2="11" stroke="#E2E8F0" strokeWidth="2" />
                      <line x1="-10" y1="-4" x2="10" y2="4" stroke="#E2E8F0" strokeWidth="2" />
                      <line x1="-7" y1="9" x2="7" y2="-9" stroke="#E2E8F0" strokeWidth="2" />
                      <circle cx="0" cy="0" r="4.5" fill="#10B981" />
                    </motion.g>
                  </g>
                ))}
              </svg>
            </motion.div>
          </div>

          {/* Lower Parking Bays Strip */}
          <div className="relative w-full h-28 px-4 sm:px-12 flex items-center justify-around gap-3">
            {ParkedSlots.map((slot, i) => (
              <div
                key={slot.id}
                className={`relative h-16 sm:h-20 flex-1 max-w-[175px] rounded-xl border ${
                  slot.occupied
                    ? 'border-emerald-400/60 bg-emerald-950/50 shadow-[0_0_24px_rgba(16,185,129,0.2)]'
                    : 'border-emerald-500/25 bg-emerald-950/20'
                } flex flex-col items-center justify-center ${i >= 2 ? 'hidden sm:flex' : 'flex'}`}
              >
                {/* Bay corner brackets */}
                <span className="absolute top-1 left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-emerald-400/70" />
                <span className="absolute top-1 right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-emerald-400/70" />
                <span className="absolute bottom-1 left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-emerald-400/70" />
                <span className="absolute bottom-1 right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-emerald-400/70" />

                {slot.occupied ? (
                  <div className="flex flex-col items-center space-y-1">
                    {!prefersReducedMotion && (
                      <motion.span
                        animate={{ scale: [1, 1.35, 1], opacity: [0.65, 0.15, 0.65] }}
                        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute inset-1 rounded-lg border border-emerald-400/40"
                      />
                    )}
                    <span className="text-[10px] font-extrabold tracking-[0.2em] text-emerald-300">
                      {slot.id}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[9px] font-bold text-emerald-200 tracking-wider">
                      SMART BAY
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center space-y-0.5 opacity-60">
                    <span className="text-[10px] font-extrabold tracking-[0.22em] text-emerald-400">
                      {slot.id}
                    </span>
                    <span className="text-[9px] font-semibold tracking-widest text-emerald-200/70">
                      {slot.status}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Foreground Form / Page Content */}
      <div className="relative z-10 w-full">{children}</div>
    </div>
  );
};
