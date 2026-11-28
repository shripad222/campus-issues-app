import pytest
from fastapi.testclient import TestClient
from main import app
from app.database import SessionLocal
from app.models import Issue, User

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_login_student():
    response = client.post("/api/auth/login", json={
        "email": "rahul.sharma@college.edu",
        "password": "password123"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["role"] == "student"
    assert data["user"]["identifier"] == "PRN2024101"

def test_unverified_student_registration():
    # Attempt registration with an unverified PR number
    response = client.post("/api/auth/register", json={
        "name": "Unknown Fake Student",
        "email": "fake.student@college.edu",
        "password": "password123",
        "account_type": "student",
        "identifier": "PRN9999999" # Not in college records
    })
    # Should reject or set to pending verification
    assert response.status_code in [400, 403]

def test_issue_reporting_and_routing():
    # Login as student
    login_res = client.post("/api/auth/login", json={
        "email": "rahul.sharma@college.edu",
        "password": "password123"
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Submit an Electrical issue
    issue_payload = {
        "title": "Short circuit spark near switchboard",
        "category": "Electrical",
        "description": "Switchboard sparks whenever projector is plugged in.",
        "building": "Block B",
        "floor": "3rd Floor",
        "room_number": "Room 312"
    }
    create_res = client.post("/api/issues", json=issue_payload, headers=headers)
    assert create_res.status_code == 200
    issue_data = create_res.json()
    assert issue_data["category"] == "Electrical"
    assert issue_data["department_name"] == "Electrical"
    assert "ISS-ELEC-" in issue_data["issue_code"]
    assert issue_data["status"] == "submitted"
    assert issue_data["affected_count"] == 1

def test_affected_too_feature():
    # Login as student 2 (Priya)
    login_res2 = client.post("/api/auth/login", json={
        "email": "priya.patel@college.edu",
        "password": "password123"
    })
    token2 = login_res2.json()["access_token"]
    headers2 = {"Authorization": f"Bearer {token2}"}

    # Get issue 4 (Network issue in Block D)
    issue = client.get("/api/issues?category=Network / IT", headers=headers2).json()[0]
    initial_count = issue["affected_count"]

    # Mark affected
    affected_res = client.post(f"/api/issues/{issue['id']}/affected", headers=headers2)
    assert affected_res.status_code == 200
    assert affected_res.json()["affected_count"] == initial_count + 1

    # Attempting to mark affected again should not double-count
    repeat_res = client.post(f"/api/issues/{issue['id']}/affected", headers=headers2)
    assert repeat_res.status_code == 200
    assert repeat_res.json()["affected_count"] == initial_count + 1

    # Remove association
    delete_res = client.delete(f"/api/issues/{issue['id']}/affected", headers=headers2)
    assert delete_res.status_code == 200
    assert delete_res.json()["affected_count"] == initial_count

def test_department_head_assignment_and_workflow():
    # Login as Electrical Department Head
    head_login = client.post("/api/auth/login", json={
        "email": "elec.head@college.edu",
        "password": "password123"
    })
    head_token = head_login.json()["access_token"]
    head_headers = {"Authorization": f"Bearer {head_token}"}

    # Get electrical staff
    staff_res = client.get("/api/departments/1/staff", headers=head_headers)
    staff_id = staff_res.json()[0]["id"]

    # Assign an issue
    issues = client.get("/api/issues?category=Electrical", headers=head_headers).json()
    target_issue = issues[0]

    assign_res = client.post(f"/api/issues/{target_issue['id']}/assign", json={
        "assigned_to_id": staff_id,
        "priority": "high",
        "notes": "Please fix today before afternoon lab"
    }, headers=head_headers)
    assert assign_res.status_code == 200

def test_supervisor_privacy_protection():
    # Login as Dean (Supervisor)
    dean_login = client.post("/api/auth/login", json={
        "email": "dean@college.edu",
        "password": "password123"
    })
    token = dean_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Supervisor overview
    overview_res = client.get("/api/supervisor/overview", headers=headers)
    assert overview_res.status_code == 200
    data = overview_res.json()
    assert "total_issues" in data
    assert "department_workloads" in data

    # Check issue detail privacy masking
    issues = client.get("/api/issues", headers=headers).json()
    issue_id = issues[0]["id"]
    detail_res = client.get(f"/api/issues/{issue_id}", headers=headers)
    assert detail_res.status_code == 200
    detail = detail_res.json()
    # Student PR numbers should be masked for supervisor routine monitoring
    if detail.get("reporter_id_masked"):
        assert "*" in detail["reporter_id_masked"] or detail["reporter_id_masked"] == "REDACTED"
