import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, TrendingUp, Sparkles, ArrowRight } from 'lucide-react';

export const EarningsCalculator: React.FC = () => {
  const [spacesCount, setSpacesCount] = useState<number>(1);
  const [hoursPerDay, setHoursPerDay] = useState<number>(8);
  const [hourlyRate, setHourlyRate] = useState<number>(50);
  const [daysPerMonth, setDaysPerMonth] = useState<number>(24);

  const monthlyGross = spacesCount * hoursPerDay * hourlyRate * daysPerMonth;
  const platformFee = Math.round(monthlyGross * 0.15);
  const netMonthly = monthlyGross - platformFee;
  const annualIncome = netMonthly * 12;

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 lg:p-10 border border-gray-100 shadow-xl shadow-gray-100/70">
      <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-center">
        {/* Sliders Form */}
        <div className="flex-1 w-full space-y-6">
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Parking Spaces Available
              </label>
              <span className="text-base font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-lg">
                {spacesCount} {spacesCount === 1 ? 'Slot' : 'Slots'}
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="20"
              value={spacesCount}
              onChange={(e) => setSpacesCount(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Idle Hours per Day
              </label>
              <span className="text-base font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-lg">
                {hoursPerDay} Hours / day
              </span>
            </div>
            <input
              type="range"
              min="2"
              max="18"
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
            <p className="text-[11px] text-gray-400 mt-1">E.g., 9:30 AM to 5:30 PM while you are away at work</p>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Hourly Parking Rate
              </label>
              <span className="text-base font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-lg">
                ₹{hourlyRate} / hour
              </span>
            </div>
            <input
              type="range"
              min="20"
              max="150"
              step="5"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Days Listed per Month
              </label>
              <span className="text-base font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-lg">
                {daysPerMonth} Days
              </span>
            </div>
            <input
              type="range"
              min="5"
              max="30"
              value={daysPerMonth}
              onChange={(e) => setDaysPerMonth(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
          </div>
        </div>

        {/* Output Card */}
        <div className="w-full lg:w-96 bg-gradient-to-br from-charcoal-900 via-charcoal-900 to-emerald-950 text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Sparkles className="w-32 h-32" />
          </div>

          <div>
            <div className="flex items-center space-x-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-1">
              <TrendingUp className="w-4 h-4" />
              <span>Projected Passive Earnings</span>
            </div>
            <div className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight mt-3">
              ₹{netMonthly.toLocaleString('en-IN')}
              <span className="text-xs font-normal text-gray-400 ml-1">/ month</span>
            </div>
            <p className="text-xs text-gray-400 mt-2">
              Net earnings after platform service fee (15%). Deposited directly via UPI or IMPS.
            </p>

            <div className="mt-6 pt-6 border-t border-white/10 space-y-2 text-xs">
              <div className="flex justify-between text-gray-400">
                <span>Estimated Annual Earnings:</span>
                <span className="text-white font-bold">₹{annualIncome.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-gray-400">
                <span>Daily Potential:</span>
                <span className="text-white font-medium">₹{(netMonthly / daysPerMonth).toFixed(0)}</span>
              </div>
            </div>
          </div>

          <div className="mt-8">
            <Link
              to="/register"
              className="w-full flex items-center justify-center space-x-2 py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-emerald-600/30"
            >
              <span>List Your Space Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
