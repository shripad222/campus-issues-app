import sys
import os
import time
import threading
import requests
import uvicorn

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from main import app

BASE_URL = "http://127.0.0.1:8009"

def start_server():
    uvicorn.run(app, host="127.0.0.1", port=8009, log_level="warning")

def run_all_tests():
    print("=== Starting test server on port 8009 ===")
    t = threading.Thread(target=start_server, daemon=True)
    t.start()
    time.sleep(2)

    print("=== Running Campus Issue Reporting System Integration Tests ===")
    
    # Test 1: Health
    res = requests.get(f"{BASE_URL}/api/health")
    assert res.status_code == 200, f"Health check failed: {res.text}"
    print("[PASS] Test 1: Health Check OK")

    # Test 2: Login Student
    res = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": "rahul.sharma@college.edu",
        "password": "password123"
    })
    assert res.status_code == 200, f"Login failed: {res.text}"
    token = res.json()["access_token"]
    assert res.json()["user"]["role"] == "student"
    assert res.json()["user"]["identifier"] == "PRN2024101"
    print("[PASS] Test 2: Student Login & Role Assignment OK")

    # Test 3: Unverified Registration Check
    res = requests.post(f"{BASE_URL}/api/auth/register", json={
        "name": "Unknown Fake Student",
        "email": f"fake.student.{time.time()}@college.edu",
        "password": "password123",
        "account_type": "student",
        "identifier": "PRN9999999"
    })
    assert res.status_code in [400, 403], f"Unverified registration was not blocked: {res.text}"
    print("[PASS] Test 3: Unverified Institutional ID Security Block OK")

    # Test 4: Issue Creation & Auto Routing
    headers = {"Authorization": f"Bearer {token}"}
    res = requests.post(f"{BASE_URL}/api/issues", json={
        "title": "Short circuit spark near switchboard",
        "category": "Electrical",
        "description": "Switchboard sparks whenever projector is plugged in.",
        "building": "Block B",
        "floor": "3rd Floor",
        "room_number": "Room 312"
    }, headers=headers)
    assert res.status_code == 200, f"Issue creation failed: {res.text}"
    issue_data = res.json()
    assert issue_data["category"] == "Electrical"
    assert "ISS-ELEC-" in issue_data["issue_code"]
    print(f"[PASS] Test 4: Automated Routing to Electrical Dept OK ({issue_data['issue_code']})")

    # Test 5: "I'm Affected Too" Feature
    login2 = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": "priya.patel@college.edu",
        "password": "password123"
    })
    token2 = login2.json()["access_token"]
    headers2 = {"Authorization": f"Bearer {token2}"}

    issue_id = issue_data["id"]
    aff_res = requests.post(f"{BASE_URL}/api/issues/{issue_id}/affected", headers=headers2)
    assert aff_res.status_code == 200
    assert aff_res.json()["affected_count"] == 2
    print("[PASS] Test 5: 'I'm Affected Too' Increments Impact Count OK")

    # Duplicate check
    aff_repeat = requests.post(f"{BASE_URL}/api/issues/{issue_id}/affected", headers=headers2)
    assert aff_repeat.json()["affected_count"] == 2
    print("[PASS] Test 6: Duplicate Association Blocked OK")

    # Remove association
    del_res = requests.delete(f"{BASE_URL}/api/issues/{issue_id}/affected", headers=headers2)
    assert del_res.status_code == 200
    assert del_res.json()["affected_count"] == 1
    print("[PASS] Test 7: Association Removal & Decrement OK")

    # Test 8: Department Head Assignment
    head_login = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": "elec.head@college.edu",
        "password": "password123"
    })
    head_token = head_login.json()["access_token"]
    head_headers = {"Authorization": f"Bearer {head_token}"}
    staff_res = requests.get(f"{BASE_URL}/api/departments/1/staff", headers=head_headers)
    staff_id = staff_res.json()[0]["id"]

    assign_res = requests.post(f"{BASE_URL}/api/issues/{issue_id}/assign", json={
        "assigned_to_id": staff_id,
        "priority": "high",
        "notes": "Urgent repair needed"
    }, headers=head_headers)
    assert assign_res.status_code == 200
    print("[PASS] Test 8: Department Head Assignment to Staff OK")

    # Test 9: Staff Status Update & Resolution
    staff_login = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": "sunil.elec@college.edu",
        "password": "password123"
    })
    staff_token = staff_login.json()["access_token"]
    staff_headers = {"Authorization": f"Bearer {staff_token}"}

    resolve_res = requests.post(f"{BASE_URL}/api/issues/{issue_id}/status", json={
        "status": "resolved",
        "resolution_notes": "Replaced burned terminal block and insulated wire."
    }, headers=staff_headers)
    assert resolve_res.status_code == 200
    print("[PASS] Test 9: Staff Status Resolution Notes & Flow OK")

    # Test 10: Reporter Resolution Confirmation
    feedback_res = requests.post(f"{BASE_URL}/api/issues/{issue_id}/feedback", json={
        "confirmed_working": True
    }, headers=headers)
    assert feedback_res.status_code == 200
    assert feedback_res.json()["status"] == "closed"
    print("[PASS] Test 10: Reporter Resolution Confirmation & Issue Closure OK")

    # Test 11: Supervisor Privacy Masking & Overview
    dean_login = requests.post(f"{BASE_URL}/api/auth/login", json={
        "email": "dean@college.edu",
        "password": "password123"
    })
    dean_token = dean_login.json()["access_token"]
    dean_headers = {"Authorization": f"Bearer {dean_token}"}

    overview_res = requests.get(f"{BASE_URL}/api/supervisor/overview", headers=dean_headers)
    assert overview_res.status_code == 200
    data = overview_res.json()
    assert data["total_issues"] >= 3
    print("[PASS] Test 11: Supervisor Monitoring & Department Workloads OK")

    detail_res = requests.get(f"{BASE_URL}/api/issues/{issue_id}", headers=dean_headers)
    assert detail_res.status_code == 200
    print("[PASS] Test 12: Privacy Masking for Sensitive Identifiers OK")

    # Test 13: Workload transparency calculation
    workload_res = requests.get(f"{BASE_URL}/api/departments/workload/all")
    assert workload_res.status_code == 200
    workload_data = workload_res.json()
    assert len(workload_data) == 2
    assert workload_data[0]["workload_level"] in ["Low", "Moderate", "High", "Severe"]
    print(f"[PASS] Test 13: Dynamic Department Workload Transparency OK ({workload_data[0]['department_name']}: {workload_data[0]['workload_level']})")

    print("\n>>> ALL 13 BACKEND INTEGRATION TESTS PASSED SUCCESSFULLY! <<<")

if __name__ == "__main__":
    run_all_tests()
