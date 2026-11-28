import React from 'react';
import { UserRole } from '../types';
import { 
  LayoutDashboard, Globe, FileText, Activity, Users, 
  Clock, ShieldAlert, BarChart3, PlusCircle, CheckCircle2 
} from 'lucide-react';

interface SidebarProps {
  role: UserRole;
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenReportModal: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  role, 
  currentTab, 
  onSelectTab, 
  onOpenReportModal 
}) => {
  const getNavItems = () => {
    switch (role) {
      case 'student':
      case 'faculty':
        return [
          { id: 'dashboard', label: 'My Dashboard', icon: LayoutDashboard },
          { id: 'browse', label: 'Browse Campus Issues', icon: Globe },
          { id: 'my_reports', label: 'My Reported Issues', icon: FileText },
          { id: 'workload', label: 'Department Workload', icon: Activity },
        ];
      case 'dept_head':
        return [
          { id: 'dashboard', label: 'Department Overview', icon: LayoutDashboard },
          { id: 'unassigned', label: 'Unassigned Queue', icon: Clock },
          { id: 'staff_workload', label: 'Staff Workload', icon: Users },
          { id: 'browse', label: 'All Issues Directory', icon: Globe },
        ];
      case 'dept_staff':
        return [
          { id: 'dashboard', label: 'My Assigned Issues', icon: LayoutDashboard },
          { id: 'resolved', label: 'Resolved Work Log', icon: CheckCircle2 },
          { id: 'browse', label: 'Department Issues', icon: Globe },
        ];
      case 'supervisor':
        return [
          { id: 'dashboard', label: 'Supervisor Monitor', icon: LayoutDashboard },
          { id: 'delayed', label: 'Delayed & Critical', icon: ShieldAlert },
          { id: 'analytics', label: 'Workload & Analytics', icon: BarChart3 },
          { id: 'browse', label: 'College Directory', icon: Globe },
        ];
      default:
        return [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'browse', label: 'Browse Issues', icon: Globe },
        ];
    }
  };

  const navItems = getNavItems();

  return (
    <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shrink-0 hidden lg:flex flex-col justify-between py-6 px-4 transition-colors duration-200">
      <div className="space-y-6">
        {/* Prominent High-Contrast Report Button */}
        {(role === 'student' || role === 'faculty') && (
          <button
            onClick={onOpenReportModal}
            className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-all flex items-center justify-center gap-2"
          >
            <PlusCircle className="w-4 h-4 text-blue-200" />
            <span>Report New Issue</span>
          </button>
        )}

        {/* Navigation List */}
        <div className="space-y-1.5">
          <span className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-2">
            Navigation
          </span>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all duration-200 active:scale-95 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 ring-2 ring-blue-500/40'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500'}`} />
                  <span>{item.label}</span>
                </div>
                {isActive && (
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* College Info Widget in Sidebar */}
      <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 rounded-xl text-xs text-slate-500 dark:text-slate-400">
        <span className="font-bold text-slate-700 dark:text-slate-200 block mb-0.5">Design Thinking Project</span>
        <p className="text-[11px] leading-relaxed">
          Transparent campus issue tracking with real-time department workload transparency.
        </p>
      </div>
    </aside>
  );
};
