import React, { useState } from 'react';
import { IssueDetail } from '../types';
import { api } from '../services/api';
import { X, ShieldAlert } from 'lucide-react';

interface EscalateModalProps {
  issue: IssueDetail;
  onClose: () => void;
  onSuccess: () => void;
}

export const EscalateModal: React.FC<EscalateModalProps> = ({ issue, onClose, onSuccess }) => {
  const [reason, setReason] = useState('Critical safety hazard or extended delay impacting campus operations.');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;

    setSubmitting(true);
    try {
      await api.escalateIssue(issue.id, reason.trim());
      onSuccess();
    } catch (err: any) {
      alert(err.message || 'Escalation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border-2 border-rose-300 dark:border-rose-800 max-w-md w-full overflow-hidden transition-colors">
        <div className="px-5 py-4 border-b border-rose-100 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            <h3 className="font-bold text-sm text-rose-900 dark:text-rose-200">Escalate Issue Priority</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-rose-400 hover:text-rose-600 dark:hover:text-rose-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="text-slate-400 dark:text-slate-500 block mb-0.5 font-medium">Target Issue:</span>
            <span className="font-bold text-slate-900 dark:text-white">{issue.issue_code} - {issue.title}</span>
            <span className="block text-slate-500 dark:text-slate-400 mt-1">Location: {issue.building}, {issue.room_number}</span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Escalation Reason *
            </label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Unresolved after 48h, exam room affected, safety hazard..."
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-rose-500"
            />
          </div>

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
              disabled={submitting || !reason.trim()}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md transition-all disabled:opacity-50"
            >
              {submitting ? 'Escalating...' : 'Confirm Escalation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
