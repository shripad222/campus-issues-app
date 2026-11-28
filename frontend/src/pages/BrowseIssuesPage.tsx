import React, { useState, useEffect } from 'react';
import { IssueSummary, User } from '../types';
import { api } from '../services/api';
import { IssueCard } from '../components/IssueCard';
import { Search, Globe } from 'lucide-react';

interface BrowseIssuesPageProps {
  currentUser: User;
  onSelectIssue: (issueId: number) => void;
  onOpenReportModal: () => void;
}

export const BrowseIssuesPage: React.FC<BrowseIssuesPageProps> = ({
  currentUser,
  onSelectIssue,
  onOpenReportModal
}) => {
  const [issues, setIssues] = useState<IssueSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [building, setBuilding] = useState('All');
  const [status, setStatus] = useState('active');
  const [priority, setPriority] = useState('All');

  const fetchIssues = async () => {
    setLoading(true);
    try {
      const data = await api.getIssues({
        category,
        building,
        status,
        priority,
        search: search.trim() || undefined
      });
      setIssues(data);
    } catch (err) {
      console.error("Failed to load issues:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, [category, building, status, priority]);

  const handleToggleAffected = async (issueId: number, isCurrentlyAffected: boolean) => {
    let res: any;
    if (isCurrentlyAffected) {
      res = await api.unmarkAffected(issueId);
    } else {
      res = await api.markAffected(issueId);
    }
    setIssues(prev => prev.map(iss => {
      if (iss.id === issueId) {
        const nextCount = res?.affected_count ?? (isCurrentlyAffected ? Math.max(1, iss.affected_count - 1) : iss.affected_count + 1);
        const nextPriority = res?.priority || (nextCount >= 8 ? 'critical' : nextCount >= 3 ? 'high' : 'medium');
        return {
          ...iss,
          is_affected_by_user: !isCurrentlyAffected,
          affected_count: nextCount,
          priority: nextPriority
        };
      }
      return iss;
    }));
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            Active Campus Issues Directory
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Browse active electrical and network problems currently under review or repair. Click <strong className="text-slate-700 dark:text-slate-200">"I'm Affected Too"</strong> to link your account to an existing issue instead of creating duplicates.
          </p>
        </div>
        <button
          onClick={onOpenReportModal}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shrink-0 shadow-md transition-all active:scale-95"
        >
          + Report New Issue
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchIssues()}
              placeholder="Search by keywords, room, issue code..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-blue-500"
            />
          </div>
          <button
            onClick={fetchIssues}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shrink-0 shadow-sm transition-colors"
          >
            Search
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
          {/* Category */}
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="py-1.5 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-blue-500"
          >
            <option value="All">All Categories</option>
            <option value="Electrical">Electrical</option>
            <option value="Network / IT">Network / IT</option>
          </select>

          {/* Building */}
          <select
            value={building}
            onChange={(e) => setBuilding(e.target.value)}
            className="py-1.5 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-blue-500"
          >
            <option value="All">All Blocks</option>
            <option value="Block A">Block A</option>
            <option value="Block B">Block B</option>
            <option value="Block C">Block C</option>
            <option value="Block D">Block D</option>
            <option value="Admin Block">Admin Block</option>
            <option value="Library Building">Library Building</option>
          </select>

          {/* Status */}
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="py-1.5 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-blue-500 font-semibold"
          >
            <option value="active">Active & In Progress Only</option>
            <option value="submitted">Submitted (New)</option>
            <option value="assigned">Assigned to Staff</option>
            <option value="in_progress">In Progress</option>
            <option value="waiting_for_resources">Waiting for Parts</option>
            <option value="resolved">Resolved (Completed)</option>
            <option value="closed">Closed Archive</option>
            <option value="All">All Statuses (Include Resolved)</option>
          </select>

          {/* Priority */}
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="py-1.5 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-blue-500"
          >
            <option value="All">All Priorities</option>
            <option value="critical">Critical (Emergency)</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Grid of Issue Cards */}
      {loading ? (
        <div className="py-16 text-center text-slate-400 text-xs">
          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          <span>Loading issues...</span>
        </div>
      ) : issues.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-500 dark:text-slate-400 text-xs">
          <p className="font-semibold text-slate-700 dark:text-slate-200">No issues matching your selected filters.</p>
          <p className="text-slate-400 dark:text-slate-500 mt-1">Try resetting the filters or reporting a new problem.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {issues.map((iss) => (
            <IssueCard
              key={iss.id}
              issue={iss}
              onViewDetails={onSelectIssue}
              onToggleAffected={handleToggleAffected}
            />
          ))}
        </div>
      )}

    </div>
  );
};
