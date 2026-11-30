import React, { useState, useEffect } from 'react';
import { IssueDetail, User } from '../types';
import { api } from '../services/api';
import { X, UserCheck, AlertTriangle } from 'lucide-react';

interface AssignModalProps {
  issue: IssueDetail;
  onClose: () => void;
  onSuccess: () => void;
}

export const AssignModal: React.FC<AssignModalProps> = ({ issue, onClose, onSuccess }) => {
  const [staffList, setStaffList] = useState<User[]>([]);
  const [staffWorkload, setStaffWorkload] = useState<Record<number, number>>({});
  const [selectedStaffId, setSelectedStaffId] = useState<number | ''>('');
  const [priority, setPriority] = useState<string>(issue.priority);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingStaff, setLoadingStaff] = useState(true);

  useEffect(() => {
    async function fetchStaff() {
      try {
        const [staff, deptIssues] = await Promise.all([
          api.getDepartmentStaff(issue.department_id),
          api.getIssues({ department_id: issue.department_id })
        ]);
        setStaffList(staff);

        const counts: Record<number, number> = {};
        staff.forEach(s => {
          counts[s.id] = deptIssues.filter(i => i.assigned_to_id === s.id && !['resolved', 'closed', 'rejected'].includes(i.status)).length;
        });
        setStaffWorkload(counts);

        if (staff.length > 0) {
          setSelectedStaffId(issue.assigned_to_id || staff[0].id);
        }
      } catch (err) {
        console.error("Failed to load staff:", err);
      } finally {
        setLoadingStaff(false);
      }
    }
    fetchStaff();
  }, [issue]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaffId) return;

    setSubmitting(true);
    try {
      await api.assignIssue(issue.id, Number(selectedStaffId), priority, notes);
      onSuccess();
    } catch (err: any) {
      alert(err.message || 'Assignment failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border-2 border-slate-200 dark:border-slate-800 max-w-md w-full overflow-hidden transition-colors">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Assign Staff Member</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-0.5">Target Issue:</span>
            <p className="text-xs font-bold text-slate-900 dark:text-white">{issue.issue_code} - {issue.title}</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Select Department Staff *
            </label>
            {loadingStaff ? (
              <p className="text-xs text-slate-400">Loading department staff...</p>
            ) : staffList.length === 0 ? (
              <p className="text-xs text-rose-500 font-medium">No staff members configured in this department.</p>
            ) : (
              <select
                value={selectedStaffId}
                onChange={(e) => setSelectedStaffId(Number(e.target.value))}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-blue-500"
              >
                {staffList.map((s) => {
                  const count = staffWorkload[s.id] ?? 0;
                  return (
                    <option key={s.id} value={s.id}>
                      {s.name} — {count} active issue{count === 1 ? '' : 's'} assigned ({s.designation || 'Staff'} • {s.identifier})
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Priority Adjustment
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-blue-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical (Emergency)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">
              Assignment Instructions / Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Bring replacement 16A MCB or test with spectrum analyzer..."
              rows={2}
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
              disabled={submitting || !selectedStaffId}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md transition-all disabled:opacity-50"
            >
              {submitting ? 'Assigning...' : 'Confirm Assignment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
