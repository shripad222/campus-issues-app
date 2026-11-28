import React, { useState } from 'react';
import { api } from '../services/api';
import { IssueSummary, DepartmentWorkloadStats } from '../types';
import { WorkloadWidget } from './WorkloadWidget';
import { 
  X, Upload, Zap, Wifi, AlertTriangle, Building, MapPin, 
  CheckCircle2, ArrowRight, Clock, Activity, Users 
} from 'lucide-react';

interface ReportIssueModalProps {
  onClose: () => void;
  onSuccess: (newIssue: IssueSummary) => void;
}

const BUILDINGS = [
  'Block A',
  'Block B',
  'Block C',
  'Block D',
  'Admin Block',
  'Library Building',
  'Main Auditorium',
  'Sports Complex'
];

const FLOORS = [
  'Ground Floor',
  '1st Floor',
  '2nd Floor',
  '3rd Floor',
  '4th Floor'
];

export const ReportIssueModal: React.FC<ReportIssueModalProps> = ({ onClose, onSuccess }) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'Electrical' | 'Network / IT'>('Electrical');
  const [building, setBuilding] = useState(BUILDINGS[0]);
  const [floor, setFloor] = useState(FLOORS[0]);
  const [roomNumber, setRoomNumber] = useState('');
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Post-submission state: Display department workload AFTER submitting!
  const [submittedIssue, setSubmittedIssue] = useState<IssueSummary | null>(null);
  const [deptWorkload, setDeptWorkload] = useState<DepartmentWorkloadStats | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!title.trim() || !roomNumber.trim() || !description.trim()) {
      setErrorMsg('Please complete all required fields (Title, Room/Area, Description).');
      return;
    }

    setSubmitting(true);
    try {
      let photo_url: string | undefined = undefined;
      if (selectedFile) {
        const uploadRes = await api.uploadPhoto(selectedFile);
        photo_url = uploadRes.photo_url;
      }

      const newIssue = await api.createIssue({
        title: title.trim(),
        category,
        building,
        floor,
        room_number: roomNumber.trim(),
        description: description.trim(),
        photo_url
      });

      // Fetch live workload for this department to show directly after submitting
      try {
        const workloads = await api.getDepartmentWorkloads();
        const matched = workloads.find(w => w.department_name === category);
        if (matched) setDeptWorkload(matched);
      } catch (err) {
        console.error("Failed to fetch post-submit workload:", err);
      }

      setSubmittedIssue(newIssue);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit report. Please check your connection.');
    } finally {
      setSubmitting(false);
    }
  };

  // If submitted, show the Post-Submission Screen featuring Department Workload Transparency!
  if (submittedIssue) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border-2 border-emerald-400 dark:border-emerald-600 max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          
          <div className="p-6 text-center border-b border-slate-100 dark:border-slate-800 bg-emerald-50/70 dark:bg-emerald-950/40">
            <div className="w-14 h-14 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-md ring-4 ring-emerald-200 dark:ring-emerald-900">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Issue Report Submitted Successfully!
            </h3>
            <span className="inline-block font-mono text-sm font-bold text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-950/80 px-3 py-1 rounded-md mt-2 border border-blue-200 dark:border-blue-800">
              {submittedIssue.issue_code}
            </span>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 font-medium">
              "{submittedIssue.title}" has been received and routed directly to the {submittedIssue.category} Department Head.
            </p>
          </div>

          {/* Department Workload Transparency Box specifically shown after submitting */}
          <div className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Department Workload Status & What to Expect
              </h4>
            </div>

            {deptWorkload ? (
              <div className="bg-slate-50 dark:bg-slate-800/80 rounded-xl p-4 border border-slate-200 dark:border-slate-700 space-y-3">
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                  {deptWorkload.in_progress_count > 0 && deptWorkload.queue_count > 0 ? (
                    <>
                      The <strong>{deptWorkload.department_name} Department</strong> is actively working on{' '}
                      <span className="font-bold text-blue-600 dark:text-blue-400">{deptWorkload.in_progress_count} allocated issue{deptWorkload.in_progress_count === 1 ? '' : 's'}</span>, with{' '}
                      <span className="font-bold text-amber-600 dark:text-amber-400">{deptWorkload.queue_count} ticket{deptWorkload.queue_count === 1 ? '' : 's'}</span> in queue.
                    </>
                  ) : deptWorkload.in_progress_count > 0 ? (
                    <>
                      The <strong>{deptWorkload.department_name} Department</strong> is actively servicing{' '}
                      <span className="font-bold text-blue-600 dark:text-blue-400">{deptWorkload.in_progress_count} repair{deptWorkload.in_progress_count === 1 ? '' : 's'}</span> with queue backlogs cleared.
                    </>
                  ) : (
                    <>
                      The <strong>{deptWorkload.department_name} Department</strong> is triaging{' '}
                      <span className="font-bold text-amber-600 dark:text-amber-400">{deptWorkload.queue_count} incoming ticket{deptWorkload.queue_count === 1 ? '' : 's'}</span> and preparing technician dispatch.
                    </>
                  )}
                </p>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="block font-bold text-slate-800 dark:text-white">{deptWorkload.in_progress_count}</span>
                    <span className="text-[10px] text-slate-500">In Progress</span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="block font-bold text-slate-800 dark:text-white">{deptWorkload.queue_count}</span>
                    <span className="text-[10px] text-slate-500">Queue Ahead</span>
                  </div>
                  <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                    <span className="block font-bold text-slate-800 dark:text-white">{deptWorkload.workload_level}</span>
                    <span className="text-[10px] text-slate-500">Workload</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 pt-1">
                  <Clock className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span>Estimated Response Time: <strong className="text-slate-900 dark:text-white">{deptWorkload.estimated_wait_time}</strong></span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Department workload is low; technician assignment is pending.</p>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => onSuccess(submittedIssue)}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
              >
                <span>View Full Issue Tracker</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl transition-colors"
              >
                Done
              </button>
            </div>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden transition-all duration-200">
        
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/80 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">Report a Campus Issue</h2>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">Automated triage directly to maintenance staff.</p>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Category selection */}
          <div>
            <label className="block text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Select Issue Category *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setCategory('Electrical')}
                className={`p-3 sm:p-4 rounded-xl border-2 text-left transition-all flex items-center gap-3 ${
                  category === 'Electrical'
                    ? 'border-amber-500 bg-amber-500/10 dark:bg-amber-500/15 text-amber-900 dark:text-amber-300 font-bold shadow-xs ring-1 ring-amber-500/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800/80'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Zap className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    Electrical Department
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-normal leading-tight block mt-0.5">
                    Fans, lights, wiring, power, AC
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setCategory('Network / IT')}
                className={`p-3 sm:p-4 rounded-xl border-2 text-left transition-all flex items-center gap-3 ${
                  category === 'Network / IT'
                    ? 'border-blue-600 bg-blue-600/10 dark:bg-blue-600/15 text-blue-900 dark:text-blue-300 font-bold shadow-xs ring-1 ring-blue-600/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800/80'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Wifi className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    Network / IT Department
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-normal leading-tight block mt-0.5">
                    Wi-Fi, Ethernet, lab PCs, servers
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Issue Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Ceiling fan regulator sparking or Wi-Fi dropped in Lab 102"
              className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-blue-500"
            />
          </div>

          {/* Location details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Building / Block *
              </label>
              <select
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-blue-500"
              >
                {BUILDINGS.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Floor *
              </label>
              <select
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-blue-500"
              >
                {FLOORS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Room / Specific Area *
              </label>
              <input
                type="text"
                required
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                placeholder="e.g., Room 204 or Staircase 2"
                className="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-blue-500"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Detailed Description *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the problem clearly. If there are sparks, exposed wiring, or safety risks, please highlight them..."
              className="w-full text-xs p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-blue-500"
            />
          </div>

          {/* Photo Upload */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Upload Photograph (Optional)
            </label>
            <div className="flex items-center gap-4">
              <label className="cursor-pointer border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-400 p-3.5 rounded-xl flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 hover:bg-blue-50/50 transition-colors">
                <Upload className="w-4 h-4 text-slate-500" />
                <span>{selectedFile ? selectedFile.name : 'Choose JPG/PNG file...'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {previewUrl && (
                <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                  <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl(null);
                    }}
                    className="absolute top-0 right-0 bg-red-600 text-white rounded-bl p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Footer Submit */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Department workload will be confirmed immediately upon submission.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Issue Report'}
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
