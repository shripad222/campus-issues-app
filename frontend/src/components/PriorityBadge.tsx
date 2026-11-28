import React from 'react';
import { PriorityLevel } from '../types';
import { AlertTriangle, Flame, Shield, ArrowDown } from 'lucide-react';

interface PriorityBadgeProps {
  priority: PriorityLevel;
  size?: 'sm' | 'md';
}

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority, size = 'md' }) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs font-semibold';

  const config: Record<PriorityLevel, { label: string; bg: string; text: string; border: string; icon: any; pulse?: boolean }> = {
    low: {
      label: 'Low',
      bg: 'bg-slate-100 dark:bg-slate-800',
      text: 'text-slate-600 dark:text-slate-400',
      border: 'border-slate-200 dark:border-slate-700',
      icon: ArrowDown
    },
    medium: {
      label: 'Medium',
      bg: 'bg-blue-50 dark:bg-blue-950/60',
      text: 'text-blue-700 dark:text-blue-300',
      border: 'border-blue-200 dark:border-blue-800',
      icon: Shield
    },
    high: {
      label: 'High',
      bg: 'bg-amber-50 dark:bg-amber-950/60',
      text: 'text-amber-800 dark:text-amber-300',
      border: 'border-amber-300 dark:border-amber-700',
      icon: AlertTriangle
    },
    critical: {
      label: 'CRITICAL',
      bg: 'bg-red-100 dark:bg-red-950/70',
      text: 'text-red-700 dark:text-red-300',
      border: 'border-red-400 dark:border-red-700',
      icon: Flame,
      pulse: true
    }
  };

  const item = config[priority] || config.medium;
  const Icon = item.icon;

  return (
    <span className={`inline-flex items-center gap-1 rounded-md border tracking-wide uppercase ${item.bg} ${item.text} ${item.border} ${sizeClasses} ${item.pulse ? 'animate-pulse font-bold' : ''}`}>
      <Icon className="w-3.5 h-3.5" />
      <span>{item.label}</span>
    </span>
  );
};
