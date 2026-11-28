from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
import datetime
from ..database import get_db
from ..models import User, Department, Issue, IssueComment, Notification
from ..schemas import SupervisorOverview, DepartmentWorkloadStats, IssueSummaryResponse
from ..auth import require_roles, get_current_user
from .issues import notify_user

router = APIRouter(prefix="/api/supervisor", tags=["Supervisor"])

@router.get("/overview", response_model=SupervisorOverview)
def get_supervisor_overview(
    current_user: User = Depends(require_roles(["supervisor"])),
    db: Session = Depends(get_db)
):
    total = db.query(Issue).count()
    pending = db.query(Issue).filter(Issue.status.in_(["submitted", "under_review", "assigned"])).count()
    in_progress = db.query(Issue).filter(Issue.status == "in_progress").count()
    resolved = db.query(Issue).filter(Issue.status.in_(["resolved", "closed"])).count()
    critical = db.query(Issue).filter(Issue.priority == "critical", Issue.status.notin_(["closed", "rejected"])).count()

    # Delayed issues: in progress or pending created more than 48 hours ago
    two_days_ago = datetime.datetime.utcnow() - datetime.timedelta(hours=48)
    delayed_query = db.query(Issue).filter(
        Issue.status.notin_(["resolved", "closed", "rejected"]),
        Issue.created_at <= two_days_ago
    )
    delayed_count = delayed_query.count()
    delayed_issues_raw = delayed_query.order_by(Issue.created_at.asc()).all()

    delayed_issues = [
        IssueSummaryResponse(
            id=iss.id,
            issue_code=iss.issue_code,
            title=iss.title,
            category=iss.category,
            department_id=iss.department_id,
            department_name=iss.department.name if iss.department else "",
            description=iss.description,
            building=iss.building,
            floor=iss.floor,
            room_number=iss.room_number,
            priority=iss.priority,
            status=iss.status,
            affected_count=iss.affected_count,
            photo_url=iss.photo_url,
            is_escalated=iss.is_escalated,
            created_at=iss.created_at,
            updated_at=iss.updated_at,
            is_affected_by_user=False,
            is_reporter_current_user=False
        )
        for iss in delayed_issues_raw
    ]

    # Department workloads
    departments = db.query(Department).all()
    dept_workloads = []
    seven_days_ago = datetime.datetime.utcnow() - datetime.timedelta(days=7)

    for dept in departments:
        in_prog = db.query(Issue).filter(Issue.department_id == dept.id, Issue.status == "in_progress").count()
        q_count = db.query(Issue).filter(
            Issue.department_id == dept.id,
            Issue.status.in_(["submitted", "under_review", "assigned", "waiting_for_resources"])
        ).count()
        res_recent = db.query(Issue).filter(
            Issue.department_id == dept.id,
            Issue.status.in_(["resolved", "closed"]),
            Issue.resolved_at >= seven_days_ago
        ).count()
        staff_count = db.query(User).filter(User.department_id == dept.id, User.role == "dept_staff").count()

        total_load = in_prog + q_count
        workload_level = "Low" if total_load <= 2 else ("Moderate" if total_load <= 5 else ("High" if total_load <= 9 else "Severe"))
        wait_time = "Within 4h" if total_load <= 2 else ("Within 24h" if total_load <= 5 else "1-2 days")

        dept_workloads.append(DepartmentWorkloadStats(
            department_id=dept.id,
            department_name=dept.name,
            department_code=dept.code,
            in_progress_count=in_prog,
            queue_count=q_count,
            resolved_recently_count=res_recent,
            workload_level=workload_level,
            estimated_wait_time=wait_time,
            active_staff_count=max(staff_count, 1),
            event_notice="Normal operations" if dept.code != "ELEC" else "Campus Event Standby (2 staff reserved)"
        ))

    # Priority distribution
    priority_dist = {
        "critical": db.query(Issue).filter(Issue.priority == "critical", Issue.status.notin_(["closed", "rejected"])).count(),
        "high": db.query(Issue).filter(Issue.priority == "high", Issue.status.notin_(["closed", "rejected"])).count(),
        "medium": db.query(Issue).filter(Issue.priority == "medium", Issue.status.notin_(["closed", "rejected"])).count(),
        "low": db.query(Issue).filter(Issue.priority == "low", Issue.status.notin_(["closed", "rejected"])).count(),
    }

    # Category distribution
    cat_dist = {
        "Electrical": db.query(Issue).filter(Issue.category == "Electrical").count(),
        "Network / IT": db.query(Issue).filter(Issue.category == "Network / IT").count()
    }

    return SupervisorOverview(
        total_issues=total,
        pending_issues=pending,
        in_progress_issues=in_progress,
        resolved_issues=resolved,
        critical_issues=critical,
        delayed_issues_count=delayed_count,
        department_workloads=dept_workloads,
        priority_distribution=priority_dist,
        category_distribution=cat_dist,
        delayed_issues=delayed_issues
    )

@router.post("/request-update/{issue_id}")
def request_progress_update(
    issue_id: int,
    current_user: User = Depends(require_roles(["supervisor"])),
    db: Session = Depends(get_db)
):
    issue = db.query(Issue).filter(Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found.")

    dept_head = db.query(User).filter(User.department_id == issue.department_id, User.role == "dept_head").first()
    if dept_head:
        notify_user(
            db, dept_head.id,
            f"Supervisor Status Request: {issue.issue_code}",
            f"{current_user.name} ({current_user.designation or 'Supervisor'}) requested an immediate progress status update on issue '{issue.title}'.",
            notification_type="info_required",
            issue_id=issue.id
        )

    # Also log a comment
    comment = IssueComment(
        issue_id=issue.id,
        user_id=current_user.id,
        comment_type="info_request",
        content=f"Official Supervisor Inquiry: Progress report requested by {current_user.name} ({current_user.designation or 'Supervisor'}).",
        is_internal=False
    )
    db.add(comment)
    db.commit()

    return {"message": f"Update request dispatched to {issue.department.name} department head."}

@router.get("/pending-users")
def get_pending_users(
    current_user: User = Depends(require_roles(["supervisor"])),
    db: Session = Depends(get_db)
):
    """
    Returns users awaiting institutional verification and administrative approval.
    """
    users = db.query(User).filter(User.status == "pending_verification").order_by(User.created_at.desc()).all()
    return [
        {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "account_type": u.account_type,
            "identifier": u.identifier,
            "department_id": u.department_id,
            "designation": u.designation,
            "status": u.status,
            "created_at": u.created_at.isoformat() if u.created_at else None
        }
        for u in users
    ]

@router.post("/approve-user/{user_id}")
def approve_pending_user(
    user_id: int,
    current_user: User = Depends(require_roles(["supervisor"])),
    db: Session = Depends(get_db)
):
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found.")

    target_user.status = "active"
    db.commit()
    db.refresh(target_user)

    notify_user(
        db, target_user.id,
        "Registration Approved & Verified",
        f"Your institutional ID '{target_user.identifier}' has been verified and approved by {current_user.name} ({current_user.designation or 'Dean / Supervisor'}). You can now access all portal services.",
        notification_type="status_change"
    )

    return {"message": f"Account for '{target_user.name}' ({target_user.identifier}) has been approved and activated.", "status": target_user.status}

@router.post("/reject-user/{user_id}")
def reject_pending_user(
    user_id: int,
    current_user: User = Depends(require_roles(["supervisor"])),
    db: Session = Depends(get_db)
):
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found.")

    target_user.status = "rejected"
    db.commit()
    return {"message": f"Registration for '{target_user.name}' has been rejected.", "status": target_user.status}
