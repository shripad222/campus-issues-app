import { 
  User, Department, DepartmentWorkloadStats, IssueSummary, 
  IssueDetail, IssueComment, AppNotification, SupervisorOverview 
} from '../types';

const API_BASE = '/api';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let errMsg = 'An unexpected error occurred';
    try {
      const errData = await res.json();
      errMsg = errData.detail || errData.message || JSON.stringify(errData);
    } catch {
      errMsg = res.statusText || `${res.status} Error`;
    }
    throw new Error(errMsg);
  }
  return res.json();
}

export const api = {
  // Auth
  async login(email: string, password: string): Promise<{ access_token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse(res);
  },

  async register(data: {
    name: string;
    email: string;
    password: string;
    account_type: string;
    identifier: string;
    department_id?: number | null;
    designation?: string | null;
    phone?: string | null;
    require_approval?: boolean;
  }): Promise<{ access_token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse(res);
  },

  async demoApproveAccount(target: { user_id?: number; identifier?: string; email?: string }): Promise<{ access_token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/demo-approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(target)
    });
    return handleResponse(res);
  },

  async getPendingUsers(): Promise<Array<{
    id: number;
    name: string;
    email: string;
    role: string;
    account_type: string;
    identifier: string;
    status: string;
    created_at: string;
    designation?: string;
  }>> {
    const res = await fetch(`${API_BASE}/supervisor/pending-users`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async approveUser(userId: number): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/supervisor/approve-user/${userId}`, {
      method: 'POST',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async rejectUser(userId: number): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/supervisor/reject-user/${userId}`, {
      method: 'POST',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async getMe(): Promise<User> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async switchUser(email: string): Promise<{ access_token: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/switch-user`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    return handleResponse(res);
  },

  async getRegisteredUsers(): Promise<Array<{ id: number; name: string; email: string; role: string; identifier: string }>> {
    const res = await fetch(`${API_BASE}/auth/registered-users`);
    return handleResponse(res);
  },

  async getVerifiedRecords(): Promise<Array<{ identifier: string; name: string; record_type: string; department?: string }>> {
    const res = await fetch(`${API_BASE}/auth/verified-records`);
    return handleResponse(res);
  },

  // Issues
  async getIssues(params?: {
    category?: string;
    building?: string;
    status?: string;
    priority?: string;
    scope?: string;
    search?: string;
  }): Promise<IssueSummary[]> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v && v !== 'All') query.append(k, v);
      });
    }
    const res = await fetch(`${API_BASE}/issues?${query.toString()}`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async getIssueDetail(id: number): Promise<IssueDetail> {
    const res = await fetch(`${API_BASE}/issues/${id}`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async createIssue(data: {
    title: string;
    category: string;
    description: string;
    building: string;
    floor: string;
    room_number: string;
    photo_url?: string | null;
  }): Promise<IssueSummary> {
    const res = await fetch(`${API_BASE}/issues`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify(data)
    });
    return handleResponse(res);
  },

  async uploadPhoto(file: File): Promise<{ photo_url: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/issues/upload-photo`, {
      method: 'POST',
      headers: { ...getAuthHeader() },
      body: formData
    });
    return handleResponse(res);
  },

  async markAffected(id: number): Promise<{ message: string; affected_count: number }> {
    const res = await fetch(`${API_BASE}/issues/${id}/affected`, {
      method: 'POST',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async unmarkAffected(id: number): Promise<{ message: string; affected_count: number }> {
    const res = await fetch(`${API_BASE}/issues/${id}/affected`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async assignIssue(id: number, assigned_to_id: number, priority?: string, notes?: string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/issues/${id}/assign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ assigned_to_id, priority, notes })
    });
    return handleResponse(res);
  },

  async updateStatus(id: number, status: string, comment?: string, rejection_reason?: string, resolution_notes?: string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/issues/${id}/status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ status, comment, rejection_reason, resolution_notes })
    });
    return handleResponse(res);
  },

  async submitFeedback(id: number, confirmed_working: boolean, reopen_reason?: string): Promise<{ message: string; status: string }> {
    const res = await fetch(`${API_BASE}/issues/${id}/feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ confirmed_working, reopen_reason })
    });
    return handleResponse(res);
  },

  async transferIssue(id: number, target_department_id: number, reason: string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/issues/${id}/transfer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ target_department_id, reason })
    });
    return handleResponse(res);
  },

  async mergeIssues(primary_issue_id: number, duplicate_issue_id: number, reason: string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/issues/merge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ primary_issue_id, duplicate_issue_id, reason })
    });
    return handleResponse(res);
  },

  async escalateIssue(id: number, reason: string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/issues/${id}/escalate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ reason })
    });
    return handleResponse(res);
  },

  async addComment(id: number, content: string, comment_type: string = 'progress', is_internal: boolean = false): Promise<IssueComment> {
    const res = await fetch(`${API_BASE}/issues/${id}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ content, comment_type, is_internal })
    });
    return handleResponse(res);
  },

  // Departments
  async getDepartments(): Promise<Department[]> {
    const res = await fetch(`${API_BASE}/departments`);
    return handleResponse(res);
  },

  async getDepartmentStaff(deptId: number): Promise<User[]> {
    const res = await fetch(`${API_BASE}/departments/${deptId}/staff`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async getDepartmentWorkloads(): Promise<DepartmentWorkloadStats[]> {
    const res = await fetch(`${API_BASE}/departments/workload/all`);
    return handleResponse(res);
  },

  // Supervisor
  async getSupervisorOverview(): Promise<SupervisorOverview> {
    const res = await fetch(`${API_BASE}/supervisor/overview`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async requestProgressUpdate(issueId: number): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/supervisor/request-update/${issueId}`, {
      method: 'POST',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  // Notifications
  async getNotifications(): Promise<AppNotification[]> {
    const res = await fetch(`${API_BASE}/notifications`, {
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async markNotificationRead(id: number): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/notifications/${id}/read`, {
      method: 'POST',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async markAllNotificationsRead(): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/notifications/read-all`, {
      method: 'POST',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async clearAllNotifications(): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/notifications/clear-all`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  },

  async deleteNotification(id: number): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/notifications/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() }
    });
    return handleResponse(res);
  }
};
