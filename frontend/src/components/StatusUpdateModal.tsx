import React, { useState } from 'react';
import { IssueDetail, IssueStatus } from '../types';
import { api } from '../services/api';
import { X, Wrench, CheckCircle2, AlertCircle, Package, XCircle } from 'lucide-react';

interface StatusUpdateModalProps {
  issue: IssueDetail;
  onClose: () => void;
  onSuccess: () => void;
}

export const StatusUpdateModal: React.FC<StatusUpdateModalProps> = ({ issue, onClose, onSuccess }) => {
  const [status, setStatus] = useState<IssueStatus>(
    issue.status === 'assigned' ? 'in_progress' : issue.status
  );
  const [comment, setComment] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (status === 'rejected' && !rejectionReason.trim()) {
      setErrorMsg('A mandatory rejection reason is required to reject an issue.');
      return;
    }

    if (status === 'resolved' && !resolutionNotes.trim()) {
      setErrorMsg('Mandatory resolution notes are required to explain the fix.');
      return;
    }

    setSubmitting(true);
    try {
      await api.updateStatus(
        issue.id,
        status,
        comment.trim() || undefined,
        rejectionReason.trim() || undefined,
        resolutionNotes.trim() || undefined
      );
      onSuccess();
    } catch (err: any) {
      setErrorMsg(err.message || 'Status update failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border-2 border-slate-200 dark:border-slate-800 max-w-lg w-full overflow-hidden transition-colors">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Update Issue Status</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-0.5">Issue:</span>
            <p className="text-xs font-bold text-slate-900 dark:text-white">{issue.issue_code} - {issue.title}</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Select New Status *
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as IssueStatus)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-blue-500"
            >
              <option value="in_progress">In Progress (Work started on site)</option>
              <option value="needs_information">Needs Information (Awaiting reporter details)</option>
              <option value="waiting_for_resources">Waiting for Resources (Spare parts/tools)</option>
              <option value="resolved">Resolved (Technician fix complete)</option>
              <option value="rejected">Rejected (Invalid or out-of-scope)</option>
              <option value="closed">Closed (Issue completed & verified)</option>
            </select>
          </div>

          {/* Conditional resolution notes */}
          {status === 'resolved' && (
            <div>
              <label className="block text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase mb-1">
                Resolution Notes (Mandatory) *
              </label>
              <textarea
                required
                rows={3}
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="Explain the solution applied (e.g., Replaced circuit breaker, balanced load, verified Wi-Fi AP transmission)..."
                className="w-full text-xs p-2.5 rounded-xl border-2 border-emerald-400 dark:border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/40 text-slate-900 dark:text-white focus:outline-emerald-500"
              />
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-1 block">
                Reporters will be notified and asked to confirm whether the fix is working properly.
              </span>
            </div>
          )}

          {/* Conditional rejection reason */}
          {status === 'rejected' && (
            <div>
              <label className="block text-xs font-bold text-rose-800 dark:text-rose-300 uppercase mb-1">
                Rejection Reason (Mandatory) *
              </label>
              <textarea
                required
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="State the justification for rejection (e.g., Duplicate report, private student hardware, invalid campus block)..."
                className="w-full text-xs p-2.5 rounded-xl border-2 border-rose-400 dark:border-rose-600 bg-rose-50/40 dark:bg-rose-950/40 text-slate-900 dark:text-white focus:outline-rose-500"
              />
            </div>
          )}

          {/* Status comment for general updates */}
          {status !== 'resolved' && status !== 'rejected' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
                Status Notes / Progress Comment
              </label>
              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="e.g., Technician arrived on site; ordering fiber optic patch cable..."
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-blue-500"
              />
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition-all disabled:opacity-50"
            >
              {submitting ? 'Updating...' : 'Save Status Update'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
