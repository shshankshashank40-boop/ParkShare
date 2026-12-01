import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, Car, CreditCard, MapPin, X, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

interface OnboardingChecklistProps {
  roleContext: 'driver' | 'owner';
  hasListings?: boolean;
}

export const OnboardingChecklist: React.FC<OnboardingChecklistProps> = ({
  roleContext,
  hasListings = false,
}) => {
  const { user, vehicles } = useAuth();
  const storageKey = `parkshare_onboarding_dismissed_${user?._id || 'anon'}_${roleContext}`;
  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(storageKey) === 'true';
    }
    return false;
  });

  if (!user || dismissed) return null;

  const hasVehicle = vehicles.length > 0;
  const hasPayoutMethod = Boolean(user.bankDetails?.upiId || user.bankDetails?.accountNumber);
  const hasProfilePhone = Boolean(user.phone && user.phone.length >= 10);

  const steps =
    roleContext === 'driver'
      ? [
        {
          label: 'Verify contact details',
          done: hasProfilePhone,
          to: '/profile',
          cta: 'Update Profile',
        },
        {
          label: 'Register your vehicle plate for QR gate passes',
          done: hasVehicle,
          to: '/vehicles',
          cta: 'Add Vehicle',
        },
      ]
      : [
        {
          label: 'Configure UPI or Bank details for payouts',
          done: hasPayoutMethod,
          to: '/profile',
          cta: 'Add UPI / Bank',
        },
        {
          label: 'List your first residential or driveway slot',
          done: hasListings,
          to: '/owner/dashboard',
          cta: 'List Space',
        },
      ];

  const allDone = steps.every((s) => s.done);
  if (allDone) return null;

  const completedCount = steps.filter((s) => s.done).length;

  return (
    <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative">
      <button
        onClick={() => {
          localStorage.setItem(storageKey, 'true');
          setDismissed(true);
        }}
        aria-label="Dismiss onboarding checklist"
        className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 p-1"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="space-y-2 pr-6">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-emerald-600" />
          <span className="text-xs font-extrabold text-charcoal-900 uppercase tracking-wider">
            {roleContext === 'driver' ? 'Driver Onboarding' : 'Owner Onboarding'} ({completedCount}/{steps.length})
          </span>
        </div>

        <div className="flex flex-wrap gap-3">
          {steps.map((step, idx) => (
            <div key={idx} className="flex items-center space-x-2 text-xs">
              {step.done ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-amber-500 shrink-0" />
              )}
              <span className={step.done ? 'line-through text-gray-400' : 'font-semibold text-charcoal-900'}>
                {step.label}
              </span>
              {!step.done && (
                <Link
                  to={step.to}
                  className="px-2.5 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold transition-colors inline-flex items-center space-x-1"
                >
                  {roleContext === 'driver' ? <Car className="w-3 h-3" /> : step.cta.includes('UPI') ? <CreditCard className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                  <span>{step.cta}</span>
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
