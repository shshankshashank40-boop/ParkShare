import React from 'react';
import { motion } from 'framer-motion';

interface EmptySlotIllustrationProps {
  title?: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
}

export const EmptySlotIllustration: React.FC<EmptySlotIllustrationProps> = ({
  title = 'No parking reservations found',
  description = 'Your active and past parking passes will appear here once reserved.',
  actionText,
  onAction,
}) => {
  return (
    <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-gray-100 flex flex-col items-center justify-center space-y-4">
      {/* SVG Illustration of an Empty Parking Bay */}
      <div className="relative w-48 h-32 flex items-center justify-center">
        {/* Soft Ambient Shadow */}
        <div className="absolute inset-x-4 bottom-2 h-4 bg-gray-200/50 rounded-full blur-xs" />

        <svg viewBox="0 0 200 130" className="w-full h-full">
          <defs>
            <linearGradient id="emptyFloorGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#F1F5F9" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
            <linearGradient id="emptyLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>
          </defs>

          {/* Perspective Asphalt Parking Bay */}
          <polygon points="40,110 160,110 145,45 55,45" fill="url(#emptyFloorGrad)" stroke="#CBD5E1" strokeWidth="1" />

          {/* Left Parking Line (White/Yellow) */}
          <line x1="40" y1="110" x2="55" y2="45" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />

          {/* Right Parking Line (White/Yellow) */}
          <line x1="160" y1="110" x2="145" y2="45" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />

          {/* Wheel Stopper Curb at rear */}
          <rect x="70" y="47" width="60" height="4" rx="2" fill="#64748B" />

          {/* Center Pulsing Empty Target Indicator */}
          <motion.circle
            cx="100"
            cy="78"
            r="16"
            fill="none"
            stroke="url(#emptyLineGrad)"
            strokeWidth="2"
            strokeDasharray="4 3"
            initial={{ rotate: 0 }}
            animate={{ rotate: 360 }}
            transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
          />

          {/* Gentle Pulse Ring */}
          <motion.circle
            cx="100"
            cy="78"
            r="12"
            fill="rgba(16, 185, 129, 0.15)"
            initial={{ scale: 0.9, opacity: 0.8 }}
            animate={{ scale: [0.9, 1.4, 0.9], opacity: [0.7, 0.2, 0.7] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Center 'P' Icon */}
          <text x="100" y="83" textAnchor="middle" fill="#059669" fontWeight="800" fontSize="13" fontFamily="sans-serif">
            P
          </text>
        </svg>
      </div>

      <div className="space-y-1 max-w-sm">
        <h3 className="text-base font-extrabold text-charcoal-900">{title}</h3>
        <p className="text-xs text-gray-500 leading-relaxed">{description}</p>
      </div>

      {actionText && onAction && (
        <button
          onClick={onAction}
          className="mt-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors shadow-sm"
        >
          {actionText}
        </button>
      )}
    </div>
  );
};
