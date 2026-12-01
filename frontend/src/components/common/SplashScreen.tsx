import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SplashScreenProps {
  onComplete: () => void;
  forceShow?: boolean;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete, forceShow = false }) => {
  const [stage, setStage] = useState<number>(1);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  useEffect(() => {
    // Check user preference for reduced motion
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);

    if (mediaQuery.matches) {
      // Immediate or ultra-fast exit for accessibility
      const timer = setTimeout(() => {
        onComplete();
      }, 500);
      return () => clearTimeout(timer);
    }

    // Timeline Sequence:
    // 0.0s - 0.4s: Scene 1 (Environment reveal)
    // 0.4s - 2.0s: Scene 2 (Slightly slower, graceful car entrance & deceleration)
    // 2.0s - 2.7s: Scene 3 (Smart parking, glowing boundaries, pin & checkmark)
    // 2.7s - 3.4s: Scene 4 (Branding & Tagline)
    // 3.4s - 3.8s: Scene 5 (Seamless transition out)
    const t1 = setTimeout(() => setStage(2), 350);
    const t2 = setTimeout(() => setStage(3), 1950);
    const t3 = setTimeout(() => setStage(4), 2650);
    const t4 = setTimeout(() => setStage(5), 3350);
    const tEnd = setTimeout(() => onComplete(), 3800);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(tEnd);
    };
  }, [onComplete]);

  const handleSkip = () => {
    onComplete();
  };

  return (
    <AnimatePresence>
      <motion.div
        key="splash-screen"
        initial={{ opacity: 1 }}
        animate={{ opacity: stage === 5 ? 0 : 1, scale: stage === 5 ? 1.05 : 1 }}
        exit={{ opacity: 0, scale: 1.05 }}
        transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#071D18] text-white select-none overflow-hidden"
        style={{ pointerEvents: stage === 5 ? 'none' : 'auto' }}
      >
        {/* Skip Button */}
        <button
          onClick={handleSkip}
          className="absolute top-6 right-6 z-20 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-gray-300 transition-colors border border-white/10 backdrop-blur-md"
        >
          Skip
        </button>

        {/* Ambient Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-1/3 left-1/2 -translate-x-1/2 w-[500px] h-40 bg-emerald-400/5 rounded-full blur-[80px] pointer-events-none" />

        {/* 1. URBAN ENVIRONMENT & PERSPECTIVE ROAD GRID */}
        <div className="relative w-full max-w-4xl h-72 flex flex-col items-center justify-center">
          {/* Subtle Isometric Road Grid */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.35 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0 pointer-events-none flex items-center justify-center"
          >
            <svg width="100%" height="100%" className="opacity-40">
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#10B981" strokeWidth="0.5" strokeOpacity="0.25" />
                </pattern>
                <linearGradient id="roadFade" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#071D18" />
                  <stop offset="20%" stopColor="#0F382E" />
                  <stop offset="80%" stopColor="#0F382E" />
                  <stop offset="100%" stopColor="#071D18" />
                </linearGradient>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>
          </motion.div>

          {/* Road Asphalt Strip & Lane Markings */}
          <div className="absolute bottom-12 w-full h-24 bg-gradient-to-r from-transparent via-[#0A2620] to-transparent flex items-center justify-center border-t border-b border-emerald-950/60">
            {/* Dashed Center Road Lines */}
            <div className="w-full flex justify-around opacity-25">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="w-12 h-1 bg-emerald-400/80 rounded-full" />
              ))}
            </div>
          </div>

          {/* 2. THE RESERVED PARKING SLOT (CENTER) */}
          <div className="absolute bottom-10 z-10 flex flex-col items-center">
            {/* Sensor Pulse Ring (Scene 3) */}
            {stage >= 3 && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0.8 }}
                animate={{ scale: [1, 1.8, 2.3], opacity: [0.7, 0.3, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                className="absolute -top-4 w-64 h-28 rounded-2xl border border-emerald-400 pointer-events-none"
              />
            )}

            {/* Glowing Parking Slot Boundaries */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{
                opacity: 1,
                scale: 1,
                boxShadow: stage >= 3
                  ? '0 0 35px rgba(16, 185, 129, 0.45), inset 0 0 20px rgba(16, 185, 129, 0.2)'
                  : '0 0 15px rgba(16, 185, 129, 0.15)',
              }}
              transition={{ duration: 0.6 }}
              className={`relative w-64 sm:w-72 h-20 sm:h-24 rounded-2xl border-2 transition-colors duration-500 flex items-center justify-between px-3 ${
                stage >= 3
                  ? 'border-emerald-400 bg-emerald-950/30'
                  : 'border-emerald-600/50 bg-emerald-950/10'
              }`}
            >
              {/* Corner Parking Line Markers */}
              <div className="absolute top-1 left-1 w-3 h-3 border-t-2 border-l-2 border-emerald-400" />
              <div className="absolute top-1 right-1 w-3 h-3 border-t-2 border-r-2 border-emerald-400" />
              <div className="absolute bottom-1 left-1 w-3 h-3 border-b-2 border-l-2 border-emerald-400" />
              <div className="absolute bottom-1 right-1 w-3 h-3 border-b-2 border-r-2 border-emerald-400" />

              {/* Center "RESERVED" or "PARKSHARE" Floor Marking */}
              <span className="w-full text-center text-[10px] tracking-[0.25em] font-extrabold uppercase text-emerald-400/40 select-none">
                {stage >= 3 ? 'SLOT CONFIRMED' : 'RESERVED BAY'}
              </span>
            </motion.div>
          </div>

          {/* 3. THE VECTOR CAR (DRIVING & PARKING) */}
          <motion.div
            initial={{ x: -450, opacity: 0 }}
            animate={{
              x: stage >= 2 ? 0 : -450,
              opacity: stage >= 2 ? 1 : 0,
            }}
            transition={{
              duration: 1.55,
              delay: 0.05,
              ease: [0.22, 1, 0.36, 1], // Natural automotive deceleration into parking bay
            }}
            className="absolute bottom-14 z-20 flex items-center justify-center pointer-events-none"
          >
            {/* The Car SVG Illustration */}
            <div className="relative w-56 sm:w-64 h-24">
              {/* Ground Shadow Under Car */}
              <div className="absolute bottom-1 left-3 right-3 h-3.5 bg-black/60 rounded-full blur-xs" />

              {/* Headlights Light Cone (Active when driving) */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: stage === 2 ? 0.7 : stage >= 3 ? 0.9 : 0 }}
                transition={{ duration: 0.3 }}
                className="absolute top-8 -right-28 w-32 h-14 bg-gradient-to-r from-emerald-200/40 via-emerald-300/15 to-transparent clip-light-cone pointer-events-none"
                style={{
                  clipPath: 'polygon(0 40%, 100% 0, 100% 100%, 0 60%)',
                }}
              />

              {/* Tail Light Ambient Glow */}
              <div className="absolute top-8 -left-3 w-4 h-4 bg-red-500/40 rounded-full blur-xs" />

              {/* Vector Car Body */}
              <svg viewBox="0 0 280 110" className="w-full h-full drop-shadow-lg">
                <defs>
                  {/* Metallic Silver Body Gradient */}
                  <linearGradient id="carBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="30%" stopColor="#E2E8F0" />
                    <stop offset="70%" stopColor="#94A3B8" />
                    <stop offset="100%" stopColor="#475569" />
                  </linearGradient>

                  {/* Glass Windshield Gradient */}
                  <linearGradient id="glassGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0F172A" />
                    <stop offset="50%" stopColor="#1E293B" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.3" />
                  </linearGradient>

                  {/* Wheel Alloy Gradient */}
                  <linearGradient id="wheelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#64748B" />
                    <stop offset="50%" stopColor="#1E293B" />
                    <stop offset="100%" stopColor="#0F172A" />
                  </linearGradient>
                </defs>

                {/* Car Main Silhouette Body */}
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
                  fill="url(#carBodyGrad)"
                  stroke="#CBD5E1"
                  strokeWidth="1.2"
                />

                {/* Aerodynamic Glass Cabin (Windshield + Side Windows) */}
                <path
                  d="M 95 27 
                     L 155 27 
                     C 178 32, 205 44, 218 45 
                     L 82 45 
                     C 86 38, 90 31, 95 27 Z"
                  fill="url(#glassGrad)"
                  stroke="#334155"
                  strokeWidth="1"
                />

                {/* Window Pillar (B-Pillar Divider) */}
                <line x1="145" y1="27" x2="148" y2="45" stroke="#0F172A" strokeWidth="2.5" />

                {/* Sleek Side Body Crease Line */}
                <path d="M 35 54 Q 130 50 255 52" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.6" />

                {/* Headlight Strip (Crisp Emerald/Cyan LED) */}
                <path d="M 265 52 L 274 58 L 260 59 Z" fill="#34D399" />
                <circle cx="270" cy="56" r="2" fill="#FFFFFF" />

                {/* Tail Light Strip (Ruby Red LED) */}
                <path d="M 14 58 L 22 57 L 20 62 Z" fill="#EF4444" />

                {/* Wheel Arches Shadows */}
                <path d="M 36 78 C 36 65, 74 65, 74 78 Z" fill="#0A0F1D" />
                <path d="M 186 78 C 186 65, 224 65, 224 78 Z" fill="#0A0F1D" />

                {/* FRONT WHEEL (Rotates with driving) */}
                <g transform="translate(205, 78)">
                  <motion.g
                    initial={{ rotate: 0 }}
                    animate={{ rotate: stage >= 2 ? 720 : 0 }}
                    transition={{ duration: 1.55, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {/* Tire */}
                    <circle cx="0" cy="0" r="16" fill="#0F172A" stroke="#334155" strokeWidth="2" />
                    {/* Outer Rim */}
                    <circle cx="0" cy="0" r="12" fill="url(#wheelGrad)" stroke="#94A3B8" strokeWidth="1" />
                    {/* 5-Spoke Pattern */}
                    <line x1="0" y1="-11" x2="0" y2="11" stroke="#E2E8F0" strokeWidth="2" />
                    <line x1="-10" y1="-4" x2="10" y2="4" stroke="#E2E8F0" strokeWidth="2" />
                    <line x1="-7" y1="9" x2="7" y2="-9" stroke="#E2E8F0" strokeWidth="2" />
                    {/* Center Hub */}
                    <circle cx="0" cy="0" r="4.5" fill="#10B981" />
                  </motion.g>
                </g>

                {/* REAR WHEEL (Rotates with driving) */}
                <g transform="translate(55, 78)">
                  <motion.g
                    initial={{ rotate: 0 }}
                    animate={{ rotate: stage >= 2 ? 720 : 0 }}
                    transition={{ duration: 1.55, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {/* Tire */}
                    <circle cx="0" cy="0" r="16" fill="#0F172A" stroke="#334155" strokeWidth="2" />
                    {/* Outer Rim */}
                    <circle cx="0" cy="0" r="12" fill="url(#wheelGrad)" stroke="#94A3B8" strokeWidth="1" />
                    {/* 5-Spoke Pattern */}
                    <line x1="0" y1="-11" x2="0" y2="11" stroke="#E2E8F0" strokeWidth="2" />
                    <line x1="-10" y1="-4" x2="10" y2="4" stroke="#E2E8F0" strokeWidth="2" />
                    <line x1="-7" y1="9" x2="7" y2="-9" stroke="#E2E8F0" strokeWidth="2" />
                    {/* Center Hub */}
                    <circle cx="0" cy="0" r="4.5" fill="#10B981" />
                  </motion.g>
                </g>
              </svg>
            </div>
          </motion.div>

          {/* 4. PIN "P" & ANIMATED CHECKMARK (SCENE 3) */}
          {stage >= 3 && (
            <motion.div
              initial={{ y: -30, opacity: 0, scale: 0.5 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ type: 'spring', damping: 14, stiffness: 200 }}
              className="absolute top-2 z-30 flex flex-col items-center"
            >
              {/* Location Pin with 'P' */}
              <div className="relative w-12 h-14 flex items-center justify-center">
                <svg viewBox="0 0 40 48" className="w-full h-full drop-shadow-md">
                  <path
                    d="M 20 0 
                       C 9 0, 0 9, 0 20 
                       C 0 32, 18 47, 20 48 
                       C 22 47, 40 32, 40 20 
                       C 40 9, 31 0, 20 0 Z"
                    fill="#10B981"
                  />
                  <circle cx="20" cy="18" r="12" fill="#071D18" />
                  <text
                    x="20"
                    y="23"
                    textAnchor="middle"
                    fill="#34D399"
                    fontWeight="800"
                    fontSize="14"
                    fontFamily="sans-serif"
                  >
                    P
                  </text>
                </svg>

                {/* Animated Small Green Checkmark Badge */}
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.25, type: 'spring', damping: 12 }}
                  className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white flex items-center justify-center shadow-md border-2 border-emerald-600"
                >
                  <svg viewBox="0 0 24 24" className="w-3 h-3 text-emerald-600 stroke-current" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </motion.div>
              </div>
            </motion.div>
          )}
        </div>

        {/* 5. BRAND REVEAL & TAGLINE (SCENE 4) */}
        <div className="mt-8 flex flex-col items-center text-center px-4 z-20">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: stage >= 4 ? 1 : 0, y: stage >= 4 ? 0 : 18 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="flex items-center space-x-3"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center text-white font-black text-xl shadow-lg shadow-emerald-500/25">
              P
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              <span className="text-white">Park</span>
              <span className="text-[#10B981]">Share</span>
            </h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: stage >= 4 ? 1 : 0, y: stage >= 4 ? 0 : 12 }}
            transition={{ duration: 0.55, delay: 0.15, ease: 'easeOut' }}
            className="text-xs sm:text-sm text-gray-400 mt-2 font-medium tracking-wide"
          >
            Your space. Their parking. Everyone wins.
          </motion.p>

          {/* Minimal charging progress line */}
          <div className="w-36 h-1 bg-emerald-950 rounded-full mt-6 overflow-hidden">
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: stage >= 4 ? '100%' : '35%' }}
              transition={{ duration: 0.8, ease: 'easeInOut' }}
              className="h-full bg-gradient-to-r from-emerald-500 to-emerald-300"
            />
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
