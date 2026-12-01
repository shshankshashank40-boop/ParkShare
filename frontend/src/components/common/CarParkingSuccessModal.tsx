import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, ArrowRight } from 'lucide-react';

interface CarParkingSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingCode: string;
  facilityName: string;
  vehicleNumber: string;
  amountRupees: number;
  onViewPass: () => void;
}

export const CarParkingSuccessModal: React.FC<CarParkingSuccessModalProps> = ({
  isOpen,
  onClose,
  bookingCode,
  facilityName,
  vehicleNumber,
  amountRupees,
  onViewPass,
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-gray-100 text-center space-y-5 overflow-hidden relative"
        >
          {/* Animated Parking Dock Stage */}
          <div className="relative w-full h-36 bg-[#071D18] rounded-2xl flex items-center justify-center overflow-hidden border border-emerald-900/50">
            {/* Background Grid */}
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#10B981_1px,transparent_1px)] [background-size:16px_16px]" />

            {/* Glowing Parking Slot Boundary */}
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.4 }}
              className="relative w-44 h-20 rounded-xl border-2 border-emerald-400 bg-emerald-950/40 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]"
            >
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-emerald-400/50">
                SLOT RESERVED
              </span>

              {/* Pulsing Ripple */}
              <motion.div
                initial={{ scale: 1, opacity: 0.8 }}
                animate={{ scale: [1, 1.5, 1.9], opacity: [0.6, 0.2, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
                className="absolute inset-0 rounded-xl border border-emerald-400 pointer-events-none"
              />
            </motion.div>

            {/* Animated Car Entering Slot */}
            <motion.div
              initial={{ x: -160, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2, duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
              className="absolute z-10 w-36 h-14 flex items-center justify-center"
            >
              <svg viewBox="0 0 280 110" className="w-full h-full drop-shadow-md">
                <defs>
                  <linearGradient id="modalCarGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="50%" stopColor="#CBD5E1" />
                    <stop offset="100%" stopColor="#64748B" />
                  </linearGradient>
                </defs>
                <path
                  d="M 25 78 C 30 78, 35 62, 55 62 C 75 62, 80 78, 105 78 L 175 78 C 180 78, 185 62, 205 62 C 225 62, 230 78, 255 78 C 268 78, 275 72, 273 62 C 270 52, 250 48, 235 46 C 215 44, 185 30, 160 25 L 95 25 C 70 25, 45 42, 28 48 C 15 52, 10 65, 12 72 C 14 77, 18 78, 25 78 Z"
                  fill="url(#modalCarGrad)"
                  stroke="#94A3B8"
                  strokeWidth="1.5"
                />
                <path d="M 95 27 L 155 27 C 178 32, 205 44, 218 45 L 82 45 C 86 38, 90 31, 95 27 Z" fill="#0F172A" />
                <circle cx="55" cy="78" r="14" fill="#1E293B" stroke="#94A3B8" strokeWidth="2" />
                <circle cx="205" cy="78" r="14" fill="#1E293B" stroke="#94A3B8" strokeWidth="2" />
                <circle cx="55" cy="78" r="4" fill="#10B981" />
                <circle cx="205" cy="78" r="4" fill="#10B981" />
              </svg>
            </motion.div>

            {/* Success Checkmark Drop */}
            <motion.div
              initial={{ scale: 0, opacity: 0, y: -10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ delay: 0.9, type: 'spring', damping: 12 }}
              className="absolute top-2 right-2 z-20 w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg border-2 border-white"
            >
              <CheckCircle2 className="w-5 h-5 text-white" />
            </motion.div>
          </div>

          {/* Heading */}
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              Payment & Reservation Confirmed
            </span>
            <h3 className="text-xl font-extrabold text-charcoal-900 mt-2">
              Parking Space Guaranteed!
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Your digital QR entry pass is ready for vehicle <span className="font-mono font-bold text-charcoal-900">{vehicleNumber}</span>.
            </p>
          </div>

          {/* Booking Summary Box */}
          <div className="p-4 bg-gray-50 rounded-2xl text-xs space-y-1.5 text-left border border-gray-100">
            <div className="flex justify-between">
              <span className="text-gray-400 font-medium">Facility:</span>
              <span className="font-bold text-charcoal-900">{facilityName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400 font-medium">Booking Ref:</span>
              <span className="font-mono font-bold text-charcoal-900">{bookingCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400 font-medium">Total Paid:</span>
              <span className="font-extrabold text-emerald-700">₹{amountRupees}</span>
            </div>
          </div>

          {/* Action CTA */}
          <button
            onClick={onViewPass}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-sm transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center space-x-2"
          >
            <span>View Digital Entry Pass</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
