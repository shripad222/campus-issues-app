import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Building2, Sparkles, AlertCircle, ArrowRight, ShieldCheck, ShieldAlert } from 'lucide-react';

interface LoginPageProps {
  onNavigateToRegister: () => void;
}

const DEMO_PRESETS = [
  { role: '⭐ My Custom Account', name: 'Shripad Chodankar', email: 'shripad@unigoa', id: '202300098', badge: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300' },
  { role: 'Student', name: 'Rahul Sharma', email: 'rahul.sharma@college.edu', id: 'PRN2024101', badge: 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300' },
  { role: 'Faculty', name: 'Dr. Ananya Sen', email: 'ananya.sen@college.edu', id: 'EMP-FAC-101', badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300' },
  { role: 'Electrical Head', name: 'Rajesh Kumar', email: 'elec.head@college.edu', id: 'EMP-ELEC-01', badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300' },
  { role: 'IT Head', name: 'Amitabh Varma', email: 'it.head@college.edu', id: 'EMP-IT-01', badge: 'bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-300' },
  { role: 'Electrical Staff', name: 'Sunil Verma', email: 'sunil.elec@college.edu', id: 'EMP-ELEC-ST1', badge: 'bg-orange-100 text-orange-800 dark:bg-orange-900/60 dark:text-orange-300' },
  { role: 'IT Staff', name: 'Neha Gupta', email: 'neha.it@college.edu', id: 'EMP-IT-ST1', badge: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300' },
  { role: 'Dean (Supervisor)', name: 'Dr. Suresh Iyer', email: 'dean@college.edu', id: 'EMP-DEAN-01', badge: 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300' },
];

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigateToRegister }) => {
  const { login, demoApprove, switchDemoUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [pendingUser, setPendingUser] = useState<{ id?: number; name?: string; identifier?: string } | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setPendingUser(null);
    setLoading(true);

    try {
      await login(email, password);
    } catch (err: any) {
      if (err.message && err.message.includes('PENDING_APPROVAL')) {
        const parts = err.message.split(':');
        setPendingUser({
          id: Number(parts[1]),
          name: parts[2] || email,
          identifier: parts[3] || email
        });
      } else {
        setErrorMsg(err.message || 'Invalid credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string) => {
    setErrorMsg('');
    setLoading(true);
    try {
      await login(demoEmail, 'password123');
    } catch (err: any) {
      setErrorMsg(err.message || 'Quick login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 transition-colors">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-6">
        <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center text-white mx-auto shadow-md mb-3">
          <Building2 className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Campus Issue Reporting System
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          A College Project Built on Design Thinking Principles
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-xl px-4">
        <div className="bg-white dark:bg-slate-900 py-8 px-6 shadow-sm border border-slate-200 dark:border-slate-800 rounded-2xl sm:px-10">
          
          {/* Simulated Verification Notice */}
          <div className="mb-6 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-xl p-3.5 text-xs text-blue-900 dark:text-blue-200 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="text-blue-950 dark:text-blue-100">Simulated Institutional Verification Environment:</strong>
              <p className="text-[11px] text-blue-800 dark:text-blue-300 mt-0.5">
                Role accounts and student PR numbers are verified against configured demonstration records. You can use any quick demo account below or register a new one.
              </p>
            </div>
          </div>

          {pendingUser && (
            <div className="mb-5 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/60 border-2 border-amber-400 dark:border-amber-700 text-xs space-y-2.5 shadow-xs">
              <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200">
                <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Account Pending Dean / Administrator Approval</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 text-xs">
                Registration for <strong>{pendingUser.name}</strong> (ID: <code className="font-mono text-blue-600 dark:text-blue-300 font-bold">{pendingUser.identifier}</code>) was submitted and is in the Dean's Verification Queue.
              </p>
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await demoApprove({ user_id: pendingUser.id });
                    } catch (e: any) {
                      setErrorMsg(e.message || 'Approval failed');
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>⚡ Instant Demo Approve & Log In</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await switchDemoUser('dean@college.edu');
                  }}
                  className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>🎓 Log in as Dean to Approve Live</span>
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Institutional Email or Roll / PR Number
              </label>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g., shripad@unigoa, 202300098, or rahul.sharma@college.edu"
                className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-blue-500 font-medium"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Password
                </label>
                <span className="text-[10px] text-slate-400 font-mono">Master default: password123</span>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="•••••••• (or password123)"
                className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-blue-500 font-medium"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 disabled:opacity-50 mt-2 flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              {loading ? 'Authenticating...' : 'Sign In with Institutional ID'}
            </button>
          </form>

          {/* Quick Demo Accounts Selection */}
          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Instant One-Click Demo Logins
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">pwd: password123</span>
            </div>

            <div className="space-y-2">
              {DEMO_PRESETS.map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  onClick={() => handleQuickDemoLogin(demo.email)}
                  disabled={loading}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-slate-800/80 transition-all flex items-center justify-between text-left group"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${demo.badge}`}>
                      {demo.role}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        {demo.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {demo.id} • {demo.email}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-transform group-hover:translate-x-1" />
                </button>
              ))}
            </div>
          </div>

          {/* Registration Link */}
          <div className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Don't have an institutional account yet?{' '}
            <button
              type="button"
              onClick={onNavigateToRegister}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-bold hover:underline"
            >
              Register Here
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
