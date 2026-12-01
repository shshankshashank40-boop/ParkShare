import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, MapPin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { usePermissions } from '../../hooks/usePermissions.ts';
import { ROLE_NAVIGATION } from '../../config/navigation.ts';

interface FooterProps {
  onReplaySplash?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onReplaySplash }) => {
  const { user } = useAuth();
  const { activeRole, hasPermission } = usePermissions();

  const authorizedLinks =
    user && activeRole
      ? (ROLE_NAVIGATION[activeRole] || []).filter((item) => hasPermission(item.permission))
      : [];

  return (
    <footer className="bg-charcoal-900 text-gray-300 border-t border-charcoal-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-lg shadow">
                P
              </div>
              <span className="text-xl font-extrabold text-white tracking-tight">
                Park<span className="text-emerald-400">Share</span>
              </span>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">
              Your space. Their parking. Everyone wins. Empowering Indian homeowners, residential societies and corporate offices to solve urban parking friction.
            </p>
          </div>

          {/* Role-Scoped Navigation */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              {user ? 'Your Workspace' : 'Marketplace'}
            </h4>
            <ul className="space-y-2.5 text-xs">
              {user ? (
                authorizedLinks.map((item) => (
                  <li key={item.route}>
                    <Link to={item.route} className="hover:text-emerald-400 transition-colors">
                      {item.label}
                    </Link>
                  </li>
                ))
              ) : (
                <>
                  <li>
                    <Link to="/search" className="hover:text-emerald-400 transition-colors">
                      Find Parking in Bengaluru
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className="hover:text-emerald-400 transition-colors">
                      List Your Parking Space
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" className="hover:text-emerald-400 transition-colors">
                      Sign In
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Bengaluru Corridors */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Supported Corridors</h4>
            <ul className="space-y-2 text-xs text-gray-400">
              <li className="flex items-center space-x-1.5 text-gray-300">
                <MapPin className="w-3 h-3 text-emerald-500" />
                <span>Koramangala &amp; HSR Layout</span>
              </li>
              <li className="flex items-center space-x-1.5 text-gray-300">
                <MapPin className="w-3 h-3 text-emerald-500" />
                <span>Whitefield &amp; ITPL</span>
              </li>
              <li className="flex items-center space-x-1.5 text-gray-300">
                <MapPin className="w-3 h-3 text-emerald-500" />
                <span>Indiranagar 100ft Road</span>
              </li>
              <li className="flex items-center space-x-1.5 text-gray-300">
                <MapPin className="w-3 h-3 text-emerald-500" />
                <span>Manyata Tech Park Nagavara</span>
              </li>
            </ul>
          </div>

          {/* Trust & Legal */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Trust &amp; Verification</h4>
            <p className="text-xs text-gray-400 leading-relaxed mb-3">
              All parking listings require property ownership or residential society NOC approval before appearing in driver search results.
            </p>
            <div className="flex items-center space-x-2 text-xs text-emerald-400 font-semibold bg-emerald-950/60 p-2.5 rounded-lg border border-emerald-800/40">
              <Shield className="w-4 h-4 shrink-0" />
              <span>RBAC Protected &amp; QR Access Verified</span>
            </div>
          </div>
        </div>

        <div className="border-t border-charcoal-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-500">
          <p>© 2026 ParkShare Technologies Pvt Ltd. All rights reserved.</p>
          <div className="flex items-center space-x-4 mt-4 sm:mt-0">
            {onReplaySplash && (
              <button
                onClick={onReplaySplash}
                className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold transition-colors underline decoration-emerald-500/50"
              >
                Replay Intro Animation
              </button>
            )}
            <span className="text-gray-400">Made for Urban Indian Mobility</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
