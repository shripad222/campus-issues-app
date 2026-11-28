import React, { useEffect, useState } from 'react';
import { DepartmentWorkloadStats } from '../types';
import { api } from '../services/api';
import { Zap, Wifi, Activity, Clock, Users, CalendarCheck2, Info } from 'lucide-react';

interface WorkloadWidgetProps {
  selectedCategory?: 'Electrical' | 'Network / IT' | 'All';
  compact?: boolean;
}

export const WorkloadWidget: React.FC<WorkloadWidgetProps> = ({ selectedCategory = 'All', compact = false }) => {
  const [workloads, setWorkloads] = useState<DepartmentWorkloadStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await api.getDepartmentWorkloads();
        setWorkloads(data);
      } catch (err) {
        console.error("Failed to load department workload:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = workloads.filter(w => {
    if (selectedCategory === 'All') return true;
    return w.department_name === selectedCategory;
  });

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs animate-pulse">
        <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-1/3 mb-4"></div>
        <div className="h-20 bg-slate-100 dark:bg-slate-800/60 rounded"></div>
      </div>
    );
  }

  const getLoadBadgeColor = (level: string) => {
    switch (level) {
      case 'Low': return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700';
      case 'Moderate': return 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700';
      case 'High': return 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700';
      case 'Severe': return 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700';
      default: return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700';
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/40">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="font-bold text-slate-900 dark:text-white text-sm">Department Workload Transparency</h3>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium">
          <Info className="w-3.5 h-3.5 text-blue-500" /> Real-time operational load
        </span>
      </div>

      <div className={`p-5 grid gap-4 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
        {filtered.map((dept) => {
          const isElec = dept.department_code === 'ELEC';
          const Icon = isElec ? Zap : Wifi;
          const iconColor = isElec 
            ? 'text-amber-600 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800' 
            : 'text-blue-600 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800';

          return (
            <div key={dept.department_id} className="rounded-xl border border-slate-200 dark:border-slate-700/80 p-4 hover:border-slate-300 dark:hover:border-slate-600 transition-colors bg-white dark:bg-slate-800/70 shadow-2xs">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2.5 rounded-xl ${iconColor}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">{dept.department_name} Department</h4>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{dept.active_staff_count} Technicians on active roster</span>
                  </div>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getLoadBadgeColor(dept.workload_level)}`}>
                  {dept.workload_level} Load
                </span>
              </div>

              {/* Dynamic explanatory transparency sentence */}
              <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 rounded-xl p-3 mb-3 leading-relaxed border border-slate-100 dark:border-slate-700/60">
                {dept.in_progress_count > 0 && dept.queue_count > 0 ? (
                  <>
                    The <strong className="text-slate-900 dark:text-white">{dept.department_name} Department</strong> is actively working on{' '}
                    <span className="font-bold text-blue-600 dark:text-blue-400">{dept.in_progress_count} allocated repair{dept.in_progress_count === 1 ? '' : 's'}</span>, with{' '}
                    <span className="font-bold text-amber-600 dark:text-amber-400">{dept.queue_count} ticket{dept.queue_count === 1 ? '' : 's'}</span> queued for dispatch.
                  </>
                ) : dept.in_progress_count > 0 ? (
                  <>
                    The <strong className="text-slate-900 dark:text-white">{dept.department_name} Department</strong> is actively servicing{' '}
                    <span className="font-bold text-blue-600 dark:text-blue-400">{dept.in_progress_count} allocated repair{dept.in_progress_count === 1 ? '' : 's'}</span>, and all triage queues are currently clear.
                  </>
                ) : dept.queue_count > 0 ? (
                  <>
                    The <strong className="text-slate-900 dark:text-white">{dept.department_name} Department</strong> is triaging{' '}
                    <span className="font-bold text-amber-600 dark:text-amber-400">{dept.queue_count} incoming ticket{dept.queue_count === 1 ? '' : 's'}</span> in queue and preparing technician allocation.
                  </>
                ) : (
                  <>
                    All maintenance tickets for the <strong className="text-slate-900 dark:text-white">{dept.department_name} Department</strong> are currently resolved. Technicians are on active standby.
                  </>
                )}
              </p>

              {/* Live Metric Badges */}
              <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-slate-100 dark:border-slate-700/60">
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-700/60">
                  <span className="block text-base font-bold text-slate-900 dark:text-white">{dept.in_progress_count}</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase">In Progress</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-700/60">
                  <span className="block text-base font-bold text-slate-900 dark:text-white">{dept.queue_count}</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase">In Queue</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-700/60">
                  <span className="block text-base font-bold text-slate-900 dark:text-white">{dept.resolved_recently_count}</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase">Resolved (7d)</span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                <span className="flex items-center gap-1.5 font-medium">
                  <Clock className="w-3.5 h-3.5 text-blue-500" />
                  Est. Response: <strong className="text-slate-900 dark:text-white ml-0.5">{dept.estimated_wait_time}</strong>
                </span>
              </div>

              {dept.event_notice && (
                <div className="mt-2.5 text-[11px] text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5 font-medium">
                  <span className="font-bold uppercase text-[9px] px-1.5 py-0.5 bg-amber-200 dark:bg-amber-900 text-amber-950 dark:text-amber-100 rounded mt-0.5 shrink-0">Event Standby</span>
                  <span>{dept.event_notice}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
