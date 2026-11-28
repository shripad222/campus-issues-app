import os
import uuid
import datetime
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form, Query
from sqlalchemy import case
from sqlalchemy.orm import Session
from typing import List, Optional
from ..database import get_db
from ..models import User, Department, Issue, IssueParticipant, IssueStatusHistory, IssueComment, Notification
from ..schemas import (
    IssueCreate, IssueAssign, IssueStatusUpdate, IssueTransfer, IssueEscalate,
    IssueMerge, IssueResolutionFeedback, IssueCommentCreate, IssueCommentResponse,
    IssueSummaryResponse, IssueDetailResponse, IssueStatusHistoryResponse
)
from ..auth import get_current_user, get_current_active_user, require_roles
from ..config import settings

router = APIRouter(prefix="/api/issues", tags=["Issues"])

def generate_issue_code(db: Session, dept_code: str) -> str:
    year = datetime.datetime.utcnow().year
    count = db.query(Issue).filter(Issue.issue_code.like(f"ISS-{dept_code}-{year}-%")).count() + 1
    return f"ISS-{dept_code}-{year}-{count:03d}"

def notify_user(db: Session, user_id: int, title: str, message: str, notification_type: str = "status_change", issue_id: Optional[int] = None, action_type: str = "none"):
    notif = Notification(
        user_id=user_id,
        issue_id=issue_id,
        title=title,
        message=message,
        notification_type=notification_type,
        action_type=action_type
    )
    db.add(notif)

def notify_all_participants(db: Session, issue: Issue, title: str, message: str, notification_type: str = "status_change", action_type: str = "none"):
    # Notify reporter
    notify_user(db, issue.reporter_id, title, message, notification_type, issue.id, action_type)
    # Notify affected users
    for p in issue.participants:
        if p.user_id != issue.reporter_id:
            notify_user(db, p.user_id, title, message, notification_type, issue.id, action_type)

@router.post("/upload-photo")
async def upload_photo(file: UploadFile = File(...), current_user: User = Depends(get_current_active_user)):
    allowed_types = ["image/jpeg", "image/png", "image/webp", "image/jpg"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Only JPG, PNG and WEBP images are supported.")
    
    file_ext = os.path.splitext(file.filename)[1] or ".jpg"
    unique_filename = f"{uuid.uuid4().hex}{file_ext}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
    
    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)
        
    return {"photo_url": f"/uploads/{unique_filename}"}

