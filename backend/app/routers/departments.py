from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import datetime
from ..database import get_db
from ..models import Department, Issue, User
from ..schemas import DepartmentResponse, DepartmentWorkloadStats, UserResponse
from ..auth import get_current_user

router = APIRouter(prefix="/api/departments", tags=["Departments"])

@router.get("", response_model=List[DepartmentResponse])
def get_departments(db: Session = Depends(get_db)):
    return db.query(Department).all()

@router.get("/{department_id}/staff", response_model=List[UserResponse])
def get_department_staff(department_id: int, db: Session = Depends(get_db)):
    staff = db.query(User).filter(
        User.department_id == department_id,
        User.role == "dept_staff",
        User.status == "active"
    ).all()
    return staff

@router.get("/workload/all", response_model=List[DepartmentWorkloadStats])
def get_all_department_workloads(db: Session = Depends(get_db)):
    departments = db.query(Department).all()
    results = []

    seven_days_ago = datetime.datetime.utcnow() - datetime.timedelta(days=7)

    for dept in departments:
        # Active workload: issues assigned to technicians or currently in-progress
        in_progress = db.query(Issue).filter(
            Issue.department_id == dept.id,
            Issue.status.in_(["assigned", "in_progress"])
        ).count()

        # Triage Queue: newly submitted, under review, or awaiting parts
        queue = db.query(Issue).filter(
            Issue.department_id == dept.id,
            Issue.status.in_(["submitted", "under_review", "waiting_for_resources"])
        ).count()

        # Resolved recently
        resolved_recent = db.query(Issue).filter(
            Issue.department_id == dept.id,
            Issue.status.in_(["resolved", "closed"]),
            Issue.resolved_at >= seven_days_ago
        ).count()

        # Active staff count
        staff_count = db.query(User).filter(
            User.department_id == dept.id,
            User.role == "dept_staff",
            User.status == "active"
        ).count()

        # Workload calculation
        total_active_load = in_progress + queue
        if total_active_load <= 2:
            workload_level = "Low"
            wait_time = "Within 2 - 4 hours"
        elif total_active_load <= 5:
            workload_level = "Moderate"
            wait_time = "Within 24 hours"
        elif total_active_load <= 9:
            workload_level = "High"
            wait_time = "1 - 2 business days"
        else:
            workload_level = "Severe"
            wait_time = "2 - 4 business days"

        # Specific event notice
        event_notice = None
        if dept.code == "ELEC":
            event_notice = "Auditorium Annual Symposium prep scheduled; 2 team technicians on standby for event operations."
        elif dept.code == "NET_IT":
            event_notice = "Routine server rack security patch underway for Admin Wing between 6 PM - 8 PM."

        results.append(DepartmentWorkloadStats(
            department_id=dept.id,
            department_name=dept.name,
            department_code=dept.code,
            in_progress_count=in_progress,
            queue_count=queue,
            resolved_recently_count=resolved_recent,
            workload_level=workload_level,
            estimated_wait_time=wait_time,
            active_staff_count=max(staff_count, 1),
            event_notice=event_notice
        ))

    return results
