import React from 'react';
import { IssueStatus } from '../types';
import { 
  Clock, CheckCircle2, AlertCircle, UserCheck, Wrench, 
  HelpCircle, Package, XCircle 
} from 'lucide-react';

interface StatusBadgeProps {
  status: IssueStatus;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs font-medium';

  const config: Record<IssueStatus, { label: string; bg: string; text: string; border: string; icon: any }> = {
    submitted: {
      label: 'Submitted',
      bg: 'bg-blue-50 dark:bg-blue-950/60',
      text: 'text-blue-700 dark:text-blue-300',
      border: 'border-blue-200 dark:border-blue-800',
      icon: Clock
    },
    under_review: {
      label: 'Under Review',
      bg: 'bg-indigo-50 dark:bg-indigo-950/60',
      text: 'text-indigo-700 dark:text-indigo-300',
      border: 'border-indigo-200 dark:border-indigo-800',
      icon: HelpCircle
    },
    assigned: {
      label: 'Assigned',
      bg: 'bg-purple-50 dark:bg-purple-950/60',
      text: 'text-purple-700 dark:text-purple-300',
      border: 'border-purple-200 dark:border-purple-800',
      icon: UserCheck
    },
    in_progress: {
      label: 'In Progress',
      bg: 'bg-amber-50 dark:bg-amber-950/60',
      text: 'text-amber-700 dark:text-amber-300',
      border: 'border-amber-200 dark:border-amber-800',
      icon: Wrench
    },
    needs_information: {
      label: 'Needs Info',
      bg: 'bg-orange-50 dark:bg-orange-950/60',
      text: 'text-orange-700 dark:text-orange-300',
      border: 'border-orange-200 dark:border-orange-800',
      icon: AlertCircle
    },
    waiting_for_resources: {
      label: 'Waiting for Parts',
      bg: 'bg-stone-100 dark:bg-stone-900',
      text: 'text-stone-700 dark:text-stone-300',
      border: 'border-stone-300 dark:border-stone-700',
      icon: Package
    },
    resolved: {
      label: 'Resolved',
      bg: 'bg-emerald-50 dark:bg-emerald-950/60',
      text: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-200 dark:border-emerald-800',
      icon: CheckCircle2
    },
    closed: {
      label: 'Closed',
      bg: 'bg-slate-100 dark:bg-slate-800',
      text: 'text-slate-600 dark:text-slate-400',
      border: 'border-slate-300 dark:border-slate-700',
      icon: CheckCircle2
    },
    rejected: {
      label: 'Rejected',
      bg: 'bg-rose-50 dark:bg-rose-950/60',
      text: 'text-rose-700 dark:text-rose-300',
      border: 'border-rose-200 dark:border-rose-800',
      icon: XCircle
    }
  };

  const item = config[status] || config.submitted;
  const Icon = item.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border ${item.bg} ${item.text} ${item.border} ${sizeClasses}`}>
      <Icon className="w-3.5 h-3.5" />
      <span>{item.label}</span>
    </span>
  );
};
