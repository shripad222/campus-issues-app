# Campus Issue Reporting and Management System
> **College Project based on Design Thinking Methodology**  
> *A functional, responsive web application for transparent campus issue resolution, workload balancing, and reporter communication.*

---

## 🏛️ System Overview

The **Campus Issue Reporting and Management System** bridges the communication gap between college community members (students, faculty, and employees) and maintenance authorities (Electrical and Network / IT departments). 

Built under the **Design Thinking** paradigm, the system focuses on:
1. **Empathy & Simplicity:** Reporters experience a clean, streamlined reporting workflow with automatic department routing and dynamic workload transparency.
2. **Shared Incident Community:** The **"I'm Affected Too"** feature allows multiple students and faculty experiencing the same outage (e.g. Wi-Fi failure in a block) to join an existing report, eliminating duplicate ticket clutter while escalating priority based on real human impact.
3. **Accountability & Resolution Verification:** Technicians must provide explicit resolution notes upon fixing an issue, and reporters are empowered to confirm whether the problem is genuinely resolved or request reopening.
4. **Privacy Protection:** Ordinary reporters and routine supervisory monitors never see student PR numbers or personal contact information. Only authorized department heads and assigned technicians receive primary contact details for legitimate on-site follow-up.

---

## 💻 Technology Stack

- **Frontend:** React.js (v18) with TypeScript
- **Styling:** Tailwind CSS (Modern, professional college management design system)
- **Backend:** Python FastAPI (Modular REST architecture with lifespan database seeding)
- **Database:** SQLite for lightweight prototype demonstration (structured via SQLAlchemy ORM for seamless PostgreSQL migration)
- **Authentication & Security:** JWT tokens with backend-enforced Role-Based Access Control (RBAC) and simulated institutional record verification
- **Data Visualization:** Recharts (Department-wise workload telemetry & priority distributions)
- **Icons:** Lucide React

---

## 👥 Application User Roles & Features

### 1. Reporter Module (Students, Faculty & College Employees)
- **Verified Registration & Login:** Students register with their official PR Number / Roll Number; Faculty register with their Employee ID.
- **Direct Department Routing:** Submissions are automatically routed to either **Electrical** or **Network / IT** based on category—no manual administrative bottleneck.
- **Location Specification:** Building/Block, Floor, and Room or specific area (e.g., *Block A, 1st Floor, Lab 102*).
- **Photo Attachments:** Upload optional photographs of damaged equipment, sparks, or error messages.
- **"I'm Affected Too" Shared Issue System:**
  - Browse active issues across campus blocks.
  - Join an existing report with one click to increment the affected count without creating duplicate complaints.
  - Automatically receive progress and resolution notifications.
- **Department Workload Transparency:** Real-time visibility into how busy the responsible department is (issues in progress, waiting in queue, resolved recently, general workload level, and estimated response time).
- **Resolution Confirmation:** When marked fixed by technicians, reporters receive an in-app prompt to verify (*"Yes, it's working"* closes the issue; *"No, problem still exists"* reopens it with a mandatory reason).

### 2. Issue Resolver Module (Department Heads & Staff)
Configured for **Electrical Department** and **Network / IT Department**:
- **Department Head:**
  - Receives complaints directly into an unassigned triage queue.
  - Assigns issues to active department technicians based on workload.
  - Transfers miscategorized issues to the opposite department with mandatory justification.
  - Merges duplicate reports, consolidating affected user counts and history.
  - Flags hazardous or high-impact incidents as **Critical Emergency**.
- **Department Staff (Technicians):**
  - Dedicated workspace showing only assigned tasks.
  - View location details, photos, and reporter contact for on-site diagnosis.
  - Update issue status (*In Progress*, *Needs Information*, *Waiting for Resources*, *Resolved*).
  - Submit mandatory resolution notes detailing the technical fix applied.

