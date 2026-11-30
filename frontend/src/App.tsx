import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { api } from './services/api';
import { IssueDetail, IssueSummary, AppNotification } from './types';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ReporterDashboard } from './pages/ReporterDashboard';
import { SupervisorDashboard } from './pages/SupervisorDashboard';
import { DeptHeadDashboard } from './pages/DeptHeadDashboard';
import { DeptStaffDashboard } from './pages/DeptStaffDashboard';
import { BrowseIssuesPage } from './pages/BrowseIssuesPage';
import { ReportIssueModal } from './components/ReportIssueModal';
import { IssueDetailModal } from './components/IssueDetailModal';
import { AssignModal } from './components/AssignModal';
import { StatusUpdateModal } from './components/StatusUpdateModal';
import { TransferModal } from './components/TransferModal';
import { MergeModal } from './components/MergeModal';
import { EscalateModal } from './components/EscalateModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import { LayoutDashboard, Globe, Plus, Bell } from 'lucide-react';

export const AppContent: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  
  // Modals state
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [selectedIssueId, setSelectedIssueId] = useState<number | null>(null);
  const [assignIssue, setAssignIssue] = useState<IssueDetail | null>(null);
  const [statusIssue, setStatusIssue] = useState<IssueDetail | null>(null);
  const [transferIssue, setTransferIssue] = useState<IssueDetail | null>(null);
  const [mergeIssue, setMergeIssue] = useState<IssueDetail | null>(null);
  const [escalateIssue, setEscalateIssue] = useState<IssueDetail | null>(null);
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  
  // Notifications state
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const data = await api.getNotifications();
      setNotifications(data);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000); // 15s refresh
    return () => clearInterval(interval);
  }, [user, refreshKey]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-xs text-slate-500 font-medium">Initializing Campus Portal...</p>
        </div>
      </div>
    );
  }

  // Unauthenticated view
  if (!user) {
    if (authView === 'register') {
      return <RegisterPage onNavigateToLogin={() => setAuthView('login')} />;
    }
    return <LoginPage onNavigateToRegister={() => setAuthView('register')} />;
  }

  const triggerRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  const handleEscalateFromSupervisor = async (issueId: number) => {
    try {
      const full = await api.getIssueDetail(issueId);
      setEscalateIssue(full);
    } catch (err: any) {
      alert(err.message || "Failed to load issue");
    }
  };

  const renderMainContent = () => {
    if (currentTab === 'browse') {
      return (
        <BrowseIssuesPage
          key={`browse-${user.id}-${refreshKey}`}
          currentUser={user}
          onSelectIssue={(id) => setSelectedIssueId(id)}
          onOpenReportModal={() => setReportModalOpen(true)}
        />
      );
    }

    switch (user.role) {
      case 'student':
      case 'faculty':
        return (
          <ReporterDashboard
            key={`reporter-${user.id}-${refreshKey}`}
            currentUser={user}
            onOpenReportModal={() => setReportModalOpen(true)}
            onSelectIssue={(id) => setSelectedIssueId(id)}
            currentTab={currentTab}
          />
        );
      case 'dept_head':
        return (
          <DeptHeadDashboard
            key={`depthead-${user.id}-${refreshKey}`}
            currentUser={user}
            currentTab={currentTab}
            onSelectIssue={(id) => setSelectedIssueId(id)}
            onOpenAssign={(issue) => setAssignIssue(issue)}
            onOpenTransfer={(issue) => setTransferIssue(issue)}
            onOpenMerge={(issue) => setMergeIssue(issue)}
          />
        );
      case 'dept_staff':
        return (
          <DeptStaffDashboard
            key={`deptstaff-${user.id}-${refreshKey}`}
            currentUser={user}
            currentTab={currentTab}
            onSelectIssue={(id) => setSelectedIssueId(id)}
            onOpenStatusUpdate={(issue) => setStatusIssue(issue)}
          />
        );
      case 'supervisor':
        return (
          <SupervisorDashboard
            key={`supervisor-${user.id}-${refreshKey}`}
            currentUser={user}
            currentTab={currentTab}
            onSelectIssue={(id) => setSelectedIssueId(id)}
            onOpenEscalate={handleEscalateFromSupervisor}
          />
        );
      default:
        return (
          <ReporterDashboard
            key={`default-${user.id}-${refreshKey}`}
            currentUser={user}
            onOpenReportModal={() => setReportModalOpen(true)}
            onSelectIssue={(id) => setSelectedIssueId(id)}
            currentTab={currentTab}
            notifications={notifications}
            onRefreshNotifications={fetchNotifications}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      {/* Top Navigation */}
      <Navbar
        notifications={notifications}
        onOpenNotifications={() => setNotificationDrawerOpen(true)}
        onOpenReportModal={() => setReportModalOpen(true)}
      />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Left Sidebar */}
        <Sidebar
          role={user.role}
          currentTab={currentTab}
          onSelectTab={(tab) => setCurrentTab(tab)}
          onOpenReportModal={() => setReportModalOpen(true)}
        />

        {/* Main Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto pb-24 lg:pb-8">
          {renderMainContent()}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Visible on mobile screens) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-3 py-1.5 flex items-center justify-around shadow-lg">
        <button
          onClick={() => setCurrentTab('dashboard')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl text-xs font-bold transition-all ${
            currentTab === 'dashboard'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[10px]">Dashboard</span>
        </button>

        {/* Center Report Action Button */}
        {(user.role === 'student' || user.role === 'faculty') ? (
          <button
            onClick={() => setReportModalOpen(true)}
            className="flex flex-col items-center justify-center -mt-5 w-12 h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/30 ring-4 ring-white dark:ring-slate-950 transition-all active:scale-95"
            title="Report New Issue"
          >
            <Plus className="w-6 h-6" />
          </button>
        ) : null}

        <button
          onClick={() => setCurrentTab('browse')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl text-xs font-bold transition-all ${
            currentTab === 'browse'
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Globe className="w-5 h-5" />
          <span className="text-[10px]">Browse</span>
        </button>

        <button
          onClick={() => setNotificationDrawerOpen(true)}
          className="relative flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-all"
        >
          <Bell className="w-5 h-5" />
          <span className="text-[10px]">Alerts</span>
          {notifications.filter(n => !n.is_read).length > 0 && (
            <span className="absolute top-1 right-2.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
          )}
        </button>
      </nav>

      {/* Modals */}
      {reportModalOpen && (
        <ReportIssueModal
          onClose={() => setReportModalOpen(false)}
          onSuccess={(newIssue) => {
            setReportModalOpen(false);
            triggerRefresh();
            setSelectedIssueId(newIssue.id);
          }}
        />
      )}

      {selectedIssueId && (
        <IssueDetailModal
          issueId={selectedIssueId}
          currentUser={user}
          onClose={() => {
            setSelectedIssueId(null);
            triggerRefresh();
            fetchNotifications();
          }}
          onRefreshList={() => {
            triggerRefresh();
            fetchNotifications();
          }}
          onOpenAssign={(issue) => setAssignIssue(issue)}
          onOpenStatusUpdate={(issue) => setStatusIssue(issue)}
          onOpenTransfer={(issue) => setTransferIssue(issue)}
          onOpenMerge={(issue) => setMergeIssue(issue)}
          onOpenEscalate={(issue) => setEscalateIssue(issue)}
        />
      )}

      {assignIssue && (
        <AssignModal
          issue={assignIssue}
          onClose={() => setAssignIssue(null)}
          onSuccess={() => {
            setAssignIssue(null);
            triggerRefresh();
            if (selectedIssueId) setSelectedIssueId(selectedIssueId);
          }}
        />
      )}

      {statusIssue && (
        <StatusUpdateModal
          issue={statusIssue}
          onClose={() => setStatusIssue(null)}
          onSuccess={() => {
            setStatusIssue(null);
            triggerRefresh();
            if (selectedIssueId) setSelectedIssueId(selectedIssueId);
          }}
        />
      )}

      {transferIssue && (
        <TransferModal
          issue={transferIssue}
          onClose={() => setTransferIssue(null)}
          onSuccess={() => {
            setTransferIssue(null);
            triggerRefresh();
            if (selectedIssueId) setSelectedIssueId(selectedIssueId);
          }}
        />
      )}

      {mergeIssue && (
        <MergeModal
          primaryIssue={mergeIssue}
          onClose={() => setMergeIssue(null)}
          onSuccess={() => {
            setMergeIssue(null);
            triggerRefresh();
            if (selectedIssueId) setSelectedIssueId(selectedIssueId);
          }}
        />
      )}

      {escalateIssue && (
        <EscalateModal
          issue={escalateIssue}
          onClose={() => setEscalateIssue(null)}
          onSuccess={() => {
            setEscalateIssue(null);
            triggerRefresh();
            if (selectedIssueId) setSelectedIssueId(selectedIssueId);
          }}
        />
      )}

      <NotificationDrawer
        notifications={notifications}
        isOpen={notificationDrawerOpen}
        onClose={() => setNotificationDrawerOpen(false)}
        onRefreshNotifications={fetchNotifications}
        onSelectIssue={(id) => setSelectedIssueId(id)}
      />
    </div>
  );
};

export default function App() {
  return <AppContent />;
}
