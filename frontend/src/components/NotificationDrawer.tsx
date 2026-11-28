import React, { useState } from 'react';
import { AppNotification } from '../types';
import { api } from '../services/api';
import { 
  X, Bell, CheckCircle2, RotateCcw, AlertTriangle, 
  Clock, ShieldAlert, CheckCheck, Trash2, ExternalLink 
} from 'lucide-react';

interface NotificationDrawerProps {
  notifications: AppNotification[];
  isOpen: boolean;
  onClose: () => void;
  onRefreshNotifications: () => void;
  onSelectIssue: (issueId: number) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  notifications,
  isOpen,
  onClose,
  onRefreshNotifications,
  onSelectIssue
}) => {
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [filterMode, setFilterMode] = useState<'unread' | 'all'>('unread');

  if (!isOpen) return null;

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      onRefreshNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm("Are you sure you want to clear all notifications?")) return;
    try {
      await api.clearAllNotifications();
      onRefreshNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteOne = async (id: number) => {
    try {
      await api.deleteNotification(id);
      onRefreshNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolutionAction = async (notif: AppNotification, confirmed: boolean) => {
    if (!notif.issue_id) return;

    let reopenReason = '';
    if (!confirmed) {
      const promptRes = window.prompt("Please state why the problem still exists:");
      if (!promptRes || !promptRes.trim()) return;
      reopenReason = promptRes.trim();
    }

    setActionLoading(notif.id);
    try {
      await api.submitFeedback(notif.issue_id, confirmed, reopenReason || undefined);
      await api.markNotificationRead(notif.id);
      onRefreshNotifications();
      alert(confirmed ? "Issue confirmed working and closed. Thank you!" : "Reopen request sent to department.");
    } catch (err: any) {
      alert(err.message || 'Action failed');
    } finally {
      setActionLoading(null);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;
  const displayedNotifications = filterMode === 'unread' 
    ? notifications.filter(n => !n.is_read)
    : notifications;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800 animate-in slide-in-from-right duration-200">
        
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Notifications</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200">
                  {unreadCount} new
                </span>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              {notifications.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 font-bold flex items-center gap-1 p-1 hover:bg-rose-50 dark:hover:bg-rose-950/60 rounded"
                  title="Clear all notifications"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear All
                </button>
              )}
              <button 
                onClick={onClose} 
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Filter Tabs & Quick Action */}
          <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setFilterMode('unread')}
                className={`px-3 py-1 rounded-lg font-bold transition-colors ${
                  filterMode === 'unread'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                Unread ({unreadCount})
              </button>
              <button
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1 rounded-lg font-bold transition-colors ${
                  filterMode === 'all'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                All History ({notifications.length})
              </button>
            </div>

            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-[11px] text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-bold flex items-center gap-1"
                title="Mark all as read"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark read
              </button>
            )}
          </div>
        </div>

        {/* Drawer List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 p-2">
          {displayedNotifications.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="font-bold text-slate-700 dark:text-slate-300">
                {filterMode === 'unread' ? "All caught up! No unread notifications." : "No notifications recorded."}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {filterMode === 'unread' && notifications.length > 0
                  ? "Switch to 'All History' to review past notifications."
                  : "New status alerts and resolution confirmation prompts will appear here."}
              </p>
            </div>
          ) : (
            displayedNotifications.map((n) => {
              const isActionable = n.action_type === 'confirm_resolution';

              return (
                <div 
                  key={n.id}
                  className={`p-4 rounded-xl transition-colors relative group ${
                    n.is_read 
                      ? 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60' 
                      : 'bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 hover:bg-blue-50 dark:hover:bg-blue-950/60'
                  }`}
                >
                  {/* Delete / Dismiss Single Notification */}
                  <button
                    onClick={() => handleDeleteOne(n.id)}
                    className="absolute top-3 right-3 text-slate-400 hover:text-rose-500 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Dismiss notification"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-start justify-between gap-2 mb-1 pr-6">
                    <h4 className={`text-xs ${n.is_read ? 'font-semibold text-slate-800 dark:text-slate-200' : 'font-bold text-blue-950 dark:text-blue-200'}`}>
                      {n.title}
                    </h4>
                    <span className="text-[10px] text-slate-500 shrink-0 font-medium">
                      {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
                    {n.message}
                  </p>

                  {/* Actionable buttons if resolution confirmation notification */}
                  {isActionable && (
                    <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border-2 border-emerald-400 dark:border-emerald-600 mb-2.5 shadow-xs">
                      <p className="text-[11px] font-bold text-emerald-950 dark:text-emerald-200 mb-2">
                        Did this solve the issue?
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => handleResolutionAction(n, true)}
                          disabled={actionLoading === n.id}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Yes, it's working
                        </button>
                        <button
                          onClick={() => handleResolutionAction(n, false)}
                          disabled={actionLoading === n.id}
                          className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-100 rounded-lg text-xs font-bold flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          No, problem exists
                        </button>
                      </div>
                    </div>
                  )}

                  {n.issue_id && (
                    <button
                      onClick={() => {
                        onClose();
                        onSelectIssue(n.issue_id!);
                      }}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-bold inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" /> View Issue Tracker
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

      </div>
    </div>
  );
};
