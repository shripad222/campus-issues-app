import React, { useState, useEffect } from 'react';
import { IssueDetail, IssueSummary } from '../types';
import { api } from '../services/api';
import { X, GitMerge, AlertTriangle } from 'lucide-react';

interface MergeModalProps {
  primaryIssue: IssueDetail;
  onClose: () => void;
  onSuccess: () => void;
}

export const MergeModal: React.FC<MergeModalProps> = ({ primaryIssue, onClose, onSuccess }) => {
  const [candidates, setCandidates] = useState<IssueSummary[]>([]);
  const [selectedDuplicateId, setSelectedDuplicateId] = useState<number | ''>('');
  const [reason, setReason] = useState('Duplicate problem report regarding the same root campus incident.');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function fetchCandidates() {
      try {
        const issues = await api.getIssues({ 
          category: primaryIssue.category,
          status: 'submitted' 
        });
        const filtered = issues.filter(i => i.id !== primaryIssue.id && i.status !== 'closed');
        setCandidates(filtered);
        if (filtered.length > 0) {
          setSelectedDuplicateId(filtered[0].id);
        }
      } catch (err) {
        console.error("Failed to load candidate issues:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchCandidates();
  }, [primaryIssue]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDuplicateId || !reason.trim()) return;

    setSubmitting(true);
    try {
      await api.mergeIssues(primaryIssue.id, Number(selectedDuplicateId), reason.trim());
      onSuccess();
    } catch (err: any) {
      alert(err.message || 'Merge failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border-2 border-slate-200 dark:border-slate-800 max-w-lg w-full overflow-hidden transition-colors">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GitMerge className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Merge Duplicate Report</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-slate-50 dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
            <span className="text-slate-500 dark:text-slate-400 block mb-0.5 font-medium">Primary Issue (Target):</span>
            <span className="font-bold text-slate-900 dark:text-white">{primaryIssue.issue_code} - {primaryIssue.title}</span>
            <span className="block text-[11px] text-purple-700 dark:text-purple-300 font-semibold mt-1">
              Affected users from duplicate will be transferred to this issue.
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Select Duplicate Issue to Merge *
            </label>
            {loading ? (
              <p className="text-xs text-slate-400">Loading issues...</p>
            ) : candidates.length === 0 ? (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-xl text-xs text-amber-800 dark:text-amber-200 font-medium">
                No active candidate duplicate reports found in this department.
              </div>
            ) : (
              <select
                value={selectedDuplicateId}
                onChange={(e) => setSelectedDuplicateId(Number(e.target.value))}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-blue-500"
              >
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.issue_code} ({c.building}, {c.room_number}) - {c.title.substring(0, 45)}...
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Consolidation Justification *
            </label>
            <textarea
              required
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Both reports represent the same switch port failure on 1st Floor..."
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-blue-500"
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
              disabled={submitting || !selectedDuplicateId}
              className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-md transition-all disabled:opacity-50"
            >
              {submitting ? 'Merging...' : 'Confirm Consolidation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
