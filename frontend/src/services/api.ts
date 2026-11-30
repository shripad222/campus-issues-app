import { 
  User, Department, DepartmentWorkloadStats, IssueSummary, 
  IssueDetail, IssueComment, AppNotification, SupervisorOverview, PriorityLevel, IssueStatus 
} from '../types';
import { supabase } from './supabase';

function mapUser(u: any): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    account_type: u.role,
    status: u.is_approved ? 'active' : 'pending_verification',
    identifier: u.identifier,
    department_id: u.department_id || null,
    designation: u.designation || null,
    phone: u.phone || null,
    created_at: u.created_at || new Date().toISOString()
  };
}

export const api = {
  // Auth
  async login(emailOrIdentifier: string, _password: string): Promise<{ access_token: string; user: User }> {
    const input = emailOrIdentifier.trim().toLowerCase();
    
    const { data: users, error } = await supabase
      .from('users')
      .select('*')
      .or(`email.ilike.${input},identifier.ilike.${input}`)
      .limit(1);

    if (error || !users || users.length === 0) {
      throw new Error('Invalid credentials. Check email, PRN, or Employee ID.');
    }

    const u = users[0];
    if (!u.is_approved) {
      throw new Error('Your institutional account is pending administrative verification by the Dean.');
    }

    const user = mapUser(u);
    const token = `supabase-token-${u.id}-${Date.now()}`;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));

    return { access_token: token, user };
  },

  async switchUser(email: string): Promise<{ access_token: string; user: User }> {
    return this.login(email, 'password123');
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
    const isApproved = !data.require_approval;

    const { data: newUser, error } = await supabase
      .from('users')
      .insert([{
        name: data.name,
        email: data.email.toLowerCase(),
        identifier: data.identifier,
        role: data.account_type,
        hashed_password: 'hashed_password_placeholder',
        department_id: data.department_id || null,
        designation: data.designation || null,
        phone: data.phone || null,
        is_active: true,
        is_approved: isApproved
      }])
      .select()
      .single();

    if (error) {
      throw new Error(error.message || 'Registration failed. Email or ID might already be registered.');
    }

    const user = mapUser(newUser);
    const token = `supabase-token-${user.id}-${Date.now()}`;
    if (isApproved) {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
    }

    return { access_token: token, user };
  },

  async demoApproveAccount(target: { user_id?: number; identifier?: string; email?: string }): Promise<{ access_token: string; user: User }> {
    let query = supabase.from('users').update({ is_approved: true });
    if (target.user_id) query = query.eq('id', target.user_id);
    else if (target.email) query = query.eq('email', target.email);

    const { data, error } = await query.select().single();
    if (error) throw new Error(error.message);

    const user = mapUser(data);
    const token = `supabase-token-${user.id}-${Date.now()}`;
    return { access_token: token, user };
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
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('is_approved', false)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []).map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      account_type: u.role,
      identifier: u.identifier,
      status: 'pending_approval',
      created_at: u.created_at,
      designation: u.designation
    }));
  },

  async approveUser(userId: number): Promise<{ message: string }> {
    const { error } = await supabase
      .from('users')
      .update({ is_approved: true })
      .eq('id', userId);
    if (error) throw new Error(error.message);
    return { message: 'User approved successfully' };
  },

  async rejectUser(userId: number): Promise<{ message: string }> {
    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', userId);
    if (error) throw new Error(error.message);
    return { message: 'User registration rejected' };
  },

  async getVerifiedRecords(): Promise<any[]> {
    return [];
  },

  async getMe(): Promise<User> {
    const raw = localStorage.getItem('user');
    if (!raw) throw new Error('Not authenticated');
    return JSON.parse(raw);
  },

  // Issues CRUD & Filters
  async getIssues(params?: {
    scope?: string;
    category?: string;
    status?: string;
    priority?: string;
    department_id?: number;
    building?: string;
    search?: string;
  }): Promise<IssueSummary[]> {
    let query = supabase.from('issues').select('*').order('created_at', { ascending: false });

    const rawUser = localStorage.getItem('user');
    const currentUser: User | null = rawUser ? JSON.parse(rawUser) : null;

    if ((params?.scope === 'my_reports' || params?.scope === 'my_reported') && currentUser) {
      query = query.eq('reporter_id', currentUser.id);
    } else if (params?.scope === 'department' && currentUser?.department_id) {
      query = query.eq('department_id', currentUser.department_id);
    } else if (params?.scope === 'assigned_to_me' && currentUser) {
      query = query.eq('assigned_to_id', currentUser.id);
    }

    if (params?.category && params.category !== 'All') {
      query = query.eq('category', params.category);
    }

    const { data: issuesData, error } = await query;
    if (error) throw new Error(error.message);

    let myVotedIssueIds = new Set<number>();
    if (currentUser) {
      const { data: votes } = await supabase
        .from('issue_affected_users')
        .select('issue_id')
        .eq('user_id', currentUser.id);
      if (votes) {
        myVotedIssueIds = new Set(votes.map(v => v.issue_id));
      }
    }

    return (issuesData || []).map(iss => ({
      id: iss.id,
      issue_code: iss.issue_code,
      title: iss.title,
      description: iss.description,
      category: iss.category as 'Electrical' | 'Network / IT',
      department_id: iss.department_id || (iss.category === 'Electrical' ? 1 : 2),
      department_name: iss.category === 'Electrical' ? 'Electrical Maintenance' : 'Network / IT Infrastructure',
      building: iss.building,
      floor: iss.floor,
      room_number: iss.room_number,
      status: iss.status as IssueStatus,
      priority: iss.priority as PriorityLevel,
      affected_count: iss.affected_count,
      photo_url: iss.photo_url,
      is_escalated: iss.priority === 'critical',
      created_at: iss.created_at,
      updated_at: iss.updated_at || iss.created_at,
      assigned_to_id: iss.assigned_to_id,
      assigned_to_name: null,
      is_affected_by_user: myVotedIssueIds.has(iss.id),
      is_reporter_current_user: iss.reporter_id === currentUser?.id
    }));
  },

  async getIssueDetail(id: number): Promise<IssueDetail> {
    const { data: iss, error } = await supabase
      .from('issues')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !iss) throw new Error('Issue not found');

    const rawUser = localStorage.getItem('user');
    const currentUser: User | null = rawUser ? JSON.parse(rawUser) : null;

    const [votesRes, updatesRes, deptRes, staffRes, reporterRes] = await Promise.all([
      currentUser ? supabase.from('issue_affected_users').select('id').eq('issue_id', id).eq('user_id', currentUser.id) : { data: [] },
      supabase.from('issue_updates').select('*, users(name)').eq('issue_id', id).order('created_at', { ascending: true }),
      iss.department_id ? supabase.from('departments').select('name').eq('id', iss.department_id).single() : { data: null },
      iss.assigned_to_id ? supabase.from('users').select('name').eq('id', iss.assigned_to_id).single() : { data: null },
      iss.reporter_id ? supabase.from('users').select('name, identifier, email, phone').eq('id', iss.reporter_id).single() : { data: null }
    ]);

    const is_affected_by_user = Boolean(votesRes.data && votesRes.data.length > 0);

    const reporterData = reporterRes.data;
    const isDeptAuthority = Boolean(
      currentUser && (
        (currentUser.role === 'dept_head' && currentUser.department_id === iss.department_id) ||
        (currentUser.role === 'dept_staff' && (currentUser.department_id === iss.department_id || iss.assigned_to_id === currentUser.id)) ||
        currentUser.role === 'supervisor' ||
        currentUser.id === iss.reporter_id
      )
    );

    const reporterName = isDeptAuthority && reporterData?.name 
      ? reporterData.name 
      : 'Campus Member';

    const reporterIdentifier = isDeptAuthority && reporterData?.identifier
      ? `${reporterData.identifier}${reporterData.email ? ` • ${reporterData.email}` : ''}${reporterData.phone ? ` • Tel: ${reporterData.phone}` : ''}`
      : 'ID Protected';

    return {
      id: iss.id,
      issue_code: iss.issue_code,
      title: iss.title,
      description: iss.description,
      category: iss.category as 'Electrical' | 'Network / IT',
      department_id: iss.department_id || 1,
      department_name: deptRes.data?.name || iss.category,
      building: iss.building,
      floor: iss.floor,
      room_number: iss.room_number,
      status: iss.status as IssueStatus,
      priority: iss.priority as PriorityLevel,
      affected_count: iss.affected_count,
      created_at: iss.created_at,
      updated_at: iss.updated_at || iss.created_at,
      photo_url: iss.photo_url,
      is_escalated: iss.priority === 'critical',
      is_affected_by_user,
      is_reporter_current_user: iss.reporter_id === currentUser?.id,
      assigned_to_id: iss.assigned_to_id,
      assigned_to_name: staffRes.data?.name || null,
      reporter_name: reporterName,
      reporter_id_masked: isDeptAuthority ? null : '20****98',
      reporter_identifier: reporterIdentifier,
      resolution_notes: iss.resolution_notes,
      status_history: [],
      comments: (updatesRes.data || []).map(u => ({
        id: u.id,
        issue_id: u.issue_id,
        user_id: u.author_id,
        user_name: (u as any).users?.name || 'Staff Member',
        user_role: 'staff',
        comment_type: (u.update_type as any) || 'progress',
        content: u.message,
        is_internal: false,
        created_at: u.created_at
      }))
    };
  },

  async createIssue(data: {
    title: string;
    category: string;
    building: string;
    floor: string;
    room_number: string;
    description: string;
    photo_url?: string;
  }): Promise<IssueDetail> {
    const rawUser = localStorage.getItem('user');
    const currentUser: User = rawUser ? JSON.parse(rawUser) : { id: 1, name: 'Student' };

    const deptId = data.category === 'Electrical' ? 1 : 2;
    const prefix = data.category === 'Electrical' ? 'ISS-ELEC' : 'ISS-NET';
    const randNum = Math.floor(100 + Math.random() * 900);
    const code = `${prefix}-2026-${randNum}`;

    // Get guaranteed next primary key id to prevent issues_pkey conflicts
    const { data: maxRows } = await supabase
      .from('issues')
      .select('id')
      .order('id', { ascending: false })
      .limit(1);
    const nextId = (maxRows && maxRows.length > 0 ? maxRows[0].id : 0) + 1;

    const { data: newIss, error } = await supabase
      .from('issues')
      .insert([{
        id: nextId,
        issue_code: code,
        title: data.title,
        description: data.description,
        category: data.category,
        building: data.building,
        floor: data.floor,
        room_number: data.room_number,
        status: 'submitted',
        priority: 'medium',
        affected_count: 1,
        reporter_id: currentUser.id,
        department_id: deptId,
        photo_url: data.photo_url || null
      }])
      .select()
      .single();

    if (error) {
      // Fallback: Retry with automatic sequence if explicit id failed
      const { data: retryIss, error: retryErr } = await supabase
        .from('issues')
        .insert([{
          issue_code: `${prefix}-2026-${randNum + 1}`,
          title: data.title,
          description: data.description,
          category: data.category,
          building: data.building,
          floor: data.floor,
          room_number: data.room_number,
          status: 'submitted',
          priority: 'medium',
          affected_count: 1,
          reporter_id: currentUser.id,
          department_id: deptId,
          photo_url: data.photo_url || null
        }])
        .select()
        .single();

      if (retryErr) throw new Error(retryErr.message);
      return this.getIssueDetail(retryIss.id);
    }

    return this.getIssueDetail(newIss.id);
  },

  async markAffected(id: number): Promise<{ affected_count: number; priority: string; is_affected_by_user: boolean }> {
    const rawUser = localStorage.getItem('user');
    const currentUser: User = rawUser ? JSON.parse(rawUser) : { id: 1 };

    await supabase.from('issue_affected_users').insert([{ issue_id: id, user_id: currentUser.id }]);

    const { count } = await supabase.from('issue_affected_users').select('*', { count: 'exact', head: true }).eq('issue_id', id);
    const totalCount = Math.max(1, count || 1);
    const priority = totalCount >= 10 ? 'critical' : totalCount >= 4 ? 'high' : 'medium';

    await supabase.from('issues').update({ affected_count: totalCount, priority }).eq('id', id);
    return { affected_count: totalCount, priority, is_affected_by_user: true };
  },

  async unmarkAffected(id: number): Promise<{ affected_count: number; priority: string; is_affected_by_user: boolean }> {
    const rawUser = localStorage.getItem('user');
    const currentUser: User = rawUser ? JSON.parse(rawUser) : { id: 1 };

    await supabase.from('issue_affected_users').delete().eq('issue_id', id).eq('user_id', currentUser.id);

    const { count } = await supabase.from('issue_affected_users').select('*', { count: 'exact', head: true }).eq('issue_id', id);
    const totalCount = Math.max(1, count || 1);
    const priority = totalCount >= 10 ? 'critical' : totalCount >= 4 ? 'high' : 'medium';

    await supabase.from('issues').update({ affected_count: totalCount, priority }).eq('id', id);
    return { affected_count: totalCount, priority, is_affected_by_user: false };
  },

  async uploadPhoto(file: File): Promise<{ photo_url: string }> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (!result) {
          resolve({ photo_url: '' });
          return;
        }

        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            const maxDim = 1200;
            let width = img.width;
            let height = img.height;

            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
              resolve({ photo_url: dataUrl });
            } else {
              resolve({ photo_url: result });
            }
          } catch (canvasErr) {
            resolve({ photo_url: result });
          }
        };
        img.onerror = () => {
          resolve({ photo_url: result });
        };
        img.src = result;
      };
      reader.onerror = () => {
        resolve({ photo_url: '' });
      };
      reader.readAsDataURL(file);
    });
  },

  async createNotification(
    recipient_id: number,
    issue_id: number,
    title: string,
    message: string,
    type: 'status_change' | 'assignment' | 'info_required' | 'resolution_confirmation' | 'escalation'
  ): Promise<void> {
    try {
      await supabase.from('notifications').insert([{
        recipient_id,
        issue_id,
        title,
        message,
        type,
        is_read: false
      }]);
    } catch (err) {
      console.error("Failed to create notification:", err);
    }
  },

  async assignIssue(id: number, assigned_to_id: number, priority?: string, notes?: string): Promise<{ message: string }> {
    const updates: any = { assigned_to_id, status: 'assigned' };
    if (priority) updates.priority = priority;

    const { error } = await supabase.from('issues').update(updates).eq('id', id);
    if (error) throw new Error(error.message);

    const rawUser = localStorage.getItem('user');
    const u = rawUser ? JSON.parse(rawUser) : { id: 1, name: 'Department Head' };
    await supabase.from('issue_updates').insert([{
      issue_id: id,
      author_id: u.id,
      update_type: 'assignment',
      message: notes ? `Assigned to technician. Notes: ${notes}` : `Assigned to technician by ${u.name}.`
    }]);

    // Dispatch notifications to reporter and assigned technician
    const { data: iss } = await supabase.from('issues').select('issue_code, title, reporter_id').eq('id', id).single();
    const { data: staff } = await supabase.from('users').select('name').eq('id', assigned_to_id).single();

    if (iss) {
      // 1. Notify reporter
      await this.createNotification(
        iss.reporter_id,
        id,
        'Technician Assigned to Your Issue',
        `Your reported issue #${iss.issue_code} ("${iss.title}") has been assigned to ${staff?.name || 'a department technician'}. Work will begin shortly.`,
        'assignment'
      );

      // 2. Notify assigned technician
      await this.createNotification(
        assigned_to_id,
        id,
        'New Ticket Assigned to You',
        `Department Head assigned ticket #${iss.issue_code} ("${iss.title}") to you. Priority: ${priority || 'medium'}.`,
        'assignment'
      );
    }

    return { message: 'Issue successfully assigned to technician.' };
  },

  async updateStatus(id: number, status: string, comment?: string, rejection_reason?: string, resolution_notes?: string): Promise<{ message: string }> {
    const updates: any = { status };
    if (resolution_notes) updates.resolution_notes = resolution_notes;

    const { error } = await supabase.from('issues').update(updates).eq('id', id);
    if (error) throw new Error(error.message);

    const rawUser = localStorage.getItem('user');
    const u = rawUser ? JSON.parse(rawUser) : { id: 1, name: 'Resolver' };
    const updateMsg = comment || resolution_notes || rejection_reason || `Status updated to ${status}`;

    await supabase.from('issue_updates').insert([{
      issue_id: id,
      author_id: u.id,
      update_type: 'status_change',
      message: updateMsg
    }]);

    // Dispatch notification to reporter
    const { data: iss } = await supabase.from('issues').select('issue_code, title, reporter_id').eq('id', id).single();
    if (iss && iss.reporter_id !== u.id) {
      if (status === 'resolved') {
        await this.createNotification(
          iss.reporter_id,
          id,
          'Review Requested: Fix Completed',
          `${u.name} (Resolver) marked #${iss.issue_code} as Resolved: "${resolution_notes || 'Work completed on site'}". Please verify equipment and confirm if the issue is solved.`,
          'resolution_confirmation'
        );
      } else if (status === 'needs_information') {
        await this.createNotification(
          iss.reporter_id,
          id,
          'Resolver Requesting Information',
          `${u.name} is contacting you regarding #${iss.issue_code}: "${comment || 'Please provide additional location or fault details so work can proceed.'}"`,
          'info_required'
        );
      } else if (status === 'in_progress') {
        await this.createNotification(
          iss.reporter_id,
          id,
          'Technician Active On Site',
          `${u.name} started active repairs on #${iss.issue_code} ("${iss.title}").`,
          'status_change'
        );
      } else if (status === 'waiting_for_resources') {
        await this.createNotification(
          iss.reporter_id,
          id,
          'Waiting for Replacement Parts',
          `Repairs on #${iss.issue_code} are paused for parts/tools requisition: "${comment || 'Requisition pending'}"`,
          'status_change'
        );
      }
    }

    return { message: 'Status updated successfully' };
  },

  async submitFeedback(id: number, confirmed_working: boolean, reopen_reason?: string): Promise<{ message: string; status: string }> {
    const status = confirmed_working ? 'closed' : 'in_progress';
    await supabase.from('issues').update({ status }).eq('id', id);

    const rawUser = localStorage.getItem('user');
    const u = rawUser ? JSON.parse(rawUser) : { id: 1 };

    if (reopen_reason) {
      await supabase.from('issue_updates').insert([{
        issue_id: id,
        author_id: u.id,
        update_type: 'comment',
        message: `Reporter feedback: ${reopen_reason}`
      }]);
    }

    // Mark any review/feedback notifications for this user on this issue as read
    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('recipient_id', u.id)
        .eq('issue_id', id);
    } catch (e) {
      console.error(e);
    }

    return { message: 'Feedback recorded', status };
  },

  async transferIssue(id: number, target_department_id: number, reason: string): Promise<{ message: string }> {
    const category = target_department_id === 1 ? 'Electrical' : 'Network / IT';
    await supabase.from('issues').update({ department_id: target_department_id, category, status: 'submitted' }).eq('id', id);

    const rawUser = localStorage.getItem('user');
    const u = rawUser ? JSON.parse(rawUser) : { id: 1 };
    await supabase.from('issue_updates').insert([{
      issue_id: id,
      author_id: u.id,
      update_type: 'transfer',
      message: `Transferred to ${category}. Reason: ${reason}`
    }]);
    return { message: 'Issue transferred successfully' };
  },

  async mergeIssues(primary_issue_id: number, duplicate_issue_id: number, reason: string): Promise<{ message: string }> {
    await supabase.from('issues').update({ status: 'closed', primary_issue_id }).eq('id', duplicate_issue_id);

    const rawUser = localStorage.getItem('user');
    const u = rawUser ? JSON.parse(rawUser) : { id: 1 };
    await supabase.from('issue_updates').insert([{
      issue_id: primary_issue_id,
      author_id: u.id,
      update_type: 'comment',
      message: `Consolidated with duplicate ticket #${duplicate_issue_id}. Reason: ${reason}`
    }]);
    return { message: 'Issues consolidated' };
  },

  async escalateIssue(id: number, reason: string): Promise<{ message: string }> {
    await supabase.from('issues').update({ priority: 'critical' }).eq('id', id);

    const rawUser = localStorage.getItem('user');
    const u = rawUser ? JSON.parse(rawUser) : { id: 1 };
    await supabase.from('issue_updates').insert([{
      issue_id: id,
      author_id: u.id,
      update_type: 'escalation',
      message: `Supervisor Escalation: ${reason}`
    }]);
    return { message: 'Issue escalated to Critical priority.' };
  },

  async addComment(id: number, content: string, comment_type: string = 'progress', is_internal: boolean = false): Promise<IssueComment> {
    const rawUser = localStorage.getItem('user');
    const u = rawUser ? JSON.parse(rawUser) : { id: 1, name: 'Staff', role: 'dept_staff' };

    const { data, error } = await supabase.from('issue_updates').insert([{
      issue_id: id,
      author_id: u.id,
      update_type: comment_type,
      message: content
    }]).select().single();

    if (error) throw new Error(error.message);

    // Dispatch notification to recipient
    if (!is_internal) {
      const { data: iss } = await supabase.from('issues').select('issue_code, title, reporter_id, assigned_to_id').eq('id', id).single();
      if (iss) {
        if (u.id !== iss.reporter_id) {
          // Resolver or Head contacting student/reporter
          const isInfoReq = comment_type === 'info_request' || comment_type === 'info_required';
          await this.createNotification(
            iss.reporter_id,
            id,
            isInfoReq ? 'Resolver Requesting Information' : `New Message from Resolver on #${iss.issue_code}`,
            `${u.name}: "${content}"`,
            isInfoReq ? 'info_required' : 'status_change'
          );
        } else if (iss.assigned_to_id && u.id === iss.reporter_id) {
          // Student/reporter replied to assigned resolver
          // 1. Mark any pending information request notifications for this issue as read
          try {
            await supabase
              .from('notifications')
              .update({ is_read: true })
              .eq('recipient_id', u.id)
              .eq('issue_id', id);
          } catch (e) {
            console.error(e);
          }

          // 2. If issue was waiting for reporter info, advance status back to in_progress
          const { data: currentIssue } = await supabase.from('issues').select('status').eq('id', id).single();
          if (currentIssue?.status === 'needs_information') {
            await supabase.from('issues').update({ status: 'in_progress' }).eq('id', id);
          }

          // 3. Dispatch reply notification to technician
          await this.createNotification(
            iss.assigned_to_id,
            id,
            `Reporter Replied on #${iss.issue_code}`,
            `${u.name} (Reporter): "${content}"`,
            'status_change'
          );
        }
      }
    }

    return {
      id: data.id,
      issue_id: data.issue_id,
      user_id: data.author_id,
      user_name: u.name,
      user_role: u.role || 'staff',
      content: data.message,
      comment_type: 'progress',
      is_internal: is_internal,
      created_at: data.created_at
    };
  },

  // Departments & Workloads
  async getDepartments(): Promise<Department[]> {
    const { data } = await supabase.from('departments').select('*');
    return data || [];
  },

  async getDepartmentStaff(deptId: number): Promise<User[]> {
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('department_id', deptId)
      .eq('role', 'dept_staff')
      .order('id', { ascending: true });
    return (data || []).map(mapUser);
  },

  async getDepartmentWorkloads(): Promise<DepartmentWorkloadStats[]> {
    const { data: issues } = await supabase.from('issues').select('category, status');
    const all = issues || [];

    const elecActive = all.filter(i => i.category === 'Electrical' && ['assigned', 'in_progress'].includes(i.status)).length;
    const elecQueue = all.filter(i => i.category === 'Electrical' && i.status === 'submitted').length;

    const netActive = all.filter(i => i.category === 'Network / IT' && ['assigned', 'in_progress'].includes(i.status)).length;
    const netQueue = all.filter(i => i.category === 'Network / IT' && i.status === 'submitted').length;

    return [
      {
        department_id: 1,
        department_name: 'Electrical Maintenance',
        department_code: 'ELEC',
        in_progress_count: elecActive,
        queue_count: elecQueue,
        resolved_recently_count: all.filter(i => i.category === 'Electrical' && i.status === 'resolved').length,
        workload_level: elecActive > 5 ? 'High' : elecActive > 2 ? 'Moderate' : 'Low',
        estimated_wait_time: elecActive > 5 ? '24 - 48 Hours' : 'Within 4 Hours',
        active_staff_count: 3
      },
      {
        department_id: 2,
        department_name: 'Network / IT Infrastructure',
        department_code: 'NET',
        in_progress_count: netActive,
        queue_count: netQueue,
        resolved_recently_count: all.filter(i => i.category === 'Network / IT' && i.status === 'resolved').length,
        workload_level: netActive > 5 ? 'High' : netActive > 2 ? 'Moderate' : 'Low',
        estimated_wait_time: netActive > 5 ? '12 - 24 Hours' : 'Within 2 Hours',
        active_staff_count: 2
      }
    ];
  },

  // Supervisor
  async getSupervisorOverview(): Promise<SupervisorOverview> {
    const issues = await this.getIssues();
    const workloads = await this.getDepartmentWorkloads();

    const delayed = issues.filter(i => 
      !['resolved', 'closed', 'rejected'].includes(i.status) &&
      (Date.now() - new Date(i.created_at).getTime()) > 48 * 3600 * 1000
    );

    const critical = issues.filter(i => i.priority === 'critical').length;

    return {
      total_issues: issues.length,
      pending_issues: issues.filter(i => i.status === 'submitted').length,
      in_progress_issues: issues.filter(i => ['assigned', 'in_progress'].includes(i.status)).length,
      resolved_issues: issues.filter(i => ['resolved', 'closed'].includes(i.status)).length,
      critical_issues: critical,
      delayed_issues_count: delayed.length,
      delayed_issues: delayed,
      department_workloads: workloads,
      priority_distribution: {
        critical: critical,
        high: issues.filter(i => i.priority === 'high').length,
        medium: issues.filter(i => i.priority === 'medium').length,
        low: issues.filter(i => i.priority === 'low').length
      },
      category_distribution: {
        'Electrical': issues.filter(i => i.category === 'Electrical').length,
        'Network / IT': issues.filter(i => i.category === 'Network / IT').length
      }
    };
  },

  async requestProgressUpdate(issueId: number): Promise<{ message: string }> {
    return { message: `Progress update requested for ticket #${issueId}` };
  },

  // Notifications
  async getNotifications(): Promise<AppNotification[]> {
    const rawUser = localStorage.getItem('user');
    const u: User | null = rawUser ? JSON.parse(rawUser) : null;
    if (!u) return [];

    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('recipient_id', u.id)
      .order('created_at', { ascending: false });

    return (data || []).map((n: any) => ({
      id: n.id,
      issue_id: n.issue_id,
      title: n.title,
      message: n.message,
      notification_type: (n.type || 'status_change') as any,
      action_type: (n.type === 'resolution_confirmation' || (n.title && (n.title.toLowerCase().includes('review') || n.title.toLowerCase().includes('confirm')))) ? 'confirm_resolution' : 'none',
      is_read: n.is_read,
      created_at: n.created_at
    }));
  },

  async markNotificationRead(id: number): Promise<{ message: string }> {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    return { message: 'Marked read' };
  },

  async markAllNotificationsRead(): Promise<{ message: string }> {
    const rawUser = localStorage.getItem('user');
    const u: User | null = rawUser ? JSON.parse(rawUser) : null;
    if (u) {
      await supabase.from('notifications').update({ is_read: true }).eq('recipient_id', u.id);
    }
    return { message: 'All marked read' };
  },

  async clearAllNotifications(): Promise<{ message: string }> {
    const rawUser = localStorage.getItem('user');
    const u: User | null = rawUser ? JSON.parse(rawUser) : null;
    if (u) {
      await supabase.from('notifications').delete().eq('recipient_id', u.id);
    }
    return { message: 'Cleared' };
  },

  async deleteNotification(id: number): Promise<{ message: string }> {
    await supabase.from('notifications').delete().eq('id', id);
    return { message: 'Deleted' };
  }
};
