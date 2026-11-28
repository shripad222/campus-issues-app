import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { AppNotification } from '../types';
import { 
  Building2, Bell, LogOut, ChevronDown, UserCircle2, 
  ShieldCheck, RefreshCw, Sparkles, Moon, Sun, PlusCircle
} from 'lucide-react';

interface NavbarProps {
  notifications: AppNotification[];
  onOpenNotifications: () => void;
  onOpenReportModal?: () => void;
}

const DEMO_USERS = [
  { label: 'Student (Rahul)', email: 'rahul.sharma@college.edu', role: 'student' },
  { label: 'Student 2 (Priya)', email: 'priya.patel@college.edu', role: 'student' },
  { label: 'Faculty (Dr. Sen)', email: 'ananya.sen@college.edu', role: 'faculty' },
  { label: 'Electrical Head (Rajesh)', email: 'elec.head@college.edu', role: 'dept_head' },
  { label: 'IT Head (Amitabh)', email: 'it.head@college.edu', role: 'dept_head' },
  { label: 'Electrical Staff (Sunil)', email: 'sunil.elec@college.edu', role: 'dept_staff' },
  { label: 'IT Staff (Neha)', email: 'neha.it@college.edu', role: 'dept_staff' },
  { label: 'Dean (Supervisor)', email: 'dean@college.edu', role: 'supervisor' },
  { label: 'Vice Dean (Supervisor)', email: 'vicedean@college.edu', role: 'supervisor' },
];

export const Navbar: React.FC<NavbarProps> = ({ 
  notifications, 
  onOpenNotifications, 
  onOpenReportModal 
}) => {
  const { user, logout, switchDemoUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);

  // Retrieve saved custom account (e.g. Shripad Chodankar) if logged in previously
  let customAccount: { name: string; email: string; role: string } | null = null;
  try {
    const raw = localStorage.getItem('customUserAccount');
    if (raw) customAccount = JSON.parse(raw);
  } catch {}

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'student': return { label: 'Student', bg: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-700' };
      case 'faculty': return { label: 'Faculty', bg: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-700' };
      case 'dept_head': return { label: 'Dept Head', bg: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/80 dark:text-purple-300 dark:border-purple-700' };
      case 'dept_staff': return { label: 'Staff', bg: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700' };
      case 'supervisor': return { label: 'Dean / Supervisor', bg: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-700' };
      default: return { label: 'Member', bg: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700' };
    }
  };

  const badge = getRoleBadge(user?.role);

  return (
    <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-xs transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Brand */}
        <div className="flex items-center gap-2 sm:gap-3 shrink min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md ring-2 ring-blue-500/30 shrink-0">
            <Building2 className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="truncate">
            <h1 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base tracking-tight leading-tight truncate">
              Campus Issue Reporting
            </h1>
            <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">Design Thinking Portal</p>
          </div>
        </div>

        {/* Right tools: Demo switcher, Dark mode toggle, Notifications, User profile */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          
          {/* Demo User Switcher Dropdown with mobile support */}
          <div className="relative">
            <button
              onClick={() => setDemoMenuOpen(!demoMenuOpen)}
              className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-lg border-2 border-amber-400/80 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-xs font-bold text-amber-900 dark:text-amber-200 transition-colors shadow-xs"
              title="Switch demo account to test different roles"
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0" />
              <span className="hidden sm:inline">Role Switcher</span>
              <span className="sm:hidden text-[11px]">Roles</span>
              <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-700 dark:text-amber-300" />
            </button>

            {demoMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 py-1.5 z-50 divide-y divide-slate-100 dark:divide-slate-800">
                {customAccount && (
                  <div className="py-1.5 bg-blue-50/60 dark:bg-blue-950/40">
                    <div className="px-3 py-1 text-[10px] font-bold text-blue-700 dark:text-blue-300 uppercase tracking-wider flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-blue-500" /> My Custom Account
                    </div>
                    <button
                      onClick={async () => {
                        setDemoMenuOpen(false);
                        await switchDemoUser(customAccount!.email);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-blue-100/60 dark:hover:bg-blue-900/40 transition-colors ${
                        user?.email === customAccount.email ? 'font-bold text-blue-600 dark:text-blue-400' : 'text-slate-800 dark:text-slate-100 font-semibold'
                      }`}
                    >
                      <span className="truncate">⭐ {customAccount.name}</span>
                      <span className="text-[10px] text-blue-600 dark:text-blue-300 font-bold uppercase shrink-0">{customAccount.role}</span>
                    </button>
                  </div>
                )}

                <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Switch Active Role (Demo)
                </div>
                <div className="py-1">
                  {DEMO_USERS.map((du) => (
                    <button
                      key={du.email}
                      onClick={async () => {
                        setDemoMenuOpen(false);
                        await switchDemoUser(du.email);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors ${
                        user?.email === du.email ? 'font-bold text-blue-600 dark:text-blue-400 bg-blue-50/70 dark:bg-slate-800' : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span>{du.label}</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-semibold">{du.role}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick Action "+ Report Issue" Button */}
          {onOpenReportModal && (user?.role === 'student' || user?.role === 'faculty') && (
            <button
              onClick={onOpenReportModal}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all hover:shadow-blue-500/20"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>+ Report Issue</span>
            </button>
          )}

          {/* Dark Mode Toggle Button */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors"
            title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>

          {/* Notifications bell */}
          <button
            onClick={onOpenNotifications}
            className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* User profile capsule */}
          <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200 dark:border-slate-800">
            <div className="text-right hidden sm:block">
              <span className="block text-xs font-bold text-slate-900 dark:text-white leading-tight">
                {user?.name || 'User'}
              </span>
              <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-0.5 border ${badge.bg}`}>
                {badge.label}
              </span>
            </div>

            <button
              onClick={logout}
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-800 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

        </div>

      </div>
    </header>
  );
};