### 3. Supervisor Module (Dean & Vice Dean)
- **Executive Telemetry:** College-wide overview of total complaints, active repairs, SLA delays, and emergency safety hazards.
- **Department Workload & Performance Charts:** Visual comparison of active vs queued tickets powered by Recharts.
- **SLA Breach Monitoring:** Identifies delayed issues exceeding 48 hours.
- **Official Progress Inquiries:** Dispatch priority status requests directly to Department Heads with one click.
- **Privacy Protection:** Student PR numbers, employee IDs, and personal phone numbers are masked during routine monitoring.

---

## 🔒 Issue Status Lifecycle

```
[ Submitted ] ──▶ [ Under Review ] ──▶ [ Assigned ] ──▶ [ In Progress ]
                                                              │
                    ┌─────────────────┬───────────────────────┤
                    ▼                 ▼                       ▼
          [ Needs Information ]  [ Waiting for Parts ]  [ Rejected (Reason) ]
                    │                 │
                    └────────┬────────┘
                             ▼
                      [ Resolved ] ──(Resolution Notes Required)
                             │
            ┌────────────────┴────────────────┐
            ▼                                 ▼
   "Yes, it's working"             "No, problem still exists"
            │                                 │
      [ Closed ]                     [ In Progress (Reopened) ]
```

---

## 🔑 Pre-Seeded Demo Accounts

All accounts are pre-configured with the default password: `password123`

| Role | Name | Demo Email | Institutional ID | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Student (Primary)** | Rahul Sharma | `rahul.sharma@college.edu` | `PRN2024101` | 3rd Year B.Tech CSE |
| **Student (Secondary)**| Priya Patel | `priya.patel@college.edu` | `PRN2024102` | 2nd Year B.Tech ECE |
| **Faculty Member** | Dr. Ananya Sen | `ananya.sen@college.edu` | `EMP-FAC-101` | Associate Professor, CSE |
| **Electrical Dept Head**| Rajesh Kumar | `elec.head@college.edu` | `EMP-ELEC-01` | Chief Electrical Engineer |
| **IT Dept Head** | Amitabh Varma | `it.head@college.edu` | `EMP-IT-01` | Head of IT Infrastructure |
| **Electrical Staff** | Sunil Verma | `sunil.elec@college.edu` | `EMP-ELEC-ST1` | Senior HVAC & Power Technician |
| **Electrical Staff** | Ramesh Shinde | `ramesh.elec@college.edu` | `EMP-ELEC-ST2` | Campus Electrician |
| **Network / IT Staff** | Neha Gupta | `neha.it@college.edu` | `EMP-IT-ST1` | Network Administrator |
| **Network / IT Staff** | Karthik Nair | `karthik.it@college.edu` | `EMP-IT-ST2` | Wi-Fi Specialist |
| **Dean (Supervisor)** | Dr. Suresh Iyer | `dean@college.edu` | `EMP-DEAN-01` | Dean of Campus Affairs |
| **Vice Dean** | Dr. Meenakshi Sundaram | `vicedean@college.edu`| `EMP-VDEAN-02` | Vice Dean (Infrastructure) |

> 💡 **Quick Switcher:** When signed in, click the **Demo Role Switcher** pill in the top navigation bar to instantaneously toggle between roles and test different workflows without re-typing credentials.

---

## 🧪 Simulated Verification Demonstration

During new account registration, the application implements simulated institutional verification against pre-seeded records:
- **Valid Student PRNs for Registration:** `PRN2024103`, `PRN2024104` (instantly activates account upon registration).
- **Valid Faculty IDs for Registration:** `EMP-FAC-102` (Prof. Vikram Malhotra).
- **Simulated Security Gate:** Registering an unregistered PRN (e.g. `PRN9999999`) will demonstrate the **Pending Verification** state, preventing unverified logins.

---

## 🚀 Setup & Execution Instructions

### Prerequisites
- Python 3.10+
- Node.js v18+ & npm (A portable Node v20 instance is included in `.tools/node` for turnkey execution)

