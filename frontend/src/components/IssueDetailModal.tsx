import React, { useState, useEffect } from 'react';
import { IssueDetail, User } from '../types';
import { api } from '../services/api';
import { StatusBadge } from './StatusBadge';
import { PriorityBadge } from './PriorityBadge';
import { 
  X, MapPin, Calendar, Clock, User as UserIcon, Users, 
  Send, AlertTriangle, ShieldCheck, CheckCircle2, RotateCcw, 
  ArrowRightLeft, GitMerge, Wrench, ShieldAlert, FileText, 
  MessageSquare, ExternalLink, ArrowDown
} from 'lucide-react';

interface IssueDetailModalProps {
  issueId: number;
  currentUser: User;
  onClose: () => void;
  onRefreshList: () => void;
  onOpenAssign?: (issue: IssueDetail) => void;
  onOpenStatusUpdate?: (issue: IssueDetail) => void;
  onOpenTransfer?: (issue: IssueDetail) => void;
  onOpenMerge?: (issue: IssueDetail) => void;
  onOpenEscalate?: (issue: IssueDetail) => void;
}

export const IssueDetailModal: React.FC<IssueDetailModalProps> = ({
  issueId,
  currentUser,
  onClose,
  onRefreshList,
  onOpenAssign,
  onOpenStatusUpdate,
  onOpenTransfer,
  onOpenMerge,
  onOpenEscalate
}) => {
  const [issue, setIssue] = useState<IssueDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [commentType, setCommentType] = useState<'progress' | 'info_response' | 'general'>('general');
  const [isInternal, setIsInternal] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [showReopenBox, setShowReopenBox] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  const fetchDetail = async () => {
    try {
      const data = await api.getIssueDetail(issueId);
      setIssue(data);
    } catch (err: any) {
      alert(err.message || 'Failed to load issue details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [issueId]);

  if (loading || !issue) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl p-8 max-w-md w-full text-center border border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">Loading issue details...</p>
        </div>
      </div>
    );
  }

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || submittingComment) return;

    setSubmittingComment(true);
    try {
      await api.addComment(issue.id, commentText.trim(), commentType, isInternal);
      setCommentText('');
      await fetchDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to add comment');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleResolutionFeedback = async (confirmedWorking: boolean) => {
    setFeedbackLoading(true);
    try {
      await api.submitFeedback(issue.id, confirmedWorking, confirmedWorking ? undefined : reopenReason);
      setShowReopenBox(false);
      setReopenReason('');
      await fetchDetail();
      onRefreshList();
    } catch (err: any) {
      alert(err.message || 'Failed to submit confirmation');
    } finally {
      setFeedbackLoading(false);
    }
  };

  const handleRequestSupervisorUpdate = async () => {
    try {
      await api.requestProgressUpdate(issue.id);
      alert('Official progress status inquiry dispatched to Department Head.');
      await fetchDetail();
    } catch (err: any) {
      alert(err.message || 'Failed to dispatch request');
    }
  };

  const isReporterOrAffected = issue.is_reporter_current_user || issue.is_affected_by_user;
  const isDeptHead = currentUser.role === 'dept_head' && currentUser.department_id === issue.department_id;
  const isStaff = currentUser.role === 'dept_staff' && issue.assigned_to_id === currentUser.id;
  const isSupervisor = currentUser.role === 'supervisor';

  // Chronological timeline order: UP to DOWN (Earliest submission at top, latest at bottom)
  const chronologicalHistory = [...(issue.status_history || [])].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 md:p-6 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150 transition-colors">
        
        {/* Modal Top Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-center justify-between shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-sm font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/80 border border-blue-200 dark:border-blue-800 px-2.5 py-1 rounded-md">
              {issue.issue_code}
            </span>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-md">
              {issue.category} Department
            </span>
            <PriorityBadge priority={issue.priority} />
            <StatusBadge status={issue.status} />
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">

          {/* Title & Location Banner */}
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2 leading-snug">
              {issue.title}
            </h2>
            <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-rose-500" />
                <strong>Building:</strong> {issue.building}
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span><strong>Floor:</strong> {issue.floor}</span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span><strong>Specific Location:</strong> <span className="text-slate-900 dark:text-white font-bold">{issue.room_number}</span></span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-500" />
                <strong>Impact:</strong> {issue.affected_count} {issue.affected_count === 1 ? 'person affected' : 'people affected'}
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-400" />
                {new Date(issue.created_at).toLocaleDateString()} {new Date(issue.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>

          {/* Actionable Resolution Notification Banner */}
          {issue.status === 'resolved' && (
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-400 dark:border-emerald-600 rounded-2xl p-6 text-emerald-900 dark:text-emerald-100 shadow-sm">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-bold text-sm text-emerald-950 dark:text-emerald-200 mb-1">
                    Problem Marked as Resolved by Technician
                  </h4>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300 mb-2 leading-relaxed">
                    <strong>Resolution Notes:</strong> {issue.resolution_notes || 'Technician completed repairs.'}
                  </p>
                  
                  {isReporterOrAffected && (
                    <div className="mt-3 pt-3 border-t border-emerald-200 dark:border-emerald-800">
                      <p className="text-xs font-bold text-emerald-950 dark:text-emerald-200 mb-2.5">
                        Please confirm whether the problem is fixed:
                      </p>
                      {!showReopenBox ? (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            onClick={() => handleResolutionFeedback(true)}
                            disabled={feedbackLoading}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center gap-1.5 ring-2 ring-emerald-500/30"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Yes, it's working properly (Close Issue)
                          </button>
                          <button
                            onClick={() => setShowReopenBox(true)}
                            disabled={feedbackLoading}
                            className="px-4 py-2 bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-400 dark:border-rose-600 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5"
                          >
                            <RotateCcw className="w-4 h-4" />
                            No, the problem still exists
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2.5 bg-white dark:bg-slate-900 p-3 rounded-xl border border-emerald-300 dark:border-emerald-700">
                          <label className="block text-xs font-bold text-rose-700 dark:text-rose-300">
                            Describe why the problem still persists:
                          </label>
                          <textarea
                            value={reopenReason}
                            onChange={(e) => setReopenReason(e.target.value)}
                            placeholder="e.g., Still no power, wire is still loose..."
                            rows={2}
                            className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-blue-500"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleResolutionFeedback(false)}
                              disabled={feedbackLoading || !reopenReason.trim()}
                              className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg transition-colors shadow-xs"
                            >
                              Submit Reopen Request
                            </button>
                            <button
                              onClick={() => setShowReopenBox(false)}
                              className="px-3 py-1.5 text-slate-600 dark:text-slate-400 text-xs font-semibold hover:underline"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Description & Photo */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={`${issue.photo_url ? 'md:col-span-2' : 'md:col-span-3'} space-y-3`}>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Detailed Issue Description
              </h4>
              <div className="bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-slate-800 dark:text-slate-200 text-xs leading-relaxed whitespace-pre-wrap">
                {issue.description}
              </div>

              {/* Assignment & Reporter Transparency Box */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs">
                  <span className="block text-[11px] text-slate-400 font-medium">Assigned Staff</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {issue.assigned_to_name || 'Unassigned (Awaiting Dept Head)'}
                  </span>
                </div>
                <div className="p-3 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs">
                  <span className="block text-[11px] text-slate-400 font-medium">Reporter (Privacy Protected)</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {issue.reporter_name}
                  </span>
                  {issue.reporter_identifier && (
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      ID: {issue.reporter_identifier}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Photo Attachment */}
            {issue.photo_url && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Attached Photograph
                </h4>
                <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 aspect-video flex items-center justify-center group relative">
                  <img 
                    src={issue.photo_url} 
                    alt="Issue attachment" 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  <a 
                    href={issue.photo_url} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="absolute inset-0 bg-slate-950/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1"
                  >
                    <ExternalLink className="w-4 h-4" /> Open Full Image
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Quick Action Toolbar with Bold Contrast Buttons */}
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Wrench className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Role Actions ({currentUser.role.replace('_', ' ').toUpperCase()}):
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {/* Dept Head Actions */}
              {isDeptHead && (
                <>
                  {onOpenAssign && (
                    <button
                      onClick={() => onOpenAssign(issue)}
                      className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs"
                    >
                      {issue.assigned_to_id ? 'Reassign Staff' : 'Assign Staff'}
                    </button>
                  )}
                  {onOpenTransfer && (
                    <button
                      onClick={() => onOpenTransfer(issue)}
                      className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs flex items-center gap-1"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      Transfer Department
                    </button>
                  )}
                  {onOpenMerge && (
                    <button
                      onClick={() => onOpenMerge(issue)}
                      className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs flex items-center gap-1"
                    >
                      <GitMerge className="w-3.5 h-3.5" />
                      Merge Duplicate
                    </button>
                  )}
                </>
              )}

              {/* Staff / Dept Head Status Update */}
              {(isDeptHead || isStaff) && onOpenStatusUpdate && (
                <button
                  onClick={() => onOpenStatusUpdate(issue)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                >
                  Update Status / Resolve
                </button>
              )}

              {/* Supervisor Actions */}
              {isSupervisor && (
                <>
                  <button
                    onClick={handleRequestSupervisorUpdate}
                    className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1 shadow-xs"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Request Official Progress Report
                  </button>
                  {onOpenEscalate && !issue.is_escalated && (
                    <button
                      onClick={() => onOpenEscalate(issue)}
                      className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1 shadow-xs"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Escalate Issue
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Prompt 1: Chronological Status Timeline (Up to Down: Start at Top, Flow Downwards) */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-5 bg-slate-50/50 dark:bg-slate-900/50">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Issue Progression Timeline (Chronological: Top to Bottom)
              </h4>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium">
                <ArrowDown className="w-3.5 h-3.5 text-blue-500" /> Progression Flow
              </span>
            </div>

            <div className="relative pl-8 space-y-5 before:absolute before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-blue-300 dark:before:bg-blue-700">
              {chronologicalHistory.map((hist, idx) => (
                <div key={hist.id} className="relative text-xs">
                  {/* Step Sequence Circle Node */}
                  <div className="absolute -left-8 top-0.5 w-6 h-6 rounded-full bg-blue-600 text-white font-bold text-[11px] flex items-center justify-center border-2 border-white dark:border-slate-900 shadow-xs">
                    {idx + 1}
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-2 font-medium">
                    <StatusBadge status={hist.new_status as any} size="sm" />
                    <span className="text-slate-700 dark:text-slate-300 font-bold">Updated by {hist.changed_by_name}</span>
                    <span className="text-slate-400 dark:text-slate-500 text-[11px]">
                      • {new Date(hist.created_at).toLocaleDateString()} at {new Date(hist.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {hist.comment && (
                    <p className="mt-1.5 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 leading-relaxed shadow-2xs">
                      {hist.comment}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Progress Comments Thread */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Communication & Updates Thread ({issue.comments.length})
            </h4>

            <div className="space-y-3 mb-4 max-h-60 overflow-y-auto pr-1">
              {issue.comments.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No comments or progress notes added yet.</p>
              ) : (
                issue.comments.map((comment) => (
                  <div 
                    key={comment.id} 
                    className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                      comment.is_internal 
                        ? 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200' 
                        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5 font-bold">
                        <span>{comment.user_name}</span>
                        <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          {comment.user_role}
                        </span>
                        {comment.is_internal && (
                          <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 font-bold">
                            Internal Note
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(comment.created_at).toLocaleDateString()} {new Date(comment.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p>{comment.content}</p>
                  </div>
                ))
              )}
            </div>

            {/* Comment Form */}
            <form onSubmit={handleAddComment} className="space-y-2.5">
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a progress update, question, or note..."
                rows={2}
                className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-blue-500"
              />
              <div className="flex items-center justify-between">
                {(isDeptHead || isStaff) && (
                  <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                      className="rounded text-blue-600"
                    />
                    <span>Internal technician note (hidden from students)</span>
                  </label>
                )}
                <button
                  type="submit"
                  disabled={submittingComment || !commentText.trim()}
                  className="ml-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50 shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" /> Post Comment
                </button>
              </div>
            </form>
          </div>

        </div>

        {/* Modal Bottom Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white dark:bg-slate-800 dark:hover:bg-slate-700 font-bold text-xs rounded-lg transition-colors shadow-xs"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
