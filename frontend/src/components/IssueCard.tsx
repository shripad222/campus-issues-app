import React, { useState } from 'react';
import { IssueSummary } from '../types';
import { StatusBadge } from './StatusBadge';
import { PriorityBadge } from './PriorityBadge';
import { 
  MapPin, Users, Zap, Wifi, ArrowRight, ShieldCheck, 
  MessageSquare, UserPlus, Check
} from 'lucide-react';

interface IssueCardProps {
  issue: IssueSummary;
  onViewDetails: (issueId: number) => void;
  onToggleAffected?: (issueId: number, isCurrentlyAffected: boolean) => Promise<void>;
}

export const IssueCard: React.FC<IssueCardProps> = ({ issue, onViewDetails, onToggleAffected }) => {
  const [affectedCount, setAffectedCount] = useState(issue.affected_count);
  const [isAffected, setIsAffected] = useState(issue.is_affected_by_user);
  const [loadingAction, setLoadingAction] = useState(false);

  const isElec = issue.category === 'Electrical';
  const CategoryIcon = isElec ? Zap : Wifi;
  const categoryColor = isElec 
    ? 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700' 
    : 'text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700';

  const handleAffectedClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onToggleAffected || loadingAction) return;

    setLoadingAction(true);
    try {
      await onToggleAffected(issue.id, isAffected);
      setIsAffected(!isAffected);
      setAffectedCount(prev => isAffected ? Math.max(1, prev - 1) : prev + 1);
    } catch (err: any) {
      alert(err.message || 'Action failed');
    } finally {
      setLoadingAction(false);
    }
  };

  const isClosedOrRejected = issue.status === 'closed' || issue.status === 'rejected';

  return (
    <div 
      onClick={() => onViewDetails(issue.id)}
      className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 shadow-sm hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between overflow-hidden group"
    >
      <div className="p-5">
        {/* Header: ID, Category & Badges */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${categoryColor}`}>
              <CategoryIcon className="w-3.5 h-3.5" />
              {issue.category}
            </span>
            <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
              {issue.issue_code}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <PriorityBadge priority={issue.priority} size="sm" />
            <StatusBadge status={issue.status} size="sm" />
          </div>
        </div>

        {/* Title */}
        <h3 className="font-bold text-slate-900 dark:text-white text-base mb-1.5 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-1">
          {issue.title}
        </h3>

        {/* Location info */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-3 font-semibold">
          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
          <span>{issue.building}</span>
          <span className="text-slate-300 dark:text-slate-600">•</span>
          <span>{issue.floor}</span>
          <span className="text-slate-300 dark:text-slate-600">•</span>
          <span className="text-slate-800 dark:text-slate-200 font-bold">{issue.room_number}</span>
        </div>

        {/* Description snippet */}
        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed mb-4">
          {issue.description}
        </p>

        {/* Photo indicator if available */}
        {issue.photo_url && (
          <div className="mb-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded-md">
              📷 Photo attached
            </span>
          </div>
        )}
      </div>

      {/* Footer: Affected count & Vibrant "I'm Affected Too" Button */}
      <div className="px-5 py-3.5 bg-slate-50/90 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        {/* Affected count pill */}
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
          <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-bold text-xs ring-1 ring-blue-300 dark:ring-blue-700">
            {affectedCount}
          </div>
          <span>
            {affectedCount === 1 ? 'person affected' : 'people affected'}
          </span>
        </div>

        {/* Interactive "I'm Affected Too" button with vibrant, non-blending colors */}
        <div className="flex items-center gap-2">
          {!isClosedOrRejected && (
            <button
              onClick={handleAffectedClick}
              disabled={loadingAction}
              title={isAffected ? "Click to remove your association" : "Click to indicate you are also experiencing this problem"}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-xs ${
                isAffected
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700 ring-2 ring-emerald-500/40'
                  : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 border-2 border-amber-500 dark:border-amber-400 font-bold'
              }`}
            >
              {isAffected ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Affected Too</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>I'm Affected Too</span>
                </>
              )}
            </button>
          )}

          <button 
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails(issue.id);
            }}
            className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white transition-all shadow-2xs"
            title="View Details"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
