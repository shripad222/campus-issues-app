import datetime
from sqlalchemy.orm import Session
from .database import SessionLocal, engine, Base
from .models import User, Department, Issue, IssueParticipant, IssueStatusHistory, IssueComment, Notification, CollegeRecord
from .auth import get_password_hash

def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # Check if already seeded
    if db.query(Department).first():
        db.close()
        return

    print("Seeding initial campus data...")

    # 1. Departments
    elec_dept = Department(
        name="Electrical",
        code="ELEC",
        description="Handles campus electrical infrastructure, lighting, power supply, wiring, and HVAC repairs."
    )
    it_dept = Department(
        name="Network / IT",
        code="NET_IT",
        description="Maintains campus Wi-Fi, Ethernet connectivity, computer lab networks, servers, and smart boards."
    )
    db.add_all([elec_dept, it_dept])
    db.commit()
    db.refresh(elec_dept)
    db.refresh(it_dept)

    # 2. College Records (Simulated Institutional Directory for Verification)
    records = [
        # Students
        CollegeRecord(identifier="PRN2024101", name="Rahul Sharma", record_type="student", department="Computer Science"),
        CollegeRecord(identifier="PRN2024102", name="Priya Patel", record_type="student", department="Electronics"),
        CollegeRecord(identifier="PRN2024103", name="Aditya Rao", record_type="student", department="Information Technology"),
        CollegeRecord(identifier="PRN2024104", name="Sneha Nair", record_type="student", department="Mechanical"),
        # Faculty
        CollegeRecord(identifier="EMP-FAC-101", name="Dr. Ananya Sen", record_type="faculty", department="Computer Science"),
        CollegeRecord(identifier="EMP-FAC-102", name="Prof. Vikram Malhotra", record_type="faculty", department="Electrical Eng"),
        # Department Heads
        CollegeRecord(identifier="EMP-ELEC-01", name="Rajesh Kumar", record_type="dept_head", department="Electrical"),
        CollegeRecord(identifier="EMP-IT-01", name="Amitabh Varma", record_type="dept_head", department="Network / IT"),
        # Department Staff
        CollegeRecord(identifier="EMP-ELEC-ST1", name="Sunil Verma", record_type="dept_staff", department="Electrical"),
        CollegeRecord(identifier="EMP-ELEC-ST2", name="Ramesh Shinde", record_type="dept_staff", department="Electrical"),
        CollegeRecord(identifier="EMP-IT-ST1", name="Neha Gupta", record_type="dept_staff", department="Network / IT"),
        CollegeRecord(identifier="EMP-IT-ST2", name="Karthik Nair", record_type="dept_staff", department="Network / IT"),
        # Supervisors
        CollegeRecord(identifier="EMP-DEAN-01", name="Dr. Suresh Iyer", record_type="supervisor", department="Administration"),
        CollegeRecord(identifier="EMP-VDEAN-02", name="Dr. Meenakshi Sundaram", record_type="supervisor", department="Administration"),
    ]
    db.add_all(records)
    db.commit()

    # 3. Seed Users with default password 'password123'
    default_password_hash = get_password_hash("password123")

    # Students
    student1 = User(
        name="Rahul Sharma",
        email="rahul.sharma@college.edu",
        password_hash=default_password_hash,
        role="student",
        account_type="student",
        status="active",
        identifier="PRN2024101",
        designation="3rd Year B.Tech CSE",
        phone="+91 98765 43210"
    )
    student2 = User(
        name="Priya Patel",
        email="priya.patel@college.edu",
        password_hash=default_password_hash,
        role="student",
        account_type="student",
        status="active",
        identifier="PRN2024102",
        designation="2nd Year B.Tech ECE",
        phone="+91 98765 43211"
    )
    student3 = User(
        name="Aditya Rao",
        email="aditya.rao@college.edu",
        password_hash=default_password_hash,
        role="student",
        account_type="student",
        status="active",
        identifier="PRN2024103",
        designation="4th Year B.Tech IT",
        phone="+91 98765 43212"
    )

    # Faculty
    faculty1 = User(
        name="Dr. Ananya Sen",
        email="ananya.sen@college.edu",
        password_hash=default_password_hash,
        role="faculty",
        account_type="faculty_employee",
        status="active",
        identifier="EMP-FAC-101",
        designation="Associate Professor, CSE",
        phone="+91 98765 43220"
    )
    faculty2 = User(
        name="Prof. Vikram Malhotra",
        email="vikram.malhotra@college.edu",
        password_hash=default_password_hash,
        role="faculty",
        account_type="faculty_employee",
        status="active",
        identifier="EMP-FAC-102",
        designation="Professor & HOD, EE",
        phone="+91 98765 43221"
    )

    # Department Heads
    elec_head = User(
        name="Rajesh Kumar",
        email="elec.head@college.edu",
        password_hash=default_password_hash,
        role="dept_head",
        account_type="dept_head",
        status="active",
        identifier="EMP-ELEC-01",
        department_id=elec_dept.id,
        designation="Chief Electrical Engineer",
        phone="+91 98765 43230"
    )
    it_head = User(
        name="Amitabh Varma",
        email="it.head@college.edu",
        password_hash=default_password_hash,
        role="dept_head",
        account_type="dept_head",
        status="active",
        identifier="EMP-IT-01",
        department_id=it_dept.id,
        designation="Head of IT Infrastructure",
        phone="+91 98765 43231"
    )

    # Department Staff
    elec_staff1 = User(
        name="Sunil Verma",
        email="sunil.elec@college.edu",
        password_hash=default_password_hash,
        role="dept_staff",
        account_type="dept_staff",
        status="active",
        identifier="EMP-ELEC-ST1",
        department_id=elec_dept.id,
        designation="Senior Technician (HVAC & Power)",
        phone="+91 98765 43240"
    )
    elec_staff2 = User(
        name="Ramesh Shinde",
        email="ramesh.elec@college.edu",
        password_hash=default_password_hash,
        role="dept_staff",
        account_type="dept_staff",
        status="active",
        identifier="EMP-ELEC-ST2",
        department_id=elec_dept.id,
        designation="Campus Electrician",
        phone="+91 98765 43241"
    )
    it_staff1 = User(
        name="Neha Gupta",
        email="neha.it@college.edu",
        password_hash=default_password_hash,
        role="dept_staff",
        account_type="dept_staff",
        status="active",
        identifier="EMP-IT-ST1",
        department_id=it_dept.id,
        designation="Network Administrator",
        phone="+91 98765 43250"
    )
    it_staff2 = User(
        name="Karthik Nair",
        email="karthik.it@college.edu",
        password_hash=default_password_hash,
        role="dept_staff",
        account_type="dept_staff",
        status="active",
        identifier="EMP-IT-ST2",
        department_id=it_dept.id,
        designation="Hardware & Wi-Fi Specialist",
        phone="+91 98765 43251"
    )

    # Supervisors
    dean = User(
        name="Dr. Suresh Iyer",
        email="dean@college.edu",
        password_hash=default_password_hash,
        role="supervisor",
        account_type="supervisor",
        status="active",
        identifier="EMP-DEAN-01",
        designation="Dean of Academic & Campus Affairs",
        phone="+91 98765 43299"
    )
    vice_dean = User(
        name="Dr. Meenakshi Sundaram",
        email="vicedean@college.edu",
        password_hash=default_password_hash,
        role="supervisor",
        account_type="supervisor",
        status="active",
        identifier="EMP-VDEAN-02",
        designation="Vice Dean (Infrastructure)",
        phone="+91 98765 43298"
    )

    all_users = [
        student1, student2, student3,
        faculty1, faculty2,
        elec_head, it_head,
        elec_staff1, elec_staff2,
        it_staff1, it_staff2,
        dean, vice_dean
    ]
    db.add_all(all_users)
    db.commit()

    # Link Department Heads
    elec_dept.head_id = elec_head.id
    it_dept.head_id = it_head.id
    db.commit()

    now = datetime.datetime.utcnow()

    # 4. Seed Issues
    # Issue 1: Wi-Fi unavailable in Block A (Shared Issue with multiple affected people)
    issue1 = Issue(
        issue_code="ISS-NET-2026-001",
        title="Wi-Fi connectivity unavailable across 1st Floor wing",
        category="Network / IT",
        department_id=it_dept.id,
        description="The eduroam and Campus-WiFi APs in Block A First Floor are transmitting SSID but refusing DHCP leases. Students are unable to access LMS and submit assignments during labs.",
        building="Block A",
        floor="1st Floor",
        room_number="Wing Corridor & Lab 102",
        priority="high",
        status="in_progress",
        reporter_id=student1.id,
        assigned_to_id=it_staff1.id,
        affected_count=4,
        created_at=now - datetime.timedelta(days=2, hours=3)
    )
    db.add(issue1)
    db.commit()
    db.refresh(issue1)

    # Add participants for Issue 1
    db.add_all([
        IssueParticipant(issue_id=issue1.id, user_id=student1.id),
        IssueParticipant(issue_id=issue1.id, user_id=student2.id),
        IssueParticipant(issue_id=issue1.id, user_id=student3.id),
        IssueParticipant(issue_id=issue1.id, user_id=faculty1.id),
    ])

    # Status history for Issue 1
    db.add_all([
        IssueStatusHistory(issue_id=issue1.id, old_status=None, new_status="submitted", changed_by_id=student1.id, comment="Initial report submitted.", created_at=issue1.created_at),
        IssueStatusHistory(issue_id=issue1.id, old_status="submitted", new_status="assigned", changed_by_id=it_head.id, comment="Assigned to Neha Gupta for switch port investigation.", created_at=issue1.created_at + datetime.timedelta(hours=2)),
        IssueStatusHistory(issue_id=issue1.id, old_status="assigned", new_status="in_progress", changed_by_id=it_staff1.id, comment="Investigating DHCP relay settings on distribution switch A1.", created_at=issue1.created_at + datetime.timedelta(hours=4)),
    ])
    # Comments for Issue 1
    db.add_all([
        IssueComment(issue_id=issue1.id, user_id=it_staff1.id, comment_type="progress", content="We have rebooted AP-A101 and AP-A102. Still verifying gateway routing.", created_at=issue1.created_at + datetime.timedelta(hours=5)),
        IssueComment(issue_id=issue1.id, user_id=student1.id, comment_type="general", content="Thank you for checking. The signal is strong but IP configuration is still failing.", created_at=issue1.created_at + datetime.timedelta(hours=6)),
    ])

    # Issue 2: Classroom fan not working in Block B
    issue2 = Issue(
        issue_code="ISS-ELEC-2026-001",
        title="Ceiling fan bearing rattling loudly and sparking near switch",
        category="Electrical",
        department_id=elec_dept.id,
        description="Ceiling fan 2 in Room 204 produces a high-pitch screeching noise and regulator switch sparks upon rotation. Disturbing ongoing lectures.",
        building="Block B",
        floor="2nd Floor",
        room_number="Room 204",
        priority="medium",
        status="assigned",
        reporter_id=faculty1.id,
        assigned_to_id=elec_staff1.id,
        affected_count=2,
        created_at=now - datetime.timedelta(days=1, hours=6)
    )
    db.add(issue2)
    db.commit()
    db.refresh(issue2)
    db.add(IssueParticipant(issue_id=issue2.id, user_id=faculty1.id))
    db.add(IssueParticipant(issue_id=issue2.id, user_id=student2.id))
    db.add(IssueStatusHistory(issue_id=issue2.id, old_status=None, new_status="submitted", changed_by_id=faculty1.id, comment="Reported by faculty.", created_at=issue2.created_at))
    db.add(IssueStatusHistory(issue_id=issue2.id, old_status="submitted", new_status="assigned", changed_by_id=elec_head.id, comment="Assigned to Sunil Verma with replacement capacitor.", created_at=issue2.created_at + datetime.timedelta(hours=1)))

    # Issue 3: Resolved issue requiring reporter confirmation
    issue3 = Issue(
        issue_code="ISS-ELEC-2026-002",
        title="Tripped miniature circuit breaker in CAD Computer Lab",
        category="Electrical",
        department_id=elec_dept.id,
        description="MCB tripped twice during simulation rendering session. Desktops lost power abruptly.",
        building="Block C",
        floor="2nd Floor",
        room_number="CAD Lab 208",
        priority="high",
        status="resolved",
        reporter_id=student1.id,
        assigned_to_id=elec_staff2.id,
        resolution_notes="Replaced faulty 16A Schneider MCB with 25A unit and balanced load distribution across phases A and B. Tested with all 30 PCs powered.",
        affected_count=3,
        resolved_at=now - datetime.timedelta(hours=1),
        created_at=now - datetime.timedelta(days=1)
    )
    db.add(issue3)
    db.commit()
    db.refresh(issue3)
    db.add_all([
        IssueParticipant(issue_id=issue3.id, user_id=student1.id),
        IssueParticipant(issue_id=issue3.id, user_id=student2.id),
        IssueParticipant(issue_id=issue3.id, user_id=faculty1.id),
    ])
    # Resolution Notification to Student1 (Rahul Sharma)
    db.add(Notification(
        user_id=student1.id,
        issue_id=issue3.id,
        title=f"Resolution Confirmation Needed: {issue3.issue_code}",
        message=f"The Electrical issue you reported in {issue3.building}, {issue3.room_number} has been resolved by {elec_dept.name}. Please confirm whether it is working properly.",
        notification_type="resolution_confirmation",
        action_type="confirm_resolution"
    ))

    db.commit()
    db.close()
    print("Database successfully seeded with realistic campus records and demo scenarios.")

if __name__ == "__main__":
    seed_database()
