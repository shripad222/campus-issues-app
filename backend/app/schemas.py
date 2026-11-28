from pydantic import BaseModel
from typing import Optional, List
import datetime

# --- User Schemas ---
class UserBase(BaseModel):
    name: str
    email: str
    role: str
    account_type: str
    identifier: str
    department_id: Optional[int] = None
    designation: Optional[str] = None
    phone: Optional[str] = None

class UserRegister(BaseModel):
    name: str
    email: str
    password: str
    account_type: str # student, faculty_employee, dept_head, dept_staff, supervisor
    identifier: str   # PRN or Employee ID
    department_id: Optional[int] = None
    designation: Optional[str] = None
    phone: Optional[str] = None
    require_approval: Optional[bool] = False

class UserLogin(BaseModel):
    email: str
    password: str

class UserSwitch(BaseModel):
    email: str

class UserResponse(UserBase):
    id: int
    status: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# --- Department Schemas ---
class DepartmentResponse(BaseModel):
    id: int
    name: str
    code: str
    description: Optional[str] = None
    head_id: Optional[int] = None

    class Config:
        from_attributes = True

class DepartmentWorkloadStats(BaseModel):
    department_id: int
    department_name: str
    department_code: str
    in_progress_count: int
    queue_count: int
    resolved_recently_count: int
    workload_level: str # Low, Moderate, High, Severe
    estimated_wait_time: str
    active_staff_count: int
    event_notice: Optional[str] = None

# --- Issue Schemas ---
class IssueCreate(BaseModel):
    title: str
    category: str # "Electrical" or "Network / IT"
    description: str
    building: str
    floor: str
    room_number: str
    photo_url: Optional[str] = None

class IssueAssign(BaseModel):
    assigned_to_id: int
    priority: Optional[str] = None # low, medium, high, critical
    notes: Optional[str] = None

class IssueTransfer(BaseModel):
    target_department_id: int
    reason: str

class IssueStatusUpdate(BaseModel):
    status: str
    comment: Optional[str] = None
    rejection_reason: Optional[str] = None
    resolution_notes: Optional[str] = None

class IssueEscalate(BaseModel):
    reason: str

class IssueMerge(BaseModel):
    primary_issue_id: int
    duplicate_issue_id: int
    reason: str

class IssueResolutionFeedback(BaseModel):
    confirmed_working: bool # True = close issue, False = reopen
    reopen_reason: Optional[str] = None

class IssueCommentCreate(BaseModel):
    content: str
    comment_type: str = "progress" # progress, info_request, info_response, general
    is_internal: bool = False

class IssueCommentResponse(BaseModel):
    id: int
    issue_id: int
    user_id: int
    user_name: str
    user_role: str
    comment_type: str
    content: str
    is_internal: bool
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class IssueStatusHistoryResponse(BaseModel):
    id: int
    old_status: Optional[str]
    new_status: str
    changed_by_name: str
    comment: Optional[str]
    created_at: datetime.datetime

    class Config:
        from_attributes = True

# Public / Safe Issue Response (Privacy-preserving)
class IssueSummaryResponse(BaseModel):
    id: int
    issue_code: str
    title: str
    category: str
    department_id: int
    department_name: str
    description: str
    building: str
    floor: str
    room_number: str
    priority: str
    status: str
    affected_count: int
    photo_url: Optional[str] = None
    is_escalated: bool
    created_at: datetime.datetime
    updated_at: datetime.datetime
    is_affected_by_user: Optional[bool] = False
    is_reporter_current_user: Optional[bool] = False
    assigned_to_id: Optional[int] = None
    assigned_to_name: Optional[str] = None

    class Config:
        from_attributes = True

# Detailed Issue Response (Includes assignments, reporter for authorized roles)
class IssueDetailResponse(IssueSummaryResponse):
    reporter_name: Optional[str] = None # Sanitized or hidden based on viewer role
    reporter_id_masked: Optional[str] = None # e.g. "PRN****101" or hidden
    reporter_identifier: Optional[str] = None # Only for dept head / staff when needed
    assigned_to_id: Optional[int] = None
    assigned_to_name: Optional[str] = None
    rejection_reason: Optional[str] = None
    resolution_notes: Optional[str] = None
    escalation_notes: Optional[str] = None
    comments: List[IssueCommentResponse] = []
    status_history: List[IssueStatusHistoryResponse] = []

    class Config:
        from_attributes = True

# --- Notification Schemas ---
class NotificationResponse(BaseModel):
    id: int
    issue_id: Optional[int] = None
    title: str
    message: str
    notification_type: str
    action_type: str
    is_read: bool
    created_at: datetime.datetime

    class Config:
        from_attributes = True

# --- Supervisor Stats Schemas ---
class SupervisorOverview(BaseModel):
    total_issues: int
    pending_issues: int
    in_progress_issues: int
    resolved_issues: int
    critical_issues: int
    delayed_issues_count: int
    department_workloads: List[DepartmentWorkloadStats]
    priority_distribution: dict
    category_distribution: dict
    delayed_issues: List[IssueSummaryResponse]
