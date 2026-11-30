import React, { useState, useEffect } from 'react';
import { User, IssueSummary, IssueDetail } from '../types';
import { api } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { PriorityBadge } from '../components/PriorityBadge';
import { 
  Wrench, Users, Clock, AlertTriangle, ArrowRightLeft, 
  GitMerge, UserCheck, ShieldAlert, CheckCircle2, RefreshCw, 
  Package, MapPin 
} from 'lucide-react';

interface DeptHeadDashboardProps {
  currentUser: User;
  currentTab?: string;
  onSelectIssue: (issueId: number) => void;
  onOpenAssign: (issue: IssueDetail) => void;
  onOpenTransfer: (issue: IssueDetail) => void;
  onOpenMerge: (issue: IssueDetail) => void;
}

export const DeptHeadDashboard: React.FC<DeptHeadDashboardProps> = ({
  currentUser,
  currentTab,
  onSelectIssue,
  onOpenAssign,
  onOpenTransfer,
  onOpenMerge
}) => {
  const [issues, setIssues] = useState<IssueSummary[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'unassigned' | 'in_progress' | 'waiting' | 'delayed' | 'resolved'>('unassigned');
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [highlightedSection, setHighlightedSection] = useState<string | null>(null);

  useEffect(() => {
    if (!currentTab) return;
    if (currentTab === 'unassigned') {
      setActiveTab('unassigned');
      const el = document.getElementById('section-dept-tickets');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedSection('unassigned');
        setTimeout(() => setHighlightedSection(null), 3000);
      }
    } else if (currentTab === 'staff_workload') {
      const el = document.getElementById('section-staff-workload');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedSection('staff_workload');
        setTimeout(() => setHighlightedSection(null), 3000);
      }
    } else if (currentTab === 'dashboard') {
      setActiveTab('all');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [deptIssues, staff] = await Promise.all([
        api.getIssues({ scope: 'department' }),
        currentUser.department_id ? api.getDepartmentStaff(currentUser.department_id) : Promise.resolve([])
      ]);
      setIssues(deptIssues);
      setStaffList(staff);
    } catch (err) {
      console.error("Failed to load department head data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUser]);

  const handleOpenAssignWithFullDetail = async (issueId: number) => {
    try {
      const full = await api.getIssueDetail(issueId);
      onOpenAssign(full);
    } catch (err: any) {
      alert(err.message || 'Failed to fetch issue detail');
    }
  };

  const handleOpenTransferWithFullDetail = async (issueId: number) => {
    try {
      const full = await api.getIssueDetail(issueId);
      onOpenTransfer(full);
    } catch (err: any) {
      alert(err.message || 'Failed to fetch issue detail');
    }
  };

  const handleOpenMergeWithFullDetail = async (issueId: number) => {
    try {
      const full = await api.getIssueDetail(issueId);
      onOpenMerge(full);
    } catch (err: any) {
      alert(err.message || 'Failed to fetch issue detail');
    }
  };

  // Metrics
  const unassigned = issues.filter(i => i.status === 'submitted' || i.status === 'under_review');
  const assigned = issues.filter(i => i.status === 'assigned');
  const inProgress = issues.filter(i => i.status === 'in_progress');
  const waitingForParts = issues.filter(i => i.status === 'waiting_for_resources');
  const resolved = issues.filter(i => ['resolved', 'closed'].includes(i.status));
  const delayed = issues.filter(i => !['resolved', 'closed', 'rejected'].includes(i.status) && (Date.now() - new Date(i.created_at).getTime()) > 48 * 3600 * 1000);

  // Filter list by tab
  const getDisplayIssues = () => {
    switch (activeTab) {
      case 'unassigned': return unassigned;
      case 'in_progress': return [...assigned, ...inProgress];
      case 'waiting': return waitingForParts;
      case 'delayed': return delayed;
      case 'resolved': return resolved;
      default: return issues;
    }
  };

  const displayList = getDisplayIssues();

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-purple-800 via-indigo-800 to-blue-900 rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-purple-200">
            {currentUser.designation || 'Department Leadership'}
          </span>
          <h2 className="text-xl font-bold mt-0.5">
            {currentUser.department_id === 1 ? 'Electrical' : 'Network / IT'} Department Operations Hub
          </h2>
          <p className="text-xs text-purple-100 mt-1 max-w-xl">
            Review incoming student & faculty complaints, allocate technician staff, consolidate duplicates, and transfer misplaced reports.
          </p>
        </div>

        <button
          onClick={loadData}
          className="px-4 py-2 bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Queue
        </button>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <button
          onClick={() => setActiveTab('unassigned')}
          className={`p-3.5 rounded-xl border-2 text-left transition-all ${
            activeTab === 'unassigned' 
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/70 shadow-xs ring-2 ring-blue-500/20' 
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <span className="text-[10px] font-bold text-blue-700 dark:text-blue-400 uppercase block">New Unassigned</span>
          <span className="text-xl font-bold text-blue-950 dark:text-white mt-1 block">{unassigned.length}</span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Awaiting triage</span>
        </button>

        <button
          onClick={() => setActiveTab('in_progress')}
          className={`p-3.5 rounded-xl border-2 text-left transition-all ${
            activeTab === 'in_progress' 
              ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/70 shadow-xs ring-2 ring-amber-500/20' 
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase block">Active Repairs</span>
          <span className="text-xl font-bold text-amber-950 dark:text-white mt-1 block">{assigned.length + inProgress.length}</span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">In staff hands</span>
        </button>

        <button
          onClick={() => setActiveTab('waiting')}
          className={`p-3.5 rounded-xl border-2 text-left transition-all ${
            activeTab === 'waiting' 
              ? 'border-stone-500 bg-stone-50 dark:bg-stone-900 shadow-xs ring-2 ring-stone-500/20' 
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <span className="text-[10px] font-bold text-stone-700 dark:text-stone-300 uppercase block">Waiting Parts</span>
          <span className="text-xl font-bold text-stone-900 dark:text-white mt-1 block">{waitingForParts.length}</span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Requisition</span>
        </button>

        <button
          onClick={() => setActiveTab('delayed')}
          className={`p-3.5 rounded-xl border-2 text-left transition-all ${
            activeTab === 'delayed' 
              ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/70 shadow-xs ring-2 ring-rose-500/20' 
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
          }`}
        >
          <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400 uppercase block">Delayed SLA</span>
          <span className="text-xl font-bold text-rose-950 dark:text-white mt-1 block">{delayed.length}</span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">&gt; 48 hours</span>
        </button>

        <button
          onClick={() => setActiveTab('resolved')}
          className={`p-3.5 rounded-xl border-2 text-left transition-all ${
            activeTab === 'resolved' 
              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/70 shadow-xs ring-2 ring-emerald-500/20' 
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-400'
          }`}
        >
          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase block">Resolved</span>
          <span className="text-xl font-bold text-emerald-950 dark:text-white mt-1 block">{resolved.length}</span>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">Click to view log &rarr;</span>
        </button>

        <button
          onClick={() => setShowStaffModal(true)}
          className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-purple-400 dark:hover:border-purple-600 text-left transition-all shadow-xs group"
        >
          <span className="text-[10px] font-bold text-purple-700 dark:text-purple-400 uppercase block group-hover:text-purple-600">Active Staff</span>
          <span className="text-xl font-bold text-purple-950 dark:text-white mt-1 block">{staffList.length}</span>
          <span className="text-[10px] text-purple-600 dark:text-purple-400 font-medium underline">Click for roster &rarr;</span>
        </button>
      </div>

      {/* Staff Workload Distribution Section */}
      <div 
        id="section-staff-workload"
        className={`bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-800 p-5 shadow-xs transition-all duration-500 ${
          highlightedSection === 'staff_workload'
            ? 'ring-4 ring-purple-500 shadow-2xl scale-[1.01]'
            : ''
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Department Staff Workload & Active Repairs</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Real-time status of assigned repair tickets per technician</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs px-2.5 py-1 rounded-full bg-purple-50 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 font-bold border border-purple-200 dark:border-purple-800">
              {staffList.length} Technicians Active
            </span>
            <button
              onClick={() => setShowStaffModal(true)}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Full Roster &rarr;
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {staffList.map((staff) => {
            const staffAssigned = issues.filter((i) => i.assigned_to_id === staff.id);
            const activeList = staffAssigned.filter((i) => !['resolved', 'closed', 'rejected'].includes(i.status));
            const inProgressList = staffAssigned.filter((i) => i.status === 'in_progress');
            const resolvedCount = staffAssigned.filter((i) => ['resolved', 'closed'].includes(i.status)).length;
            const activeCount = activeList.length;
            const inProgressCount = inProgressList.length;

            return (
              <div 
                key={staff.id} 
                className="p-4 rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-purple-300 dark:hover:border-purple-700 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Top info and status badge */}
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">{staff.name}</span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold">
                          {staff.identifier}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block mt-0.5">
                        {staff.designation || 'Technician'} • {staff.email}
                      </span>
                    </div>

                    <span 
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border shrink-0 ${
                        activeCount === 0
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                          : inProgressCount > 0
                          ? 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-700'
                          : 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                      }`}
                    >
                      {activeCount === 0 
                        ? 'Available (0 Active)' 
                        : `${activeCount} Active (${inProgressCount} In Progress)`
                      }
                    </span>
                  </div>

                  {/* Summary metric pills */}
                  <div className="grid grid-cols-3 gap-2 py-2 border-y border-slate-200/80 dark:border-slate-700/60 my-2.5 text-center">
                    <div className="bg-white dark:bg-slate-900/80 p-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400 block">Total Active</span>
                      <span className="text-base font-bold text-slate-900 dark:text-white">{activeCount}</span>
                    </div>
                    <div className="bg-white dark:bg-slate-900/80 p-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 block">Working Now</span>
                      <span className="text-base font-bold text-blue-600 dark:text-blue-400">{inProgressCount}</span>
                    </div>
                    <div className="bg-white dark:bg-slate-900/80 p-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 block">Resolved</span>
                      <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">{resolvedCount}</span>
                    </div>
                  </div>

                  {/* Specific issues list */}
                  <div className="mt-2">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1.5">
                      Currently Assigned Tickets ({activeList.length}):
                    </span>
                    {activeList.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No tickets currently in queue. Ready for next dispatch.</p>
                    ) : (
                      <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                        {activeList.map((iss) => (
                          <div 
                            key={iss.id}
                            onClick={() => onSelectIssue(iss.id)}
                            className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 cursor-pointer flex items-center justify-between text-xs transition-colors group"
                            title="Click to view ticket details"
                          >
                            <div className="flex items-center gap-1.5 truncate mr-2">
                              <span className="font-mono text-[10px] font-bold text-blue-600 dark:text-blue-400 shrink-0">
                                {iss.issue_code}
                              </span>
                              <span className="truncate text-slate-800 dark:text-slate-200 font-medium group-hover:text-blue-600 dark:group-hover:text-blue-400">
                                {iss.title}
                              </span>
                            </div>
                            <span 
                              className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                                iss.status === 'in_progress'
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              }`}
                            >
                              {iss.status === 'in_progress' ? 'In Progress' : 'Assigned'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Queue Issues List with High-Contrast Action Buttons */}
      <div 
        id="section-dept-tickets"
        className={`bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-all duration-500 ${
          highlightedSection === 'unassigned'
            ? 'ring-4 ring-blue-500 shadow-2xl scale-[1.01]'
            : ''
        }`}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white capitalize">
              {activeTab.replace('_', ' ')} Issues ({displayList.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Review problem details, assign to staff, transfer, or merge.</p>
          </div>
          <div className="flex items-center gap-1 text-xs">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${activeTab === 'all' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'}`}
            >
              All Issues
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {displayList.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="font-bold text-slate-700 dark:text-slate-300">No issues in this queue!</p>
            </div>
          ) : (
            displayList.map((iss) => (
              <div key={iss.id} className="px-6 py-5 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">{iss.issue_code}</span>
                    <PriorityBadge priority={iss.priority} size="sm" />
                    <StatusBadge status={iss.status} size="sm" />
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">• {iss.affected_count} affected</span>
                  </div>

                  <h4 
                    onClick={() => onSelectIssue(iss.id)}
                    className="font-bold text-sm text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                  >
                    {iss.title}
                  </h4>

                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-rose-500" />
                    <span>{iss.building}, {iss.floor}, <strong className="text-slate-800 dark:text-slate-200">{iss.room_number}</strong></span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">{iss.description}</p>
                </div>

                {/* Dept Head Action Buttons with Distinct Colors */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleOpenAssignWithFullDetail(iss.id)}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-md transition-all"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    {iss.status === 'submitted' ? 'Assign Staff' : 'Reassign'}
                  </button>

                  <button
                    onClick={() => handleOpenTransferWithFullDetail(iss.id)}
                    className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-md transition-all"
                    title="Transfer misrouted issue to other department"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    Transfer
                  </button>

                  <button
                    onClick={() => handleOpenMergeWithFullDetail(iss.id)}
                    className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-md transition-all"
                    title="Merge duplicate reports"
                  >
                    <GitMerge className="w-3.5 h-3.5" />
                    Merge
                  </button>

                  <button
                    onClick={() => onSelectIssue(iss.id)}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition-colors"
                  >
                    Details &rarr;
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Active Staff Roster Modal */}
      {showStaffModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-xl w-full overflow-hidden my-auto transition-all">
            <div className="px-6 py-4.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {currentUser.department_id === 1 ? 'Electrical' : 'Network / IT'} Department Staff Roster
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Active technicians, allocated workloads, and contact records.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowStaffModal(false)}
                className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-6 divide-y divide-slate-100 dark:divide-slate-800 max-h-[60vh] overflow-y-auto">
              {staffList.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">
                  No staff members registered in this department yet.
                </div>
              ) : (
                staffList.map((staff) => {
                  const assignedCount = issues.filter(
                    (i) => i.assigned_to_id === staff.id && !['resolved', 'closed', 'rejected'].includes(i.status)
                  ).length;
                  const resolvedCount = issues.filter(
                    (i) => i.assigned_to_id === staff.id && ['resolved', 'closed'].includes(i.status)
                  ).length;

                  return (
                    <div key={staff.id} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white text-sm">{staff.name}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {staff.identifier}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                          {staff.designation || 'Technician'} • {staff.email} {staff.phone ? `• ${staff.phone}` : ''}
                        </p>
                        <div className="flex items-center gap-3 text-xs pt-0.5">
                          <span className="text-amber-700 dark:text-amber-400 font-bold">
                            {assignedCount} Active Task{assignedCount === 1 ? '' : 's'}
                          </span>
                          <span className="text-slate-400">•</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                            {resolvedCount} Resolved
                          </span>
                        </div>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border shrink-0 ${
                          assignedCount === 0
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                        }`}
                      >
                        {assignedCount === 0 ? 'Available' : 'Busy on Task'}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-6 py-3 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setShowStaffModal(false)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 text-xs font-bold rounded-xl transition-colors"
              >
                Close Roster
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
