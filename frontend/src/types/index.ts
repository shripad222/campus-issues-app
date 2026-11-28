export type UserRole = 'student' | 'faculty' | 'dept_head' | 'dept_staff' | 'supervisor';

export type AccountType = 'student' | 'faculty_employee' | 'dept_head' | 'dept_staff' | 'supervisor';

export type IssueStatus = 
  | 'submitted'
  | 'under_review'
  | 'assigned'
  | 'in_progress'
  | 'needs_information'
  | 'waiting_for_resources'
  | 'resolved'
  | 'closed'
  | 'rejected';

export type PriorityLevel = 'low' | 'medium' | 'high' | 'critical';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  account_type: AccountType;
  status: 'pending_verification' | 'active' | 'rejected' | 'suspended';
  identifier: string; // PRN / Roll No or Employee ID
  department_id?: number | null;
  designation?: string | null;
  phone?: string | null;
  created_at: string;
}

export interface Department {
  id: number;
  name: string;
  code: string;
  description?: string;
  head_id?: number;
}

export interface DepartmentWorkloadStats {
  department_id: number;
  department_name: string;
  department_code: string;
  in_progress_count: number;
  queue_count: number;
  resolved_recently_count: number;
  workload_level: 'Low' | 'Moderate' | 'High' | 'Severe';
  estimated_wait_time: string;
  active_staff_count: number;
  event_notice?: string | null;
}

export interface IssueComment {
  id: number;
  issue_id: number;
  user_id: number;
  user_name: string;
  user_role: string;
  comment_type: 'progress' | 'info_request' | 'info_response' | 'general' | 'escalation';
  content: string;
  is_internal: boolean;
  created_at: string;
}

export interface IssueStatusHistory {
  id: number;
  old_status?: string | null;
  new_status: string;
  changed_by_name: string;
  comment?: string | null;
  created_at: string;
}

export interface IssueSummary {
  id: number;
  issue_code: string;
  title: string;
  category: 'Electrical' | 'Network / IT';
  department_id: number;
  department_name: string;
  description: string;
  building: string;
  floor: string;
  room_number: string;
  priority: PriorityLevel;
  status: IssueStatus;
  affected_count: number;
  photo_url?: string | null;
  is_escalated: boolean;
  created_at: string;
  updated_at: string;
  is_affected_by_user: boolean;
  is_reporter_current_user: boolean;
  assigned_to_id?: number | null;
  assigned_to_name?: string | null;
}

export interface IssueDetail extends IssueSummary {
  reporter_name?: string | null;
  reporter_id_masked?: string | null;
  reporter_identifier?: string | null;
  assigned_to_id?: number | null;
  assigned_to_name?: string | null;
  rejection_reason?: string | null;
  resolution_notes?: string | null;
  escalation_notes?: string | null;
  comments: IssueComment[];
  status_history: IssueStatusHistory[];
}

export interface AppNotification {
  id: number;
  issue_id?: number | null;
  title: string;
  message: string;
  notification_type: 'status_change' | 'assignment' | 'info_required' | 'resolution_confirmation' | 'escalation';
  action_type: 'confirm_resolution' | 'none';
  is_read: boolean;
  created_at: string;
}

export interface SupervisorOverview {
  total_issues: number;
  pending_issues: number;
  in_progress_issues: number;
  resolved_issues: number;
  critical_issues: number;
  delayed_issues_count: number;
  department_workloads: DepartmentWorkloadStats[];
  priority_distribution: Record<string, number>;
  category_distribution: Record<string, number>;
  delayed_issues: IssueSummary[];
}
