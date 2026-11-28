import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False)  # student, faculty, dept_head, dept_staff, supervisor
    account_type = Column(String(50), nullable=False)  # student, faculty_employee, dept_head, dept_staff, supervisor
    status = Column(String(50), default="active", nullable=False)  # pending_verification, active, rejected, suspended
    identifier = Column(String(100), nullable=False)  # PRN / Roll No or Employee ID
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    designation = Column(String(100), nullable=True)  # e.g., Student, Associate Professor, Dean Academics
    phone = Column(String(30), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    department = relationship("Department", back_populates="members", foreign_keys=[department_id])
    reported_issues = relationship("Issue", back_populates="reporter", foreign_keys="Issue.reporter_id")
    assigned_issues = relationship("Issue", back_populates="assigned_to", foreign_keys="Issue.assigned_to_id")
    affected_participations = relationship("IssueParticipant", back_populates="user")
    comments = relationship("IssueComment", back_populates="user")
    notifications = relationship("Notification", back_populates="user")

class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)  # "Electrical", "Network / IT"
    code = Column(String(30), unique=True, nullable=False)  # "ELEC", "NET_IT"
    description = Column(Text, nullable=True)
    head_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    members = relationship("User", back_populates="department", foreign_keys="User.department_id")
    issues = relationship("Issue", back_populates="department")

class Issue(Base):
    __tablename__ = "issues"

    id = Column(Integer, primary_key=True, index=True)
    issue_code = Column(String(50), unique=True, index=True, nullable=False)
    title = Column(String(200), nullable=False)
    category = Column(String(50), nullable=False)  # Electrical, Network / IT
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    description = Column(Text, nullable=False)
    building = Column(String(100), nullable=False)  # Block A, Block B, Block C, Block D, Admin Block, Library Building
    floor = Column(String(50), nullable=False)  # Ground Floor, 1st Floor, 2nd Floor, etc.
    room_number = Column(String(100), nullable=False)  # Room 102, Lab 3, etc.
    priority = Column(String(30), default="medium", nullable=False)  # low, medium, high, critical
    status = Column(String(50), default="submitted", nullable=False)
    # Submitted, Under Review, Assigned, In Progress, Needs Information, Waiting for Resources, Resolved, Closed, Rejected
    reporter_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_to_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    photo_url = Column(String(300), nullable=True)
    affected_count = Column(Integer, default=1, nullable=False)
    rejection_reason = Column(Text, nullable=True)
    resolution_notes = Column(Text, nullable=True)
    is_escalated = Column(Boolean, default=False, nullable=False)
    escalation_notes = Column(Text, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    closed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    department = relationship("Department", back_populates="issues")
    reporter = relationship("User", back_populates="reported_issues", foreign_keys=[reporter_id])
    assigned_to = relationship("User", back_populates="assigned_issues", foreign_keys=[assigned_to_id])
    participants = relationship("IssueParticipant", back_populates="issue", cascade="all, delete-orphan")
    status_history = relationship("IssueStatusHistory", back_populates="issue", cascade="all, delete-orphan", order_by="asc(IssueStatusHistory.created_at)")
    comments = relationship("IssueComment", back_populates="issue", cascade="all, delete-orphan", order_by="IssueComment.created_at")

class IssueParticipant(Base):
    __tablename__ = "issue_participants"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    __table_args__ = (UniqueConstraint('issue_id', 'user_id', name='_issue_user_uc'),)

    issue = relationship("Issue", back_populates="participants")
    user = relationship("User", back_populates="affected_participations")

class IssueStatusHistory(Base):
    __tablename__ = "issue_status_history"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=False)
    old_status = Column(String(50), nullable=True)
    new_status = Column(String(50), nullable=False)
    changed_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    issue = relationship("Issue", back_populates="status_history")
    changed_by = relationship("User")

class IssueComment(Base):
    __tablename__ = "issue_comments"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    comment_type = Column(String(50), default="progress", nullable=False) # progress, info_request, info_response, general, escalation
    content = Column(Text, nullable=False)
    is_internal = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    issue = relationship("Issue", back_populates="comments")
    user = relationship("User", back_populates="comments")

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    issue_id = Column(Integer, ForeignKey("issues.id"), nullable=True)
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(50), default="status_change", nullable=False) # status_change, assignment, info_required, resolution_confirmation, escalation
    action_type = Column(String(50), default="none", nullable=False) # confirm_resolution, none
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="notifications")
    issue = relationship("Issue")

class CollegeRecord(Base):
    """
    Simulated verified institutional records for demo verification.
    """
    __tablename__ = "college_records"

    id = Column(Integer, primary_key=True, index=True)
    identifier = Column(String(100), unique=True, index=True, nullable=False) # PRN or Employee ID
    name = Column(String(120), nullable=False)
    record_type = Column(String(50), nullable=False) # student, faculty, staff, supervisor
    department = Column(String(100), nullable=True)
    is_valid = Column(Boolean, default=True, nullable=False)
