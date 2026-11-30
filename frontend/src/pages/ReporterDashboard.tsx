import React, { useState, useEffect } from 'react';
import { User, IssueSummary, AppNotification } from '../types';
import { api } from '../services/api';
import { IssueCard } from '../components/IssueCard';
import { WorkloadWidget } from '../components/WorkloadWidget';
import { StatusBadge } from '../components/StatusBadge';
import { PriorityBadge } from '../components/PriorityBadge';
import { 
  FileText, Clock, CheckCircle2, AlertCircle, PlusCircle, 
  Search, Filter, Globe, RefreshCw, Zap, Wifi, MapPin, 
  ArrowRight, ShieldCheck, UserCheck, Bell, MessageSquare, X, Check, RotateCcw
} from 'lucide-react';

interface ReporterDashboardProps {
  currentUser: User;
  onOpenReportModal: () => void;
  onSelectIssue: (issueId: number) => void;
  currentTab: string;
  notifications?: AppNotification[];
  onRefreshNotifications?: () => void;
}

export const ReporterDashboard: React.FC<ReporterDashboardProps> = ({
  currentUser,
  onOpenReportModal,
  onSelectIssue,
  currentTab,
  notifications = [],
  onRefreshNotifications
}) => {
  const [allIssues, setAllIssues] = useState<IssueSummary[]>([]);
  const [myIssues, setMyIssues] = useState<IssueSummary[]>([]);
  const [localNotifs, setLocalNotifs] = useState<AppNotification[]>([]);
  const [dismissedNotifIds, setDismissedNotifIds] = useState<Set<number>>(new Set());
  const [dismissedCallouts, setDismissedCallouts] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [buildingFilter, setBuildingFilter] = useState('All');
  const [myReportsFilter, setMyReportsFilter] = useState<'all' | 'active' | 'resolved'>('active');
  const [highlightedSection, setHighlightedSection] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [all, mine, notifs] = await Promise.all([
        api.getIssues(),
        api.getIssues({ scope: 'my_reports' }),
        api.getNotifications()
      ]);
      setAllIssues(all);
      setMyIssues(mine);
      setLocalNotifs(notifs);
    } catch (err) {
      console.error("Failed to load reporter data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const handleFocus = () => loadData();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [currentUser.id]);

  useEffect(() => {
    if (!currentTab) return;

    if (currentTab === 'my_reports') {
      const el = document.getElementById('section-my-reports');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedSection('my_reports');
        setTimeout(() => setHighlightedSection(null), 2500);
      }
    } else if (currentTab === 'workload') {
      const el = document.getElementById('section-workload');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedSection('workload');
        setTimeout(() => setHighlightedSection(null), 2500);
      }
    } else if (currentTab === 'dashboard') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setHighlightedSection('dashboard');
      setTimeout(() => setHighlightedSection(null), 2000);
    }
  }, [currentTab]);

  const handleToggleAffected = async (issueId: number, isCurrentlyAffected: boolean) => {
    let res: any;
    if (isCurrentlyAffected) {
      res = await api.unmarkAffected(issueId);
    } else {
      res = await api.markAffected(issueId);
    }
    setAllIssues(prev => prev.map(iss => {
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

  // Filtered issues for "Browse Campus Issues" - ONLY active or currently being processed
  const filteredCampusIssues = allIssues.filter(iss => {
    // Exclude resolved, closed, or rejected issues
    if (['resolved', 'closed', 'rejected'].includes(iss.status)) return false;
    if (categoryFilter !== 'All' && iss.category !== categoryFilter) return false;
    if (buildingFilter !== 'All' && iss.building !== buildingFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        iss.title.toLowerCase().includes(q) ||
        iss.description.toLowerCase().includes(q) ||
        iss.building.toLowerCase().includes(q) ||
        iss.room_number.toLowerCase().includes(q) ||
        iss.issue_code.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalSubmitted = myIssues.length;
  const activeReports = myIssues.filter(i => !['resolved', 'closed', 'rejected'].includes(i.status)).length;
  const resolvedReports = myIssues.filter(i => ['resolved', 'closed'].includes(i.status)).length;
  const awaitingFeedback = myIssues.filter(i => i.status === 'resolved').length;
  const awaitingInfoIssues = myIssues.filter(i => i.status === 'needs_information');
  const activeCampusCount = allIssues.filter(i => !['resolved', 'closed', 'rejected'].includes(i.status)).length;

  // Active notifications processing for Pop-up banner
  const allNotifs = notifications.length > 0 ? notifications : localNotifs;
  const activeAlerts = allNotifs.filter(n => !n.is_read && !dismissedNotifIds.has(n.id));

  const handleDismissNotification = async (notifId: number) => {
    setDismissedNotifIds(prev => new Set(prev).add(notifId));
    setLocalNotifs(prev => prev.filter(n => n.id !== notifId));
    try {
      await api.markNotificationRead(notifId);
      onRefreshNotifications?.();
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenAlertIssue = async (notif: AppNotification) => {
    if (notif.issue_id) {
      setDismissedNotifIds(prev => new Set(prev).add(notif.id));
      setLocalNotifs(prev => prev.filter(n => n.id !== notif.id));
      api.markNotificationRead(notif.id).catch(console.error);
      onRefreshNotifications?.();
      onSelectIssue(notif.issue_id);
    }
  };

  // Filtered "My Reported Issues" list
  const filteredMyIssues = myIssues.filter(iss => {
    if (myReportsFilter === 'active') return !['resolved', 'closed', 'rejected'].includes(iss.status);
    if (myReportsFilter === 'resolved') return ['resolved', 'closed'].includes(iss.status);
    return true;
  });

  return (
    <div className="space-y-8">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 dark:from-blue-900 dark:via-indigo-900 dark:to-slate-900 rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-wider font-bold text-blue-200">
            {currentUser.role === 'student' ? 'Student Issue Portal' : 'Faculty & Employee Portal'}
          </span>
          <h2 className="text-xl font-bold mt-0.5">Welcome, {currentUser.name}</h2>
          <p className="text-xs text-blue-100 dark:text-blue-200 mt-1 max-w-xl">
            Report electrical or network faults across campus, monitor your submitted issues, and join shared incidents with <em>"I'm Affected Too"</em>.
          </p>
        </div>
        <button
          onClick={onOpenReportModal}
          className="px-5 py-2.5 bg-white text-blue-700 hover:bg-blue-50 font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 shrink-0 hover:scale-102"
        >
          <PlusCircle className="w-4 h-4 text-blue-600" />
          <span>Report New Issue</span>
        </button>
      </div>

      {/* Real-Time Floating Pop-Up Alert from Resolver / Department */}
      {activeAlerts.length > 0 && (
        <div className="space-y-3">
          {activeAlerts.map((notif) => {
            const isReview = notif.action_type === 'confirm_resolution' || 
              notif.notification_type === 'resolution_confirmation' || 
              (notif.title && (notif.title.toLowerCase().includes('review') || notif.title.toLowerCase().includes('resolved')));

            const isInfoRequired = notif.notification_type === 'info_required' ||
              (notif.title && (notif.title.toLowerCase().includes('information') || notif.title.toLowerCase().includes('requesting') || notif.title.toLowerCase().includes('contacting')));

            return (
              <div 
                key={notif.id}
                className={`relative rounded-2xl p-4 sm:p-5 border-2 shadow-lg transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isReview
                    ? 'bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-100 dark:from-emerald-950/80 dark:via-teal-950/60 dark:to-slate-900 border-emerald-400 dark:border-emerald-600 ring-4 ring-emerald-500/20'
                    : isInfoRequired
                    ? 'bg-gradient-to-r from-amber-50 via-orange-50 to-amber-100 dark:from-amber-950/80 dark:via-orange-950/60 dark:to-slate-900 border-amber-400 dark:border-amber-600 ring-4 ring-amber-500/20'
                    : 'bg-gradient-to-r from-blue-50 via-indigo-50 to-blue-100 dark:from-blue-950/80 dark:via-indigo-950/60 dark:to-slate-900 border-blue-400 dark:border-blue-600 ring-4 ring-blue-500/20'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                    isReview 
                      ? 'bg-emerald-600 text-white animate-pulse' 
                      : isInfoRequired 
                      ? 'bg-amber-600 text-white animate-bounce' 
                      : 'bg-blue-600 text-white'
                  }`}>
                    {isReview ? <CheckCircle2 className="w-5 h-5" /> : isInfoRequired ? <MessageSquare className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        isReview
                          ? 'bg-emerald-200 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200'
                          : isInfoRequired
                          ? 'bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-200'
                          : 'bg-blue-200 text-blue-900 dark:bg-blue-900 dark:text-blue-200'
                      }`}>
                        {isReview ? 'Review Requested' : isInfoRequired ? 'Resolver Contacting You' : 'Campus Alert'}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                        {notif.title}
                      </h4>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed max-w-2xl font-medium">
                      {notif.message}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {notif.issue_id && (
                    <button
                      onClick={() => handleOpenAlertIssue(notif)}
                      className={`px-4 py-2 text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5 ${
                        isReview
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : isInfoRequired
                          ? 'bg-amber-600 hover:bg-amber-700 text-white'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {isReview ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Review & Confirm Fix</span>
                        </>
                      ) : (
                        <>
                          <MessageSquare className="w-4 h-4" />
                          <span>Open Ticket & Reply</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    onClick={() => handleDismissNotification(notif.id)}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    title="Dismiss alert"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
        <div 
          onClick={() => setMyReportsFilter('all')}
          className={`bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border transition-all cursor-pointer hover:shadow-md ${
            myReportsFilter === 'all'
              ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-sm'
              : 'border-slate-200 dark:border-slate-800'
          }`}
          title="Click to view all your reported issues"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">My Reports</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
              <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 dark:text-slate-400" />
            </div>
          </div>
          <span className="block text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-2 sm:mt-3">{totalSubmitted}</span>
          <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 block leading-tight">Submitted complaints</span>
        </div>

        <div 
          onClick={() => setMyReportsFilter('active')}
          className={`bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border transition-all cursor-pointer hover:shadow-md ${
            myReportsFilter === 'active'
              ? 'border-amber-500 ring-2 ring-amber-500/20 shadow-sm'
              : 'border-slate-200 dark:border-slate-800'
          }`}
          title="Click to filter your active reports"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Active</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center shrink-0">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500" />
            </div>
          </div>
          <span className="block text-2xl sm:text-3xl font-bold text-amber-600 dark:text-amber-400 mt-2 sm:mt-3">{activeReports}</span>
          <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 block leading-tight">In review or repair</span>
        </div>

        <div 
          onClick={() => setMyReportsFilter('resolved')}
          className={`bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border transition-all cursor-pointer hover:shadow-md ${
            myReportsFilter === 'resolved'
              ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-sm'
              : 'border-slate-200 dark:border-slate-800'
          }`}
          title="Click to filter your resolved reports"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Resolved</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500" />
            </div>
          </div>
          <span className="block text-2xl sm:text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-2 sm:mt-3">{resolvedReports}</span>
          <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 block leading-tight">Fixed by campus staff</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Outages</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center shrink-0">
              <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-500" />
            </div>
          </div>
          <span className="block text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-2 sm:mt-3">{activeCampusCount}</span>
          <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 block leading-tight">Campus-wide open</span>
        </div>
      </div>

      {/* Awaiting Confirmation Callout if reporter has resolved issues */}
      {awaitingFeedback > 0 && !dismissedCallouts.has('resolved') && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-400 dark:border-emerald-600 rounded-xl p-4 text-emerald-950 dark:text-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold">Action Needed: Verify Technician Fix</h4>
              <p className="text-xs text-emerald-800 dark:text-emerald-300">
                You have {awaitingFeedback} issue{awaitingFeedback > 1 ? 's' : ''} marked as resolved. Please confirm whether the equipment is working properly or request reopening.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              onClick={() => {
                const target = myIssues.find(i => i.status === 'resolved');
                if (target) onSelectIssue(target.id);
              }}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
            >
              Review & Confirm Fix
            </button>
            <button
              onClick={() => setDismissedCallouts(prev => new Set(prev).add('resolved'))}
              className="p-2 rounded-lg text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200/50 dark:hover:bg-emerald-900/50 transition-colors"
              title="Dismiss banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Awaiting Information Callout if resolver requested clarification */}
      {awaitingInfoIssues.length > 0 && !dismissedCallouts.has('needs_info') && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 dark:border-amber-600 rounded-xl p-4 text-amber-950 dark:text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start gap-2.5">
            <MessageSquare className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold">Action Needed: Resolver Contacting You</h4>
              <p className="text-xs text-amber-800 dark:text-amber-300">
                The technician assigned to your ticket #{awaitingInfoIssues[0].issue_code} is requesting more information or access details to continue repairs.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              onClick={() => onSelectIssue(awaitingInfoIssues[0].id)}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors"
            >
              Reply to Resolver
            </button>
            <button
              onClick={() => setDismissedCallouts(prev => new Set(prev).add('needs_info'))}
              className="p-2 rounded-lg text-amber-800 dark:text-amber-300 hover:bg-amber-200/50 dark:hover:bg-amber-900/50 transition-colors"
              title="Dismiss banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Prompt 5: PROMINENT "My Reported Issues" Section */}
      <div 
        id="section-my-reports"
        className={`bg-white dark:bg-slate-900 rounded-2xl border-2 overflow-hidden transition-all duration-500 ${
          highlightedSection === 'my_reports'
            ? 'border-blue-500 ring-4 ring-blue-500/40 shadow-xl'
            : 'border-slate-200 dark:border-slate-800 shadow-xs'
        }`}
      >
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              My Reported Issues ({myIssues.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Track the current status, assignment, and resolution history of the issues you submitted.
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl text-xs">
            <button
              onClick={() => setMyReportsFilter('all')}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${
                myReportsFilter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All ({myIssues.length})
            </button>
            <button
              onClick={() => setMyReportsFilter('active')}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${
                myReportsFilter === 'active'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Active ({activeReports})
            </button>
            <button
              onClick={() => setMyReportsFilter('resolved')}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${
                myReportsFilter === 'resolved'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Resolved ({resolvedReports})
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? (
            <div className="p-8 text-center text-slate-400 text-xs">Loading your reports...</div>
          ) : filteredMyIssues.length === 0 ? (
            <div className="p-10 text-center text-slate-500 dark:text-slate-400 text-xs">
              <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="font-bold text-slate-700 dark:text-slate-300">You have no reports in this filter category.</p>
              <button
                onClick={onOpenReportModal}
                className="mt-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
              >
                + Submit a New Report
              </button>
            </div>
          ) : (
            filteredMyIssues.map((iss) => (
              <div 
                key={iss.id} 
                onClick={() => onSelectIssue(iss.id)}
                className="p-5 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded">
                      {iss.issue_code}
                    </span>
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {iss.category}
                    </span>
                    <PriorityBadge priority={iss.priority} size="sm" />
                    <StatusBadge status={iss.status} size="sm" />
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      • Reported on {new Date(iss.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <h4 className="font-bold text-sm text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                    {iss.title}
                  </h4>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span><strong>{iss.building}</strong> • {iss.floor} • Room: <strong className="text-slate-800 dark:text-slate-200">{iss.room_number}</strong></span>
                    <span className="text-slate-300 dark:text-slate-600">•</span>
                    <span>{iss.affected_count} affected</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {iss.status === 'resolved' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectIssue(iss.id);
                      }}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-xs transition-colors flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Confirm Fix
                    </button>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectIssue(iss.id);
                    }}
                    className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                  >
                    <span>View Timeline</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Campus Issues Browser Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-colors">
        
        {/* Section Header with Search and Filters */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Active Campus Issues Directory
                </h3>
                <span className="px-2.5 py-0.5 text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 rounded-full border border-amber-300 dark:border-amber-700">
                  ● {filteredCampusIssues.length} Active Incidents
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Showing issues currently under review or repair across campus. Solved issues are archived. Click <strong className="text-amber-600 dark:text-amber-400">"I'm Affected Too"</strong> to join an outage instead of submitting duplicates!
              </p>
            </div>
            <button
              onClick={loadData}
              className="self-start sm:self-center p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
              title="Refresh issues"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {/* Filter Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search issues, block, room..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-blue-500"
              />
            </div>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="py-2 px-3 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold focus:outline-blue-500"
            >
              <option value="All">All Categories (Electrical & IT)</option>
              <option value="Electrical">⚡ Electrical Issues Only</option>
              <option value="Network / IT">📶 Network / IT Issues Only</option>
            </select>

            {/* Building Filter */}
            <select
              value={buildingFilter}
              onChange={(e) => setBuildingFilter(e.target.value)}
              className="py-2 px-3 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold focus:outline-blue-500"
            >
              <option value="All">All Campus Blocks</option>
              <option value="Block A">Block A</option>
              <option value="Block B">Block B</option>
              <option value="Block C">Block C</option>
              <option value="Block D">Block D</option>
              <option value="Admin Block">Admin Block</option>
              <option value="Library Building">Library Building</option>
            </select>
          </div>
        </div>

        {/* Issue Cards Grid */}
        <div className="p-5">
          {loading ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <span>Loading campus issues...</span>
            </div>
          ) : filteredCampusIssues.length === 0 ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-400 text-xs">
              <p className="font-bold text-slate-700 dark:text-slate-300">No issues matching your filters.</p>
              <p className="text-[11px] text-slate-400 mt-1">If you have noticed a problem, be the first to report it!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCampusIssues.map((issue) => (
                <IssueCard
                  key={issue.id}
                  issue={issue}
                  onViewDetails={onSelectIssue}
                  onToggleAffected={handleToggleAffected}
                />
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Prompt 2: Department Workload Transparency placed at the END of the dashboard */}
      <div 
        id="section-workload"
        className={`pt-2 rounded-2xl transition-all duration-500 ${
          highlightedSection === 'workload'
            ? 'ring-4 ring-blue-500/40 p-3 bg-blue-50/50 dark:bg-blue-950/30'
            : ''
        }`}
      >
        <WorkloadWidget selectedCategory="All" />
      </div>

    </div>
  );
};
