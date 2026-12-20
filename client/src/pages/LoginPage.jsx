import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Shield, Truck, Eye, EyeOff, ArrowLeft, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'driver' ? 'driver' : 'admin';

  const [role, setRole] = useState(initialRole);
  const [driverMode, setDriverMode] = useState('login'); // login | signup
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Forgot password modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotId, setForgotId] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');

  const { login, applySession, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.role === 'admin') navigate('/admin', { replace: true });
    if (user?.role === 'driver') navigate('/driver', { replace: true });
  }, [user, navigate]);

  const switchRole = (nextRole) => {
    setRole(nextRole);
    setDriverMode('login');
    setError('');
    setInfoMsg('');
    setIdentifier('');
    setPassword('');
    setFullName('');
    setMobile('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');

    if (role === 'driver' && driverMode === 'signup') {
      if (!fullName.trim() || !identifier.trim() || password.length < 6) {
        setError('Please enter your full name, valid email, and a password (min 6 characters).');
        return;
      }
      setLoading(true);
      try {
        const res = await apiRequest('/auth/register-driver', {
          method: 'POST',
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: identifier.trim(),
            mobile: mobile.trim(),
            password,
          }),
        });
        if (res.needsEmailConfirmation) {
          setInfoMsg(res.message);
          setDriverMode('login');
          return;
        }
        applySession(res, rememberMe);
        navigate('/driver', { replace: true });
      } catch (err) {
        setError(err.message || 'Could not create driver account.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!identifier.trim() || !password) {
      setError('Please enter both your registered email address and password.');
      return;
    }

    setLoading(true);
    try {
      const data = await login({
        role,
        identifier: identifier.trim(),
        password,
        remember: rememberMe,
      });
      if (data.user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/driver', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check your email and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotMsg('');
    try {
      const res = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ identifier: forgotId }),
      });
      setForgotMsg(res.message);
    } catch (err) {
      setForgotMsg(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8 pb-20">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Left Panel — Light Mint/Sky Theme */}
          <div className="lg:col-span-5 bg-gradient-to-br from-blue-50/90 via-white to-sky-50/90 border-b lg:border-b-0 lg:border-r border-slate-200 text-navy-900 p-8 sm:p-10 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-electric-600">
                Role-Based Access
              </p>
              <h1 className="mt-3 text-2xl sm:text-3xl font-display font-semibold leading-tight text-navy-900">
                Sign in to SankalpEV
              </h1>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Separate workspaces tailored for fleet administrators and on-road delivery partners.
              </p>

              <div className="mt-8 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-xl bg-blue-100 text-electric-600 flex items-center justify-center shrink-0">
                    <Shield className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-navy-900">Logistics Admin</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Fleet allocation, tracking map, battery diagnostics, charging hubs, and reports.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-xl bg-sky-100 text-skyaccent-700 flex items-center justify-center shrink-0">
                    <Truck className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-navy-900">Delivery Partner</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Mobile-first deliveries, navigation, charging finder, battery view, and alerts.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-slate-200 text-xs text-slate-600">
              New logistics operator?{' '}
              <Link to="/register" className="text-electric-600 font-semibold hover:underline">
                Register your company
              </Link>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-8 sm:p-10">
            {/* Two Login Options */}
            <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100">
              <button
                type="button"
                onClick={() => switchRole('admin')}
                className={`py-2.5 px-3 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                  role === 'admin'
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <Shield className="h-4 w-4" />
                Logistics Admin
              </button>
              <button
                type="button"
                onClick={() => switchRole('driver')}
                className={`py-2.5 px-3 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                  role === 'driver'
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <Truck className="h-4 w-4" />
                Delivery Partner
              </button>
            </div>

            <h2 className="mt-6 text-xl font-display font-semibold text-navy-900">
              {role === 'admin'
                ? 'Logistics Admin Login'
                : driverMode === 'signup'
                  ? 'Create Delivery Partner Account'
                  : 'Delivery Partner Login'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {role === 'admin'
                ? 'Sign in securely with your registered company email and password.'
                : driverMode === 'signup'
                  ? 'Register with your email to link with your assigned EV and receive live dispatch updates.'
                  : 'Sign in with your registered email address and password.'}
            </p>

            {infoMsg && (
              <div className="mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{infoMsg}</span>
              </div>
            )}

            {error && (
              <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {role === 'driver' && driverMode === 'signup' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Rohan Deshmukh"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500 transition-all"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Mobile Number</label>
                    <input
                      type="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="9876543210"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500 transition-all"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Registered Email Address
                </label>
                <input
                  type="email"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={role === 'admin' ? 'admin@company.com' : 'driver@company.com'}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500 transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={driverMode === 'signup' ? 'Minimum 6 characters' : 'Enter your password'}
                    className="w-full px-4 py-2.5 pr-11 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500 transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-electric-500 focus:ring-electric-500"
                  />
                  Remember Me
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotOpen(true);
                    setForgotMsg('');
                    setForgotId(identifier);
                  }}
                  className="text-skyaccent-600 hover:text-skyaccent-700 font-medium"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-electric-500 hover:bg-electric-600 disabled:opacity-60 text-white font-semibold text-sm transition-colors shadow-sm"
              >
                {loading
                  ? 'Please wait...'
                  : role === 'admin'
                    ? 'Login as Logistics Admin'
                    : driverMode === 'signup'
                      ? 'Create Delivery Partner Account'
                      : 'Login as Delivery Partner'}
              </button>

              {role === 'driver' && (
                <p className="text-center text-xs text-slate-600 pt-1">
                  {driverMode === 'login' ? (
                    <>
                      New delivery partner?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setDriverMode('signup');
                          setError('');
                          setInfoMsg('');
                        }}
                        className="font-semibold text-electric-600 hover:underline"
                      >
                        Create Account
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setDriverMode('login');
                          setError('');
                        }}
                        className="font-semibold text-electric-600 hover:underline"
                      >
                        Sign In
                      </button>
                    </>
                  )}
                </p>
              )}
            </form>
          </div>
        </div>
      </main>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setForgotOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-navy-900">Reset Password</h3>
              <button
                onClick={() => setForgotOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Enter your registered email address or mobile number to request a reset link.
            </p>
            <form onSubmit={handleForgotSubmit} className="mt-4 space-y-3">
              <input
                type="text"
                value={forgotId}
                onChange={(e) => setForgotId(e.target.value)}
                placeholder="admin@evfleet.com"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500"
                required
              />
              {forgotMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>{forgotMsg}</span>
                </div>
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-electric-500 text-white text-sm font-semibold hover:bg-electric-600"
              >
                Send Reset Instructions
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