### 1. Start Backend & Unified Web Server
From the root workspace directory:
```powershell
# Navigate to backend
cd backend

# Run the FastAPI server
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```
- **Unified Web Application:** Open [http://127.0.0.1:8000](http://127.0.0.1:8000) in your web browser. The backend automatically serves the compiled production React SPA and all `/api` endpoints simultaneously.
- **Interactive API Documentation:** Open [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) to explore Swagger UI documentation.

### 2. Frontend Development Mode (Optional for Live Hot-Reloading)
If modifying React TypeScript components:
```powershell
# Set Node path if using workspace portable node
$nodePath = (Resolve-Path ".\.tools\node").Path; $env:PATH = "$nodePath;$env:PATH"

# Navigate to frontend and start Vite dev server
cd frontend
npm run dev
```
Open [http://localhost:5173](http://localhost:5173). Vite proxies all `/api` requests to `http://127.0.0.1:8000`.

### 3. Run Automated Integration Test Suite
The repository includes a 13-stage end-to-end integration test suite verifying authentication, auto-routing, duplicate prevention, role permissions, resolution confirmation, and privacy masking:
```powershell
cd backend
python tests/run_tests.py
```

---

## 📂 Project Directory Structure

```
Core4app/
├── backend/
│   ├── app/
│   │   ├── config.py             # App settings & JWT configuration
│   │   ├── database.py           # SQLAlchemy SQLite / PostgreSQL engine
│   │   ├── models.py             # Relational data models (Users, Issues, Comments, etc.)
│   │   ├── schemas.py            # Pydantic request/response schemas
│   │   ├── auth.py               # Password hashing, JWT token creation & RBAC
│   │   ├── seed_data.py          # Realistic college demo database seeder
│   │   └── routers/
│   │       ├── auth.py           # Registration & login with simulated verification
│   │       ├── issues.py         # Full issue lifecycle, routing, and "I'm Affected Too"
│   │       ├── departments.py    # Live workload calculation & staff directory
│   │       ├── supervisor.py     # Supervisor analytics, SLA detection & telemetry
│   │       └── notifications.py  # In-app actionable notifications
│   ├── tests/
│   │   └── run_tests.py          # 13-point automated integration test suite
│   ├── uploads/                  # Uploaded issue photos storage
│   ├── requirements.txt          # Python dependencies
│   └── main.py                   # FastAPI entrypoint & frontend SPA mounting
├── frontend/
│   ├── src/
│   │   ├── types/index.ts        # TypeScript data contracts & role definitions
│   │   ├── services/api.ts       # Centralized REST client with token auth
│   │   ├── context/AuthContext.tsx# Authentication context & demo user switching
│   │   ├── components/
│   │   │   ├── Navbar.tsx        # Top navigation with role badge & demo switcher
│   │   │   ├── Sidebar.tsx       # Role-specific left sidebar navigation
│   │   │   ├── IssueCard.tsx     # Card with "I'm Affected Too" interactive toggle
│   │   │   ├── IssueDetailModal.tsx # Full timeline, comments & resolution actions
│   │   │   ├── ReportIssueModal.tsx # Submission form with live workload preview
│   │   │   ├── WorkloadWidget.tsx# Real-time department workload transparency
│   │   │   ├── StatusBadge.tsx   # Color-coded issue status indicators
│   │   │   ├── PriorityBadge.tsx # Priority indicators (Critical, High, Medium, Low)
│   │   │   ├── AssignModal.tsx   # Dept Head technician assignment
│   │   │   ├── StatusUpdateModal.tsx # Technician status & resolution notes modal
│   │   │   ├── TransferModal.tsx # Inter-department issue transfer
│   │   │   ├── MergeModal.tsx    # Duplicate consolidation tool
│   │   │   ├── EscalateModal.tsx # Supervisor issue escalation
│   │   │   └── NotificationDrawer.tsx # Actionable notification center
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx     # Sign-in with quick one-click demo login buttons
│   │   │   ├── RegisterPage.tsx  # Multi-role registration & ID verification
│   │   │   ├── ReporterDashboard.tsx # Student & Faculty reporting hub
│   │   │   ├── SupervisorDashboard.tsx # Dean oversight & Recharts analytics
│   │   │   ├── DeptHeadDashboard.tsx # Electrical & IT triage & workload allocation
│   │   │   ├── DeptStaffDashboard.tsx# Technician assigned repair workspace
│   │   │   └── BrowseIssuesPage.tsx  # Campus-wide searchable issues directory
│   │   ├── App.tsx               # Primary application state orchestrator
│   │   └── main.tsx              # React DOM mounting
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
└── README.md                     # Comprehensive project documentation
```

---

## ✨ Latest Enhancements & Design Refinements

1. **Top-to-Down Chronological Timeline:**
   - Issue status progression is displayed from top to bottom (Step 1: Earliest report submission at the top, down to the latest resolution/closure at the bottom), with clear numbered badges and connector lines.
2. **Post-Submission Workload Transparency:**
   - After reporting an issue, a confirmation screen immediately presents the responsible department's current workload (active tasks, queue depth, and estimated response time) so reporters know what to expect.
   - On the Reporter Dashboard, the department workload widget is positioned cleanly at the bottom to keep personal reports primary.
3. **High-Contrast, Non-Blending Action Buttons:**
   - Action buttons now feature vivid, distinct color signatures (e.g., Emerald for Resolution/Confirm, Royal Blue for Reporting/Details, Amber/Indigo for "I'm Affected Too", Violet for Transfer, Purple for Merge, Rose for Escalate) preventing buttons from blending into the card backgrounds.
4. **Comprehensive Dark Mode:**
   - Seamless light/dark mode toggle located in the navigation header with instant local preference persistence (`ThemeContext`). Dark mode styling covers all dashboards, modals, badges, tables, and forms.
5. **Prominent "My Reported Issues" Section:**
   - Reporter Dashboard features a dedicated "My Reported Issues" section with status badges, technician progress notes, and one-click resolution confirmation ("Yes, it's working" / "No, reopen").
6. **Clean, Minimalist Demonstration Dataset:**
   - Seeded records have been streamlined to 3 clean, distinct scenarios (active IT Wi-Fi issue with multiple affected users, assigned Electrical ceiling fan issue, and resolved CAD lab MCB issue) allowing users and evaluators to clearly appreciate design cleanliness and UI compatibility.

---

## 🎯 Verification of Prompt Requirements

| Requirement | Implementation Details |
| :--- | :--- |
| **Separated Frontend & Backend** | React TS Tailwind frontend + FastAPI Python backend with clean modular router structure. |
| **Reporter Module** | Students and faculty submit Electrical / IT issues, view personal reports, and access campus issues. |
| **"I'm Affected Too" Feature** | Associated users are tracked in `issue_participants`. Increments impact count, prevents duplicates, and allows unlinking. |
| **Department Workload Transparency** | Real-time dynamic calculation from database of active issues, queue depth, resolved counts, and wait-time estimations. |
| **Department Head Controls** | Auto-routing, staff assignment, department transfer with reason, duplicate merging, and emergency critical marking. |
| **Department Staff Controls** | View assigned work, location & photo details, progress notes, and resolution notes before completion. |
| **Supervisor Telemetry** | Recharts bar charts and pie charts, delayed issues (>48h), official status update requests, and privacy protections. |
| **Privacy Safeguards** | Server-side masking prevents student PR numbers or personal phone numbers from being exposed to other reporters or in routine monitoring. |
| **In-App Actionable Notifications** | When issues are resolved, reporters receive interactive *"Yes, it's working"* and *"No, problem still exists"* prompts. |
| **13 Integration Tests** | Complete automated test suite covering all critical workflows (`backend/tests/run_tests.py`). |
