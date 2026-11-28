# Campus Issue Reporting & Management System
## Examiner & Viva Presentation Script & Demonstration Walkthrough

> **Note for Presenter:** This guide contains your step-by-step oral script, demonstration sequence, and back-end explanation to deliver a polished, professional evaluation in front of professors without cluttering the app UI with "demo" labels.

---

### Key Presentation Theme:
*"Our solution is not just another basic complaint form. It is a full-featured campus operations platform built using Design Thinking principles: privacy-preserving student identity protection, collective impact aggregation to prevent duplicate tickets, and live automated triage directly to maintenance heads."*

---

## Part 1: Architecture & Technology Rationale (1-Minute Opening)

1. **Frontend**: React 18 + TypeScript + Tailwind CSS built with Vite as a Progressive Web App (PWA).
2. **Backend**: Python FastAPI with asynchronous non-blocking request handlers and Pydantic v2 data validation.
3. **Database**: Decoupled SQLAlchemy 2.0 ORM with ACID-compliant relational schemas.
4. **Security**: PyJWT HMAC-SHA256 authenticated bearer tokens paired with 12-round bcrypt cryptographic password hashing.
5. **Mobile Readiness**: Responsive viewport design with native mobile bottom navigation and real-time HTTP/2 Cloudflare tunneling for live mobile phone access.

---

## Part 2: Step-by-Step Live Demonstration Sequence

### Step 1: Live Institutional Registration & Administrative Gatekeeper
* **What you say to professors:**
  > *"To ensure only genuine campus community members access the reporting system, we implemented an institutional verification gatekeeper. Watch what happens when a new student or faculty registers."*
* **What you do:**
  1. Click **"Register Here"** on the login screen.
  2. Select **"Student"** or **"Faculty"**.
  3. Enter any real or demo name (e.g. `Shripad Chodankar`), email (`shripad@unigoa`), and PRN (`202300098`).
  4. Select **"Standard Administrative Verification"** (Queues the registration for Dean approval).
  5. Click **"Verify Institutional ID & Complete Registration"**.
  6. The system alerts that the account is held in the verification queue awaiting executive approval.

### Step 2: Executive Approval as Dean / Campus Supervisor
* **What you say to professors:**
  > *"Now, let's look at the institutional oversight view. The Campus Dean has real-time operational visibility over delayed tickets, workload charts, and pending identity verifications."*
* **What you do:**
  1. Log in or switch to the **Dean account** (`dean@college.edu` / `password123` or via the top-right profile switcher).
  2. Scroll to the **"Institutional Credential Verification & Approvals Queue"**.
  3. Point out the new student's registration showing their PR number.
  4. Click the green button: **"Approve & Activate"**.
  5. The student account is now unlocked and officially certified for campus access!

### Step 3: Reporting an Issue with Automated Department Routing
* **What you say to professors:**
  > *"Students and faculty shouldn't have to navigate bureaucratic college departmental hierarchies. Our machine intake automatically routes tickets to the right maintenance division based on issue taxonomy."*
* **What you do:**
  1. Switch to your student account (`Shripad Chodankar`).
  2. Click **"+ Report New Issue"**.
  3. Select **Electrical Department** &rarr; enter Title: *"Ceiling fan sparking in Lab 304"*, Building: *Block A*, Room: *Room 304*.
  4. Click **"Submit Official Campus Issue Report"**.
  5. Point out the post-submission screen showing the **Department Workload Transparency widget** (showing current backlog and estimated wait time).

### Step 4: Collective Impact ("I'm Affected Too") & Auto-Priority Escalation
* **What you say to professors:**
  > *"In existing systems, if 30 students encounter a broken projector, 30 duplicate tickets are created, creating immense administrative clutter. We solved this with 'I'm Affected Too' collective voting."*
* **What you do:**
  1. Click **"Browse Campus Issues"**.
  2. Switch to another student account (e.g. `Priya Patel`).
  3. Find the report created by Shripad and click **"I'm Affected Too"**.
  4. Watch the affected count increment and the priority badge automatically upgrade from **Medium** to **High** or **Critical** without any human delay!

### Step 5: Privacy-Preserving PRN Masking
* **What you say to professors:**
  > *"Students often fear academic retaliation when reporting infrastructure faults in faculty or laboratory spaces. We engineered cryptographic PRN masking so student identities are masked publicly (`20****98`) while remaining fully auditable by department heads."*
* **What you do:**
  1. Open the issue details modal and point out the masked student PR number.

### Step 6: Department Head Assignment & Technician Sign-Off
* **What you say to professors:**
  > *"Now let's switch to the Electrical Department Head. They see only the tickets routed to their division, assess technician workloads, and dispatch work."*
* **What you do:**
  1. Switch to **Electrical Head (Rajesh)**.
  2. Open the ticket and click **"Assign Staff"** &rarr; select **Sunil (Technician)**.
  3. Switch to **Sunil (Technician)**: show the issue appearing in his active repair queue.
  4. Click **"Update Status / Resolve"** &rarr; enter diagnostic notes (*"Replaced burnt copper coil and tested safely"*) &rarr; mark **Resolved**.
  5. Switch back to **Shripad**: show the green prompt asking the student to verify the physical fix and confirm resolution.

---

## Part 3: Anticipated Professor Viva Questions & Model Answers

### Q1: "How did you prevent duplicate submissions for the same breakdown?"
**Answer:**
> *"Instead of creating redundant rows in the issues table, we created an `issue_affected_users` association table. When another student encounters an already-reported breakdown, clicking 'I'm Affected Too' inserts a unique pair `(issue_id, user_id)` with a unique constraint. If the user already joined, duplicate votes are rejected at the database level. As count thresholds cross 4 and 10, priority auto-escalates to High and Critical."*

### Q2: "How is security and role-based access enforced?"
**Answer:**
> *"We use stateless HMAC-SHA256 signed JSON Web Tokens (JWT). When a user logs in, their password is verified against 12-round bcrypt hashes. Each API endpoint uses FastAPI dependency injection with `require_role(...)`. For example, only the `dept_head` role can invoke `/api/issues/{id}/assign`, while technician status logs are restricted to `dept_staff`."*

### Q3: "Can this system run across any phone or outside college Wi-Fi?"
**Answer:**
> *"Yes. We built the client as a Progressive Web App (PWA) with installable web manifest metadata. To demonstrate it across cellular 4G/5G networks, we multiplex outbound traffic through an encrypted HTTP/2 Cloudflare tunnel directly to our ASGI server on port 8000, providing an instant trusted SSL certificate without router port forwarding."*
