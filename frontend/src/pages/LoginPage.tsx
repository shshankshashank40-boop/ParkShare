import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Mail, ArrowRight, ChevronDown, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { AuthParkingBackground } from '../components/common/AuthParkingBackground.tsx';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showDevTools, setShowDevTools] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await login(email, password);
      const redirect = searchParams.get('redirect') || res.dashboardRoute;
      navigate(redirect, { replace: true });
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleDevRoleLogin = async (devEmail: string) => {
    setEmail(devEmail);
    setPassword('password123');
    setError('');
    setLoading(true);
    try {
      const res = await login(devEmail, 'password123');
      navigate(res.dashboardRoute, { replace: true });
    } catch (err: any) {
      setError(err.message || 'Development account not seeded yet.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthParkingBackground>
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
        <Link to="/" className="inline-flex items-center space-x-2">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white font-extrabold text-xl shadow-lg shadow-emerald-500/30">
            P
          </div>
          <span className="text-2xl font-extrabold text-white tracking-tight">
            Park<span className="text-emerald-400">Share</span>
          </span>
        </Link>
        <h2 className="text-xl font-extrabold text-white">Sign in to your account</h2>
        <p className="text-xs text-emerald-100/80">
          Or{' '}
          <Link to="/register" className="font-bold text-emerald-400 hover:text-emerald-300">
            create a new account in seconds
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white/95 backdrop-blur-xl py-8 px-6 sm:px-10 shadow-2xl shadow-black/40 rounded-3xl border border-white/20 space-y-6">
          {error && <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs font-semibold">{error}</div>}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs sm:text-sm transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center space-x-2"
            >
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Development-only 5-role testing helper (stripped in production builds) */}
          {import.meta.env.DEV && (
            <div className="pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowDevTools((v) => !v)}
                className="w-full flex items-center justify-between text-[11px] font-bold text-gray-400 hover:text-charcoal-900 py-1"
              >
                <span className="flex items-center space-x-1.5">
                  <Shield className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Dev Mode: Test 5 RBAC Roles</span>
                </span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showDevTools ? 'rotate-180' : ''}`} />
              </button>

              {showDevTools && (
                <div className="grid grid-cols-2 gap-2 pt-3 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => handleDevRoleLogin('driver@parkshare.in')}
                    className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-left"
                  >
                    Driver Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDevRoleLogin('owner.residential@parkshare.in')}
                    className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-left"
                  >
                    Owner Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDevRoleLogin('corporate.manager@parkshare.in')}
                    className="p-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-left"
                  >
                    Corporate Manager
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDevRoleLogin('guard.whitefield@parkshare.in')}
                    className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-left"
                  >
                    Security Guard
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDevRoleLogin('admin@parkshare.in')}
                    className="col-span-2 p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-center"
                  >
                    Administrator Portal
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AuthParkingBackground>
  );
};
