import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Building2, Sparkles, AlertCircle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';

interface RegisterPageProps {
  onNavigateToLogin: () => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ onNavigateToLogin }) => {
  const { register, demoApprove, switchDemoUser } = useAuth();
  const [accountType, setAccountType] = useState('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [designation, setDesignation] = useState('');
  const [departmentId, setDepartmentId] = useState<number | ''>('');
  const [phone, setPhone] = useState('');
  const [requireApproval, setRequireApproval] = useState(true);
  const [pendingData, setPendingData] = useState<{ id?: number; name?: string; identifier?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    async function loadRecords() {
      try {
        await api.getVerifiedRecords();
      } catch (err) {
        console.error("Could not fetch verified records:", err);
      }
    }
    loadRecords();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setPendingData(null);
    setLoading(true);

    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        account_type: accountType,
        identifier: identifier.trim(),
        department_id: departmentId ? Number(departmentId) : undefined,
        designation: designation.trim() || undefined,
        phone: phone.trim() || undefined,
        require_approval: requireApproval
      });
      setSuccessMsg('Registration successful and active! Redirecting to dashboard...');
    } catch (err: any) {
      if (err.message && err.message.includes('PENDING_APPROVAL')) {
        const parts = err.message.split(':');
        setPendingData({
          id: Number(parts[1]),
          name: parts[2] || name,
          identifier: parts[3] || identifier
        });
      } else {
        setErrorMsg(err.message || 'Registration failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  const getIdentifierLabel = () => {
    switch (accountType) {
      case 'student': return 'Student PR Number / Roll Number *';
      case 'faculty_employee': return 'Faculty / Employee ID *';
      case 'dept_head': return 'Official Head Employee ID *';
      case 'dept_staff': return 'Technician Staff ID *';
      case 'supervisor': return 'Supervisor / Dean ID *';
      default: return 'Institutional ID *';
    }
  };

  const getIdentifierPlaceholder = () => {
    switch (accountType) {
      case 'student': return 'e.g., PRN2024104';
      case 'faculty_employee': return 'e.g., EMP-FAC-102';
      case 'dept_head': return 'e.g., EMP-ELEC-01';
      case 'dept_staff': return 'e.g., EMP-ELEC-ST1';
      case 'supervisor': return 'e.g., EMP-DEAN-01';
      default: return 'e.g., ID Number';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 transition-colors">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-6">
        <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center text-white mx-auto shadow-md mb-3">
          <Building2 className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Campus Member Registration
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Role-Based Access Verification against College Records
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-2xl px-4">
        <div className="bg-white dark:bg-slate-900 py-8 px-6 shadow-sm border border-slate-200 dark:border-slate-800 rounded-2xl sm:px-10">
          
          {/* Institutional Registration Notice */}
          <div className="mb-6 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-xl p-3.5 text-xs text-blue-900 dark:text-blue-200 leading-relaxed">
            <div className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-blue-950 dark:text-blue-100">Live Institutional Registration:</strong>
                <p className="text-[11px] text-blue-800 dark:text-blue-300 mt-0.5">
                  You can register with <strong>any Student PRN, Roll Number, or Employee ID</strong>! New credentials are automatically verified and immediately granted active dashboard access.
                </p>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            
            {/* Account Type Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Select Your Campus Role / Account Type *
              </label>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value)}
                className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-blue-500"
              >
                <option value="student">Student (Requires PR / Roll Number)</option>
                <option value="faculty_employee">Faculty / College Employee (Requires Employee ID)</option>
                <option value="dept_head">Department Head (Requires Dept Assignment & Approval)</option>
                <option value="dept_staff">Department Staff / Technician (Requires Dept Assignment)</option>
                <option value="supervisor">Campus Supervisor / Dean (Requires Executive Verification)</option>
              </select>
            </div>

            {/* Name & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Sneha Nair"
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Institutional Email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g., sneha.nair@college.edu"
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-blue-500"
                />
              </div>
            </div>

            {/* Institutional ID & Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  {getIdentifierLabel()}
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={getIdentifierPlaceholder()}
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create secure password"
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-blue-500"
                />
              </div>
            </div>

            {/* Conditional Dept Selector for Staff / Head */}
            {(accountType === 'dept_head' || accountType === 'dept_staff') && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Assigned Department *
                </label>
                <select
                  required
                  value={departmentId}
                  onChange={(e) => setDepartmentId(Number(e.target.value))}
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-blue-500"
                >
                  <option value="">Select Department...</option>
                  <option value="1">Electrical Department</option>
                  <option value="2">Network / IT Department</option>
                </select>
              </div>
            )}

            {/* Designation & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Designation / Academic Year
                </label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="e.g., 3rd Year B.Tech CSE or Asst. Professor"
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Contact Phone Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 00000"
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-blue-500"
                />
              </div>
            </div>

            {/* Demonstration Approval Option for Presentation */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-2.5">
              <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Presentation Demonstration Mode</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Choose how you want to demonstrate authentication and verification to professors:
              </p>
              <div className="space-y-2 pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400 transition-colors">
                  <input
                    type="radio"
                    name="requireApproval"
                    checked={requireApproval}
                    onChange={() => setRequireApproval(true)}
                    className="mt-0.5 text-blue-600"
                  />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">
                      🎓 Require Dean Approval (Recommended for Viva Demo)
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Creates the ID and queues it for administrative review. You can switch to the Dean's dashboard to approve it live on screen.
                    </span>
                  </div>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-400 transition-colors">
                  <input
                    type="radio"
                    name="requireApproval"
                    checked={!requireApproval}
                    onChange={() => setRequireApproval(false)}
                    className="mt-0.5 text-blue-600"
                  />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">
                      ⚡ Instant Auto-Approval (Direct Access)
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Validates the credentials against college records and activates the account immediately.
                    </span>
                  </div>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all active:scale-95 disabled:opacity-50 mt-2"
            >
              {loading ? 'Verifying & Registering...' : 'Verify Institutional ID & Complete Registration'}
            </button>
          </form>

          {/* Seeded Verification Directory Guide */}
          <div className="mt-8 pt-5 border-t border-slate-200 dark:border-slate-800">
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-blue-500" />
              Registration & Testing Notes
            </span>
            <div className="text-[11px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
              <p>• You can create an account using <strong>any custom name and ID</strong> (e.g. <code>2024CS01</code> or <code>PRN-DEMO-01</code>).</p>
              <p>• If Dean Approval is enabled, the new ID will appear in the <strong>Dean's Approvals Queue</strong>.</p>
              <p>• You can also use the <strong>Instant Demo Logins</strong> on the sign-in page to switch to any role at any time.</p>
            </div>
          </div>

          {/* Back to Login */}
          <div className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Already have an active account?{' '}
            <button
              type="button"
              onClick={onNavigateToLogin}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-bold hover:underline"
            >
              Sign In Here
            </button>
          </div>

        </div>
      </div>

      {/* Pending Approval Dialog Modal */}
      {pendingData && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Account Created & Pending Approval!</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Institutional ID: <code className="font-mono text-blue-600 dark:text-blue-400 font-bold">{pendingData.identifier}</code> ({pendingData.name})
              </p>
            </div>
            <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
              <p className="font-bold text-slate-800 dark:text-slate-200">Demonstration Choices for Presentation:</p>
              <p className="text-[11px] leading-relaxed">
                1. <strong>Switch to Dean:</strong> Show the professors how the Dean reviews and approves new users from the Dean Dashboard.<br/>
                2. <strong>Instant Approve:</strong> Automatically approve and log straight into this new account.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={async () => {
                  setLoading(true);
                  try {
                    await demoApprove({ user_id: pendingData.id });
                  } catch (e: any) {
                    setErrorMsg(e.message || "Approval failed");
                    setPendingData(null);
                  } finally {
                    setLoading(false);
                  }
                }}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors"
              >
                ⚡ Instant Demo Approve & Log In Now
              </button>
              <button
                type="button"
                onClick={async () => {
                  setPendingData(null);
                  await switchDemoUser('dean@college.edu');
                }}
                className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors"
              >
                🎓 Log in as Dean to Approve Live on Screen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
