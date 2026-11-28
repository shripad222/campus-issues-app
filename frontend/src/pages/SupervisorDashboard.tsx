import React, { useState, useEffect } from 'react';
import { User, SupervisorOverview, IssueSummary } from '../types';
import { api } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { PriorityBadge } from '../components/PriorityBadge';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from 'recharts';
import { 
  ShieldCheck, AlertTriangle, Clock, CheckCircle2, 
  Activity, Users, MessageSquare, ShieldAlert, ArrowRight, 
  RefreshCw, Zap, Wifi 
} from 'lucide-react';

interface SupervisorDashboardProps {
  currentUser: User;
  currentTab?: string;
  onSelectIssue: (issueId: number) => void;
  onOpenEscalate: (issueId: number) => void;
}

const PRIORITY_COLORS: Record<string, string> = {
  critical: '#ef4444',
  high: '#f59e0b',
  medium: '#3b82f6',
  low: '#94a3b8'
};

export const SupervisorDashboard: React.FC<SupervisorDashboardProps> = ({
  currentUser,
  currentTab,
  onSelectIssue,
  onOpenEscalate
}) => {
  const [overview, setOverview] = useState<SupervisorOverview | null>(null);
  const [allIssues, setAllIssues] = useState<IssueSummary[]>([]);
  const [pendingUsers, setPendingUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState('All');
  const [highlightedSection, setHighlightedSection] = useState<string | null>(null);

  useEffect(() => {
    if (!currentTab) return;
    if (currentTab === 'delayed') {
      const el = document.getElementById('section-delayed-issues');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedSection('delayed');
        setTimeout(() => setHighlightedSection(null), 3000);
      }
    } else if (currentTab === 'analytics') {
      const el = document.getElementById('section-analytics');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedSection('analytics');
        setTimeout(() => setHighlightedSection(null), 3000);
      }
    } else if (currentTab === 'dashboard') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ov, issues, pending] = await Promise.all([
        api.getSupervisorOverview(),
        api.getIssues(),
        api.getPendingUsers()
      ]);
      setOverview(ov);
      setAllIssues(issues);
      setPendingUsers(pending || []);
    } catch (err) {
      console.error("Failed to load supervisor overview:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApproveUser = async (userId: number, userName: string) => {
    try {
      await api.approveUser(userId);
      alert(`Account for '${userName}' has been approved and activated!`);
      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to approve user");
    }
  };

  const handleRejectUser = async (userId: number, userName: string) => {
    if (!confirm(`Are you sure you want to reject registration for '${userName}'?`)) return;
    try {
      await api.rejectUser(userId);
      alert(`Registration for '${userName}' has been rejected.`);
      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to reject user");
    }
  };

  const handleRequestUpdate = async (issueId: number) => {
    try {
      await api.requestProgressUpdate(issueId);
      alert("Official status update inquiry dispatched to responsible Department Head.");
      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to dispatch status request");
    }
  };

  if (loading || !overview) {
    return (
      <div className="py-20 text-center text-slate-400 text-xs">
        <div className="w-8 h-8 border-3 border-rose-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="font-bold text-slate-600 dark:text-slate-300">Loading campus supervisor monitoring telemetry...</p>
      </div>
    );
  }

  // Workload Chart Data
  const workloadChartData = overview.department_workloads.map(w => ({
    name: w.department_name,
    in_progress: w.in_progress_count,
    queue: w.queue_count,
    resolved: w.resolved_recently_count
  }));

  // Priority Chart Data
  const priorityChartData = [
    { name: 'Critical', value: overview.priority_distribution?.critical || 0, color: PRIORITY_COLORS.critical },
    { name: 'High', value: overview.priority_distribution?.high || 0, color: PRIORITY_COLORS.high },
    { name: 'Medium', value: overview.priority_distribution?.medium || 0, color: PRIORITY_COLORS.medium },
    { name: 'Low', value: overview.priority_distribution?.low || 0, color: PRIORITY_COLORS.low },
  ];

  const filteredIssues = allIssues.filter(iss => {
    if (filterCategory !== 'All' && iss.category !== filterCategory) return false;
    return true;
  });

  return (
    <div className="space-y-8">
      
      {/* Top Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 uppercase tracking-wider">
              Executive Telemetry
            </span>
            <span className="text-xs text-slate-400">• Dean / Vice-Dean Audit View</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight">Supervisor Monitoring Dashboard</h2>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Monitor college-wide issue resolution velocity, track department capacity, and enforce service-level accountability without compromising student privacy.
          </p>
        </div>

        <button
          onClick={loadData}
          className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-2 text-xs font-bold shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Sync Data</span>
        </button>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Reported</span>
          <span className="block text-3xl font-bold text-slate-900 dark:text-white mt-2">{overview.total_issues}</span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">Campus lifetime total</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Pending Triage</span>
          <span className="block text-3xl font-bold text-amber-600 dark:text-amber-400 mt-2">{overview.pending_issues}</span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">Awaiting repair / assign</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">In Progress</span>
          <span className="block text-3xl font-bold text-blue-600 dark:text-blue-400 mt-2">{overview.in_progress_issues}</span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">Active on-site work</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Resolved</span>
          <span className="block text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">{overview.resolved_issues}</span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">Successfully closed</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs col-span-2 md:col-span-1">
          <span className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Pending Approvals</span>
          <span className="block text-3xl font-bold text-rose-600 dark:text-rose-400 mt-2">{pendingUsers.length}</span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">New IDs awaiting Dean</span>
        </div>
      </div>

      {/* Institutional Member Registrations & Approval Queue */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-amber-300 dark:border-amber-700/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Institutional Credential Verification & Approvals Queue ({pendingUsers.length})
              </h3>
              <p className="text-xs text-amber-800 dark:text-amber-300 font-medium">
                Demonstration Access Gate: Review student PR numbers and employee IDs before granting portal access.
              </p>
            </div>
          </div>
          <span className="self-start sm:self-center text-xs font-bold px-2.5 py-1 rounded-md bg-amber-200 dark:bg-amber-900/80 text-amber-900 dark:text-amber-200">
            {pendingUsers.length} Pending Approval
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {pendingUsers.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="font-bold text-slate-700 dark:text-slate-300">All registered institutional accounts are currently approved & verified.</p>
              <p className="text-[11px] text-slate-400 mt-1">To demonstrate live verification, register a new ID with "Require Dean Approval" selected.</p>
            </div>
          ) : (
            pendingUsers.map((u) => (
              <div key={u.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">{u.name}</span>
                    <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded">
                      ID: {u.identifier}
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {u.account_type || u.role}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <span>Email: <strong className="text-slate-700 dark:text-slate-300">{u.email}</strong></span>
                    <span>•</span>
                    <span>Status: <strong className="text-amber-600 dark:text-amber-400">Awaiting Dean Verification</strong></span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleApproveUser(u.id, u.name)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve & Activate</span>
                  </button>
                  <button
                    onClick={() => handleRejectUser(u.id, u.name)}
                    className="px-3 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-xl text-xs font-bold transition-colors"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div 
        id="section-analytics"
        className={`grid grid-cols-1 lg:grid-cols-3 gap-6 rounded-2xl transition-all duration-500 ${
          highlightedSection === 'analytics'
            ? 'ring-4 ring-blue-500 shadow-2xl scale-[1.01]'
            : ''
        }`}
      >
        
        {/* Department Workloads Bar Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              Department Workload & Velocity Comparison
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Comparison between ongoing repairs, triage queues, and recent resolution throughput.
            </p>
          </div>

          <div className="h-64 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadChartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', borderRadius: '10px', fontSize: '11px', fontWeight: 'bold' }}
                />
                <Bar dataKey="in_progress" name="In Progress" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="queue" name="Triage Queue" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved (7 Days)" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-center gap-6 text-xs pt-3 border-t border-slate-100 dark:border-slate-800">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-blue-500"></span> In Progress</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-500"></span> Triage Queue</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-500"></span> Resolved (7D)</span>
          </div>
        </div>

        {/* Priority Breakdown Pie Chart */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              Priority-Wise Distribution
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Live breakdown across severity categories.
            </p>
          </div>

          <div className="h-52 w-full my-auto">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={priorityChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {priorityChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', borderRadius: '10px', fontSize: '11px', fontWeight: 'bold' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-3 border-t border-slate-100 dark:border-slate-800">
            {priorityChartData.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
                <span className="text-slate-600 dark:text-slate-400 font-medium">{item.name}:</span>
                <span className="font-bold text-slate-900 dark:text-white ml-auto">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Delayed Issues Oversight Section (> 48 Hours) */}
      <div 
        id="section-delayed-issues"
        className={`bg-white dark:bg-slate-900 rounded-2xl border-2 border-rose-300 dark:border-rose-800 shadow-xs overflow-hidden transition-all duration-500 ${
          highlightedSection === 'delayed'
            ? 'ring-4 ring-rose-500 shadow-2xl scale-[1.01]'
            : ''
        }`}
      >
        <div className="px-6 py-4 border-b border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/40 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Delayed & Service-Level Breach Candidates ({overview.delayed_issues.length})
              </h3>
              <p className="text-xs text-rose-800 dark:text-rose-300 font-medium">
                Active issues open for over 48 hours requiring supervisory intervention.
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-rose-200 dark:bg-rose-900 text-rose-900 dark:text-rose-100">
            SLA Warning
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {overview.delayed_issues.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="font-bold text-slate-700 dark:text-slate-300">No overdue delayed issues currently detected!</p>
              <p className="text-[11px] text-slate-400 mt-1">Departments are currently operating within target resolution timeframes.</p>
            </div>
          ) : (
            overview.delayed_issues.map((issue) => (
              <div 
                key={issue.id}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/80 border border-rose-200 dark:border-rose-900 px-2 py-0.5 rounded">
                      {issue.issue_code}
                    </span>
                    <PriorityBadge priority={issue.priority} size="sm" />
                    <StatusBadge status={issue.status} size="sm" />
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      {issue.category}
                    </span>
                  </div>

                  <h4 
                    onClick={() => onSelectIssue(issue.id)}
                    className="font-bold text-sm text-slate-900 dark:text-white hover:text-blue-600 cursor-pointer"
                  >
                    {issue.title}
                  </h4>

                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{issue.building} • Floor {issue.floor} • Room {issue.room_number}</span>
                    <span>•</span>
                    <span className="text-rose-600 dark:text-rose-400 font-bold">
                      Open since {new Date(issue.created_at).toLocaleDateString()}
                    </span>
                    <span>•</span>
                    <span>{issue.affected_count} students affected</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleRequestUpdate(issue.id)}
                    className="px-3.5 py-2 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Inquire Status</span>
                  </button>

                  <button
                    onClick={() => onOpenEscalate(issue.id)}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Escalate Issue</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
};
