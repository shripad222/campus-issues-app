import React, { useState, useEffect } from 'react';
import { User, IssueSummary, IssueDetail } from '../types';
import { api } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { PriorityBadge } from '../components/PriorityBadge';
import { 
  Wrench, CheckCircle2, MapPin, RefreshCw
} from 'lucide-react';

interface DeptStaffDashboardProps {
  currentUser: User;
  currentTab?: string;
  onSelectIssue: (issueId: number) => void;
  onOpenStatusUpdate: (issue: IssueDetail) => void;
}

export const DeptStaffDashboard: React.FC<DeptStaffDashboardProps> = ({
  currentUser,
  currentTab,
  onSelectIssue,
  onOpenStatusUpdate
}) => {
  const [assignedIssues, setAssignedIssues] = useState<IssueSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [highlightedSection, setHighlightedSection] = useState<string | null>(null);

  useEffect(() => {
    if (!currentTab) return;
    if (currentTab === 'resolved') {
      const el = document.getElementById('section-resolved-work');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedSection('resolved');
        setTimeout(() => setHighlightedSection(null), 3000);
      }
    } else if (currentTab === 'dashboard') {
      const el = document.getElementById('section-assigned-work');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedSection('dashboard');
        setTimeout(() => setHighlightedSection(null), 3000);
      }
    }
  }, [currentTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getIssues({ scope: 'assigned_to_me' });
      setAssignedIssues(data);
    } catch (err) {
      console.error("Failed to load staff assigned issues:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentUser]);

  const handleOpenStatus = async (issueId: number) => {
    try {
      const full = await api.getIssueDetail(issueId);
      onOpenStatusUpdate(full);
    } catch (err: any) {
      alert(err.message || 'Failed to open status modal');
    }
  };

  const activeWork = assignedIssues.filter(i => !['resolved', 'closed', 'rejected'].includes(i.status));
  const completedWork = assignedIssues.filter(i => ['resolved', 'closed'].includes(i.status));

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-gradient-to-r from-amber-700 via-amber-600 to-orange-700 dark:from-amber-900 dark:via-amber-800 dark:to-orange-900 rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-200">
            Technician Assigned Work Queue
          </span>
          <h2 className="text-xl font-bold mt-0.5">Technician: {currentUser.name}</h2>
          <p className="text-xs text-amber-100 dark:text-amber-200/80 mt-1 max-w-xl">
            {currentUser.designation || 'Specialist'} • ID: {currentUser.identifier}. Review repair locations, post progress updates, and mark fixed issues with resolution notes.
          </p>
        </div>

        <button
          onClick={loadData}
          className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-semibold text-white flex items-center gap-1.5 transition-colors shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Queue
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">My Active Tasks</span>
          <span className="text-3xl font-bold text-amber-600 dark:text-amber-400 mt-2 block">{activeWork.length}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block">Pending & in-progress</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Resolved by Me</span>
          <span className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-2 block">{completedWork.length}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block">Verified fixes</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Emergency Priority</span>
          <span className="text-3xl font-bold text-rose-600 dark:text-rose-400 mt-2 block">
            {assignedIssues.filter(i => i.priority === 'critical' && i.status !== 'closed').length}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block">Safety critical items</span>
        </div>
      </div>

      {/* Active Assigned Issues Section */}
      <div 
        id="section-assigned-work"
        className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-all duration-500 ${
          highlightedSection === 'dashboard'
            ? 'ring-4 ring-amber-500 shadow-2xl scale-[1.01]'
            : ''
        }`}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Assigned Repair Tasks ({activeWork.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Update issue progression or add diagnostic notes.</p>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? (
            <div className="p-8 text-center text-slate-400 text-xs">Loading tasks...</div>
          ) : activeWork.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="font-semibold text-slate-700 dark:text-slate-200">No pending tasks in your queue!</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Enjoy your break or check with your Department Head.</p>
            </div>
          ) : (
            activeWork.map((iss) => (
              <div key={iss.id} className="p-5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">{iss.issue_code}</span>
                    <PriorityBadge priority={iss.priority} size="sm" />
                    <StatusBadge status={iss.status} size="sm" />
                  </div>

                  <h4 
                    onClick={() => onSelectIssue(iss.id)}
                    className="font-bold text-sm text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                  >
                    {iss.title}
                  </h4>

                  <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span><strong>{iss.building}</strong> • {iss.floor} • Room: <strong>{iss.room_number}</strong></span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {iss.description}
                  </p>

                  {iss.photo_url && (
                    <span className="inline-block text-[11px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded font-medium mt-1">
                      📷 Photo attached
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleOpenStatus(iss.id)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 active:scale-95"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    Update Status / Resolve
                  </button>

                  <button
                    onClick={() => onSelectIssue(iss.id)}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-medium transition-colors border border-slate-200 dark:border-slate-700"
                  >
                    View Details
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Resolved Work Log Section */}
      <div 
        id="section-resolved-work"
        className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-all duration-500 ${
          highlightedSection === 'resolved'
            ? 'ring-4 ring-emerald-500 shadow-2xl scale-[1.01]'
            : ''
        }`}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Resolved Work History ({completedWork.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Past campus repairs successfully completed and signed off.</p>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {completedWork.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
              <p className="font-semibold text-slate-700 dark:text-slate-300">No resolved tasks recorded yet.</p>
              <p className="text-[11px] text-slate-400">Complete active tasks above to build your resolution history.</p>
            </div>
          ) : (
            completedWork.map((iss) => (
              <div key={iss.id} className="p-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">{iss.issue_code}</span>
                    <StatusBadge status={iss.status} size="sm" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{iss.title}</span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <span>{iss.building} • {iss.room_number}</span>
                    <span className="mx-2">•</span>
                    <span>Resolved</span>
                  </div>
                </div>
                <button
                  onClick={() => onSelectIssue(iss.id)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-medium transition-colors"
                >
                  View
                </button>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
};