@router.post("", response_model=IssueSummaryResponse)
def create_issue(
    issue_in: IssueCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    # Determine department based on category
    category_normalized = issue_in.category.strip()
    if "electrical" in category_normalized.lower():
        dept = db.query(Department).filter(Department.code == "ELEC").first()
        category_name = "Electrical"
    elif "network" in category_normalized.lower() or "it" in category_normalized.lower():
        dept = db.query(Department).filter(Department.code == "NET_IT").first()
        category_name = "Network / IT"
    else:
        raise HTTPException(status_code=400, detail="Category must be 'Electrical' or 'Network / IT'.")

    if not dept:
        raise HTTPException(status_code=500, detail="Target department configuration not found.")

    issue_code = generate_issue_code(db, dept.code)

    # Initial safety / priority assessment
    priority = "medium"
    desc_lower = issue_in.description.lower()
    if any(k in desc_lower for k in ["exposed wire", "fire", "spark", "electric shock", "smoke", "danger", "burning"]):
        priority = "critical"
    elif any(k in desc_lower for k in ["exam", "interview", "urgent", "entire floor", "server down"]):
        priority = "high"

    new_issue = Issue(
        issue_code=issue_code,
        title=issue_in.title,
        category=category_name,
        department_id=dept.id,
        description=issue_in.description,
        building=issue_in.building,
        floor=issue_in.floor,
        room_number=issue_in.room_number,
        priority=priority,
        status="submitted",
        reporter_id=current_user.id,
        photo_url=issue_in.photo_url,
        affected_count=1
    )
    db.add(new_issue)
    db.commit()
    db.refresh(new_issue)

    # Add reporter as first participant
    participant = IssueParticipant(issue_id=new_issue.id, user_id=current_user.id)
    db.add(participant)

    # Add status history
    history = IssueStatusHistory(
        issue_id=new_issue.id,
        old_status=None,
        new_status="submitted",
        changed_by_id=current_user.id,
        comment="Issue submitted by reporter."
    )
    db.add(history)

    # Notify Department Head
    dept_head = db.query(User).filter(User.department_id == dept.id, User.role == "dept_head").first()
    if dept_head:
        notify_user(
            db, dept_head.id,
            f"New {category_name} Issue: {new_issue.issue_code}",
            f"A new issue '{new_issue.title}' was reported in {new_issue.building}, {new_issue.room_number}.",
            notification_type="assignment",
            issue_id=new_issue.id
        )

    db.commit()
    db.refresh(new_issue)

    return IssueSummaryResponse(
        id=new_issue.id,
        issue_code=new_issue.issue_code,
        title=new_issue.title,
        category=new_issue.category,
        department_id=new_issue.department_id,
        department_name=dept.name,
        description=new_issue.description,
        building=new_issue.building,
        floor=new_issue.floor,
        room_number=new_issue.room_number,
        priority=new_issue.priority,
        status=new_issue.status,
        affected_count=new_issue.affected_count,
        photo_url=new_issue.photo_url,
        is_escalated=new_issue.is_escalated,
        created_at=new_issue.created_at,
        updated_at=new_issue.updated_at,
        is_affected_by_user=True,
        is_reporter_current_user=True
    )

@router.get("", response_model=List[IssueSummaryResponse])
def get_issues(
    category: Optional[str] = None,
    building: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    scope: str = Query("all", description="all, my_reported, my_affected, assigned_to_me, department"),
    search: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    query = db.query(Issue)

    # Scopes
    if scope == "my_reported":
        query = query.filter(Issue.reporter_id == current_user.id)
    elif scope == "my_affected":
        affected_issue_ids = db.query(IssueParticipant.issue_id).filter(IssueParticipant.user_id == current_user.id).subquery()
        query = query.filter(Issue.id.in_(affected_issue_ids))
    elif scope == "assigned_to_me":
        query = query.filter(Issue.assigned_to_id == current_user.id)
    elif scope == "department":
        if current_user.department_id:
            query = query.filter(Issue.department_id == current_user.department_id)
    elif scope == "active":
        query = query.filter(Issue.status.in_(["submitted", "under_review", "assigned", "in_progress", "waiting_for_resources"]))

    # Filters
    if category and category != "All":
        query = query.filter(Issue.category == category)
    if building and building != "All":
        query = query.filter(Issue.building == building)
    if status == "active":
        query = query.filter(Issue.status.in_(["submitted", "under_review", "assigned", "in_progress", "waiting_for_resources"]))
    elif status and status != "All" and status != "all":
        query = query.filter(Issue.status == status)
    if priority and priority != "All":
        query = query.filter(Issue.priority == priority)
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            (Issue.title.ilike(search_filter)) |
            (Issue.description.ilike(search_filter)) |
            (Issue.issue_code.ilike(search_filter)) |
            (Issue.room_number.ilike(search_filter))
        )

    # Order by priority weight (Critical first, High second, Medium third) and then recency
    priority_order = case(
        (Issue.priority == "critical", 1),
        (Issue.priority == "high", 2),
        (Issue.priority == "medium", 3),
        (Issue.priority == "low", 4),
        else_=5
    )
    issues = query.order_by(priority_order, Issue.created_at.desc()).all()

    # Pre-fetch user participations
    user_participations = set(
        row[0] for row in db.query(IssueParticipant.issue_id).filter(IssueParticipant.user_id == current_user.id).all()
    )

    results = []
    for issue in issues:
        results.append(IssueSummaryResponse(
            id=issue.id,
            issue_code=issue.issue_code,
            title=issue.title,
            category=issue.category,
            department_id=issue.department_id,
            department_name=issue.department.name if issue.department else "",
            description=issue.description,
            building=issue.building,
            floor=issue.floor,
            room_number=issue.room_number,
            priority=issue.priority,
            status=issue.status,
            affected_count=issue.affected_count,
            photo_url=issue.photo_url,
            is_escalated=issue.is_escalated,
            created_at=issue.created_at,
            updated_at=issue.updated_at,
            is_affected_by_user=(issue.id in user_participations),
            is_reporter_current_user=(issue.reporter_id == current_user.id),
            assigned_to_id=issue.assigned_to_id,
            assigned_to_name=issue.assigned_to.name if issue.assigned_to else None
        ))
    return results

@router.get("/{issue_id}", response_model=IssueDetailResponse)
def get_issue_detail(
    issue_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found.")

    # Privacy Protection Enforcement:
    # 1. PR numbers and personal identifiers are never shown to ordinary reporters or supervisors during monitoring.
    # 2. Only Department Head and Assigned Staff see full reporter info for follow-up.
    is_head = (current_user.role == "dept_head" and current_user.department_id == issue.department_id)
    is_assigned_staff = (current_user.role == "dept_staff" and issue.assigned_to_id == current_user.id)
    is_reporter = (current_user.id == issue.reporter_id)

    reporter_name = "Campus Member"
    reporter_id_masked = "REDACTED"
    reporter_identifier = None

    if is_reporter or is_head or is_assigned_staff:
        reporter_name = issue.reporter.name if issue.reporter else "Reporter"
        reporter_identifier = issue.reporter.identifier if issue.reporter else ""
        reporter_id_masked = issue.reporter.identifier if issue.reporter else ""
    elif current_user.role == "supervisor":
        # Supervisors monitor issues without routinely seeing personal identifiers
        reporter_name = f"{issue.reporter.account_type.replace('_', ' ').capitalize()} (Verified)" if issue.reporter else "Verified Reporter"
        if issue.reporter and issue.reporter.identifier:
            # Mask identifier: e.g. "PRN****89"
            ident = issue.reporter.identifier
            reporter_id_masked = ident[:3] + "****" + ident[-2:] if len(ident) > 5 else "****"
    else:
        # Public card / other student view
        reporter_name = "College Community Member"
        reporter_id_masked = "CONFIDENTIAL"

    # Participations
    user_participations = set(
        row[0] for row in db.query(IssueParticipant.issue_id).filter(
            IssueParticipant.issue_id == issue.id,
            IssueParticipant.user_id == current_user.id
        ).all()
    )

    # Comments
    comments_resp = []
    for c in issue.comments:
        if c.is_internal and current_user.role in ["student", "faculty"]:
            continue # internal notes hidden from students
        comments_resp.append(IssueCommentResponse(
            id=c.id,
            issue_id=c.issue_id,
            user_id=c.user_id,
            user_name=c.user.name if c.user else "User",
            user_role=c.user.role if c.user else "",
            comment_type=c.comment_type,
            content=c.content,
            is_internal=c.is_internal,
            created_at=c.created_at
        ))

    # History
    history_resp = []
    for h in issue.status_history:
        history_resp.append(IssueStatusHistoryResponse(
            id=h.id,
            old_status=h.old_status,
            new_status=h.new_status,
            changed_by_name=h.changed_by.name if h.changed_by else "System",
            comment=h.comment,
            created_at=h.created_at
        ))

    return IssueDetailResponse(
        id=issue.id,
        issue_code=issue.issue_code,
        title=issue.title,
        category=issue.category,
        department_id=issue.department_id,
        department_name=issue.department.name if issue.department else "",
        description=issue.description,
        building=issue.building,
        floor=issue.floor,
        room_number=issue.room_number,
        priority=issue.priority,
        status=issue.status,
        affected_count=issue.affected_count,
        photo_url=issue.photo_url,
        is_escalated=issue.is_escalated,
        created_at=issue.created_at,
        updated_at=issue.updated_at,
        is_affected_by_user=(issue.id in user_participations),
        is_reporter_current_user=(issue.reporter_id == current_user.id),
        reporter_name=reporter_name,
        reporter_id_masked=reporter_id_masked,
        reporter_identifier=reporter_identifier,
        assigned_to_id=issue.assigned_to_id,
        assigned_to_name=issue.assigned_to.name if issue.assigned_to else None,
        rejection_reason=issue.rejection_reason,
        resolution_notes=issue.resolution_notes,
        escalation_notes=issue.escalation_notes,
        comments=comments_resp,
        status_history=history_resp
    )

@router.post("/{issue_id}/affected")
def mark_affected(
    issue_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found.")

    if issue.status in ["closed", "rejected"]:
        raise HTTPException(status_code=400, detail="Cannot join a closed or rejected issue.")

    existing = db.query(IssueParticipant).filter(
        IssueParticipant.issue_id == issue.id,
        IssueParticipant.user_id == current_user.id
    ).first()

    if existing:
        return {"message": "You are already associated with this issue.", "affected_count": issue.affected_count}

    participant = IssueParticipant(issue_id=issue.id, user_id=current_user.id)
    db.add(participant)
    issue.affected_count += 1

    old_priority = issue.priority

    # Dynamic priority escalation based on impacted campus members
    # When multiple students/faculty report being affected (>= 3), escalate to HIGH so it shows prominently on department dashboard
    if issue.affected_count >= 8 and issue.priority != "critical":
        issue.priority = "critical"
    elif issue.affected_count >= 3 and issue.priority in ["low", "medium"]:
        issue.priority = "high"

    # If priority escalated, log timeline milestone and alert Department Head
    if issue.priority != old_priority:
        history = IssueStatusHistory(
            issue_id=issue.id,
            old_status=issue.status,
            new_status=issue.status,
            changed_by_id=current_user.id,
            comment=f"Priority automatically escalated from {old_priority.upper()} to {issue.priority.upper()} due to increased community impact ({issue.affected_count} affected users)."
        )
        db.add(history)

        dept_head = db.query(User).filter(User.department_id == issue.department_id, User.role == "dept_head").first()
        if dept_head:
            notify_user(
                db, dept_head.id,
                f"Priority Escalation: {issue.issue_code} is now {issue.priority.upper()}",
                f"Impact on '{issue.title}' increased to {issue.affected_count} campus members. Priority automatically escalated to {issue.priority.upper()}.",
                notification_type="escalation",
                issue_id=issue.id
            )

    # Notify assigned staff or dept head
    if issue.assigned_to_id:
        notify_user(
            db, issue.assigned_to_id,
            f"Impact Increased: {issue.issue_code}",
            f"Another campus member reported being affected by '{issue.title}'. Total affected: {issue.affected_count} (Priority: {issue.priority.upper()}).",
            notification_type="status_change",
            issue_id=issue.id
        )

    db.commit()
    db.refresh(issue)
    return {"message": "Successfully associated with this issue. You will receive updates.", "affected_count": issue.affected_count, "priority": issue.priority}

@router.delete("/{issue_id}/affected")
def unmark_affected(
    issue_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found.")

    if issue.reporter_id == current_user.id:
        raise HTTPException(status_code=400, detail="Original reporter cannot remove themselves from their own report.")

    existing = db.query(IssueParticipant).filter(
        IssueParticipant.issue_id == issue.id,
        IssueParticipant.user_id == current_user.id
    ).first()

    if not existing:
        return {"message": "You are not associated with this issue.", "affected_count": issue.affected_count}

    db.delete(existing)
    issue.affected_count = max(1, issue.affected_count - 1)

    # If reduced below threshold and not manually escalated by supervisor, de-escalate
    if not issue.is_escalated:
        if issue.affected_count < 3 and issue.priority == "high":
            issue.priority = "medium"
        elif issue.affected_count < 8 and issue.priority == "critical":
            issue.priority = "high"

    db.commit()
    return {"message": "Association removed.", "affected_count": issue.affected_count, "priority": issue.priority}

@router.post("/{issue_id}/assign")
def assign_issue(
    issue_id: int,
    assign_in: IssueAssign,
    current_user: User = Depends(require_roles(["dept_head", "supervisor"])),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found.")

    staff = db.query(User).filter(User.id == assign_in.assigned_to_id, User.role == "dept_staff").first()
    if not staff:
        raise HTTPException(status_code=400, detail="Assigned user must be active department staff.")

    old_status = issue.status
    issue.assigned_to_id = staff.id
    issue.status = "assigned"
    if assign_in.priority:
        issue.priority = assign_in.priority

    history = IssueStatusHistory(
        issue_id=issue.id,
        old_status=old_status,
        new_status="assigned",
        changed_by_id=current_user.id,
        comment=f"Assigned to {staff.name} by {current_user.name}." + (f" Notes: {assign_in.notes}" if assign_in.notes else "")
    )
    db.add(history)

    # Notify staff
    notify_user(
        db, staff.id,
        f"New Assignment: {issue.issue_code}",
        f"You have been assigned to handle '{issue.title}' at {issue.building}, {issue.room_number}.",
        notification_type="assignment",
        issue_id=issue.id
    )

    # Notify reporter and affected
    notify_all_participants(
        db, issue,
        f"Issue Assigned: {issue.issue_code}",
        f"Your issue '{issue.title}' has been assigned to technician {staff.name}.",
        notification_type="status_change"
    )

    db.commit()
    return {"message": f"Assigned to {staff.name} successfully."}

@router.post("/{issue_id}/status")
def update_issue_status(
    issue_id: int,
    update_in: IssueStatusUpdate,
    current_user: User = Depends(require_roles(["dept_head", "dept_staff", "supervisor"])),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found.")

    allowed_statuses = [
        "submitted", "under_review", "assigned", "in_progress",
        "needs_information", "waiting_for_resources", "resolved", "closed", "rejected"
    ]
    if update_in.status not in allowed_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status '{update_in.status}'.")

    if update_in.status == "rejected" and not update_in.rejection_reason:
        raise HTTPException(status_code=400, detail="A mandatory rejection reason is required to reject an issue.")

    if update_in.status == "resolved" and not update_in.resolution_notes:
        raise HTTPException(status_code=400, detail="Resolution notes explaining the fix are required.")

    old_status = issue.status
    issue.status = update_in.status

    if update_in.status == "rejected":
        issue.rejection_reason = update_in.rejection_reason
    if update_in.status == "resolved":
        issue.resolution_notes = update_in.resolution_notes
        issue.resolved_at = datetime.datetime.utcnow()
    if update_in.status == "closed":
        issue.closed_at = datetime.datetime.utcnow()

    # Log status history
    comment_text = update_in.comment or ""
    if update_in.status == "rejected":
        comment_text = f"Rejected: {update_in.rejection_reason}"
    elif update_in.status == "resolved":
        comment_text = f"Resolved: {update_in.resolution_notes}"

    history = IssueStatusHistory(
        issue_id=issue.id,
        old_status=old_status,
        new_status=update_in.status,
        changed_by_id=current_user.id,
        comment=comment_text
    )
    db.add(history)

    # Notifications
    if update_in.status == "resolved":
        # Notify reporter and affected with action button
        notify_all_participants(
            db, issue,
            f"Resolution Confirmation Needed: {issue.issue_code}",
            f"The {issue.category} issue you reported in {issue.building}, {issue.room_number} has been resolved by {issue.department.name}. Please confirm whether it is working properly.",
            notification_type="resolution_confirmation",
            action_type="confirm_resolution"
        )
    elif update_in.status == "needs_information":
        notify_user(
            db, issue.reporter_id,
            f"More Information Needed: {issue.issue_code}",
            f"Technicians need more details to resolve '{issue.title}': {update_in.comment or 'Please check comments.'}",
            notification_type="info_required",
            issue_id=issue.id
        )
    elif update_in.status == "waiting_for_resources":
        notify_all_participants(
            db, issue,
            f"Status Update: {issue.issue_code}",
            f"'{issue.title}' is currently waiting for required spare parts or materials: {update_in.comment or ''}.",
            notification_type="status_change"
        )
    else:
        notify_all_participants(
            db, issue,
            f"Status Update: {issue.issue_code}",
            f"Status of '{issue.title}' was updated to '{update_in.status.replace('_', ' ').capitalize()}'.",
            notification_type="status_change"
        )

    db.commit()
    return {"message": f"Issue status updated to {update_in.status}."}

@router.post("/{issue_id}/feedback")
def submit_resolution_feedback(
    issue_id: int,
    feedback: IssueResolutionFeedback,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found.")

    # Must be reporter or affected participant
    is_part = db.query(IssueParticipant).filter(
        IssueParticipant.issue_id == issue.id,
        IssueParticipant.user_id == current_user.id
    ).first()
    if not is_part and issue.reporter_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only associated reporters can confirm resolution.")

    old_status = issue.status
    if feedback.confirmed_working:
        issue.status = "closed"
        issue.closed_at = datetime.datetime.utcnow()
        history = IssueStatusHistory(
            issue_id=issue.id,
            old_status=old_status,
            new_status="closed",
            changed_by_id=current_user.id,
            comment="Reporter confirmed resolution is working. Issue successfully closed."
        )
        db.add(history)
        message = "Thank you for confirming! The issue is now closed."
    else:
        # Reopening request
        issue.status = "in_progress"
        reopen_reason = feedback.reopen_reason or "Reporter reported problem still persists."
        history = IssueStatusHistory(
            issue_id=issue.id,
            old_status=old_status,
            new_status="in_progress",
            changed_by_id=current_user.id,
            comment=f"Reopen Requested: {reopen_reason}"
        )
        db.add(history)

        # Notify Dept Head and Assigned Staff
        if issue.assigned_to_id:
            notify_user(
                db, issue.assigned_to_id,
                f"Issue Reopened: {issue.issue_code}",
                f"Reporter reported the problem still persists: {reopen_reason}",
                notification_type="status_change",
                issue_id=issue.id
            )
        dept_head = db.query(User).filter(User.department_id == issue.department_id, User.role == "dept_head").first()
        if dept_head:
            notify_user(
                db, dept_head.id,
                f"Issue Reopened: {issue.issue_code}",
                f"'{issue.title}' was marked as unresolved by reporter. Reason: {reopen_reason}",
                notification_type="status_change",
                issue_id=issue.id
            )
        message = "Reopen request recorded. Department has been notified to resume resolution."

    db.commit()
    return {"message": message, "status": issue.status}

@router.post("/{issue_id}/transfer")
def transfer_issue(
    issue_id: int,
    transfer_in: IssueTransfer,
    current_user: User = Depends(require_roles(["dept_head", "supervisor"])),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found.")

    target_dept = db.query(Department).filter(Department.id == transfer_in.target_department_id).first()
    if not target_dept:
        raise HTTPException(status_code=400, detail="Target department does not exist.")

    if target_dept.id == issue.department_id:
        raise HTTPException(status_code=400, detail="Cannot transfer to the same department.")

    old_dept_name = issue.department.name
    issue.department_id = target_dept.id
    issue.category = target_dept.name
    issue.assigned_to_id = None
    old_status = issue.status
    issue.status = "under_review"

    history = IssueStatusHistory(
        issue_id=issue.id,
        old_status=old_status,
        new_status="under_review",
        changed_by_id=current_user.id,
        comment=f"Transferred from {old_dept_name} to {target_dept.name} by {current_user.name}. Reason: {transfer_in.reason}"
    )
    db.add(history)

    # Notify new dept head
    new_head = db.query(User).filter(User.department_id == target_dept.id, User.role == "dept_head").first()
    if new_head:
        notify_user(
            db, new_head.id,
            f"Transferred Issue Received: {issue.issue_code}",
            f"Issue '{issue.title}' was transferred from {old_dept_name}. Reason: {transfer_in.reason}",
            notification_type="assignment",
            issue_id=issue.id
        )

    # Notify reporter
    notify_all_participants(
        db, issue,
        f"Issue Re-routed: {issue.issue_code}",
        f"Your issue '{issue.title}' was transferred to {target_dept.name} for correct handling.",
        notification_type="status_change"
    )

    db.commit()
    return {"message": f"Issue transferred to {target_dept.name}."}

@router.post("/merge")
def merge_duplicate_issues(
    merge_in: IssueMerge,
    current_user: User = Depends(require_roles(["dept_head", "supervisor"])),
    db: Session = Depends(get_db)
):
    primary = db.query(Issue).filter(Issue.id == merge_in.primary_issue_id).first()
    duplicate = db.query(Issue).filter(Issue.id == merge_in.duplicate_issue_id).first()

    if not primary or not duplicate:
        raise HTTPException(status_code=404, detail="Primary or duplicate issue not found.")

    if primary.id == duplicate.id:
        raise HTTPException(status_code=400, detail="Cannot merge an issue with itself.")

    # Transfer participants from duplicate to primary
    dup_participants = db.query(IssueParticipant).filter(IssueParticipant.issue_id == duplicate.id).all()
    primary_user_ids = set(row[0] for row in db.query(IssueParticipant.user_id).filter(IssueParticipant.issue_id == primary.id).all())

    transferred_count = 0
    for p in dup_participants:
        if p.user_id not in primary_user_ids:
            new_p = IssueParticipant(issue_id=primary.id, user_id=p.user_id)
            db.add(new_p)
            transferred_count += 1
            # Notify user
            notify_user(
                db, p.user_id,
                f"Reports Consolidated: {duplicate.issue_code}",
                f"Your report '{duplicate.title}' was identified as duplicate and consolidated into primary tracker {primary.issue_code}. You will receive unified updates here.",
                notification_type="status_change",
                issue_id=primary.id
            )

    primary.affected_count += transferred_count
    duplicate.status = "closed"
    duplicate.resolution_notes = f"Consolidated into master issue {primary.issue_code}. Reason: {merge_in.reason}"

    # Add history to both
    db.add(IssueStatusHistory(
        issue_id=duplicate.id,
        old_status=duplicate.status,
        new_status="closed",
        changed_by_id=current_user.id,
        comment=f"Merged into {primary.issue_code} by {current_user.name}. Reason: {merge_in.reason}"
    ))
    db.add(IssueStatusHistory(
        issue_id=primary.id,
        old_status=primary.status,
        new_status=primary.status,
        changed_by_id=current_user.id,
        comment=f"Consolidated duplicate issue {duplicate.issue_code} ({transferred_count} affected users transferred). Reason: {merge_in.reason}"
    ))

    db.commit()
    return {"message": f"Successfully merged {duplicate.issue_code} into {primary.issue_code}."}

@router.post("/{issue_id}/escalate")
def escalate_issue(
    issue_id: int,
    escalate_in: IssueEscalate,
    current_user: User = Depends(require_roles(["supervisor", "dept_head"])),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found.")

    issue.is_escalated = True
    issue.priority = "critical" if issue.priority == "high" else "high"
    issue.escalation_notes = f"Escalated by {current_user.name} ({current_user.role}): {escalate_in.reason}"

    history = IssueStatusHistory(
        issue_id=issue.id,
        old_status=issue.status,
        new_status=issue.status,
        changed_by_id=current_user.id,
        comment=f"ESCALATION: {escalate_in.reason}"
    )
    db.add(history)

    # Notify Dept Head
    dept_head = db.query(User).filter(User.department_id == issue.department_id, User.role == "dept_head").first()
    if dept_head:
        notify_user(
            db, dept_head.id,
            f"URGENT: Escalated Issue {issue.issue_code}",
            f"Supervisor {current_user.name} has escalated '{issue.title}': {escalate_in.reason}",
            notification_type="escalation",
            issue_id=issue.id
        )

    db.commit()
    return {"message": "Issue successfully escalated."}

@router.post("/{issue_id}/comments", response_model=IssueCommentResponse)
def add_comment(
    issue_id: int,
    comment_in: IssueCommentCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found.")

    comment = IssueComment(
        issue_id=issue.id,
        user_id=current_user.id,
        comment_type=comment_in.comment_type,
        content=comment_in.content,
        is_internal=comment_in.is_internal
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)

    # Notify relevant parties if progress note
    if not comment_in.is_internal and current_user.id != issue.reporter_id:
        notify_user(
            db, issue.reporter_id,
            f"New Update on {issue.issue_code}",
            f"{current_user.name}: {comment_in.content[:100]}",
            notification_type="status_change",
            issue_id=issue.id
        )

    return IssueCommentResponse(
        id=comment.id,
        issue_id=comment.issue_id,
        user_id=comment.user_id,
        user_name=current_user.name,
        user_role=current_user.role,
        comment_type=comment.comment_type,
        content=comment.content,
        is_internal=comment.is_internal,
        created_at=comment.created_at
    )
