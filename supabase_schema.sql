-- ==============================================================
-- CAMPUS ISSUE REPORTING & MANAGEMENT SYSTEM
-- SUPABASE POSTGRESQL SCHEMA & INITIAL SEED DATA
-- ==============================================================

-- 1. DEPARTMENTS TABLE
CREATE TABLE IF NOT EXISTS public.departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    code VARCHAR(20) UNIQUE NOT NULL,
    description TEXT,
    contact_email VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. USERS TABLE
CREATE TABLE IF NOT EXISTS public.users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    identifier VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL, -- 'student', 'faculty', 'dept_head', 'dept_staff', 'supervisor'
    hashed_password VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    is_approved BOOLEAN DEFAULT TRUE NOT NULL,
    department_id INTEGER REFERENCES public.departments(id) ON DELETE SET NULL,
    designation VARCHAR(100),
    phone VARCHAR(20),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. ISSUES TABLE
CREATE TABLE IF NOT EXISTS public.issues (
    id SERIAL PRIMARY KEY,
    issue_code VARCHAR(30) UNIQUE NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    building VARCHAR(100) NOT NULL,
    floor VARCHAR(50) NOT NULL,
    room_number VARCHAR(50) NOT NULL,
    status VARCHAR(30) DEFAULT 'submitted' NOT NULL, -- 'submitted', 'assigned', 'in_progress', 'waiting_for_resources', 'resolved', 'closed', 'rejected'
    priority VARCHAR(20) DEFAULT 'medium' NOT NULL, -- 'low', 'medium', 'high', 'critical'
    affected_count INTEGER DEFAULT 1 NOT NULL,
    reporter_id INTEGER REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    department_id INTEGER REFERENCES public.departments(id) ON DELETE SET NULL,
    assigned_to_id INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
    resolution_notes TEXT,
    photo_url TEXT,
    primary_issue_id INTEGER REFERENCES public.issues(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. ISSUE AFFECTED USERS TABLE (Tracks 'I am Affected Too')
CREATE TABLE IF NOT EXISTS public.issue_affected_users (
    id SERIAL PRIMARY KEY,
    issue_id INTEGER REFERENCES public.issues(id) ON DELETE CASCADE NOT NULL,
    user_id INTEGER REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_issue_user_affected UNIQUE (issue_id, user_id)
);

-- 5. ISSUE UPDATES / AUDIT LOG TABLE
CREATE TABLE IF NOT EXISTS public.issue_updates (
    id SERIAL PRIMARY KEY,
    issue_id INTEGER REFERENCES public.issues(id) ON DELETE CASCADE NOT NULL,
    author_id INTEGER REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    update_type VARCHAR(30) NOT NULL, -- 'status_change', 'comment', 'assignment', 'escalation', 'transfer'
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.notifications (
    id SERIAL PRIMARY KEY,
    recipient_id INTEGER REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    issue_id INTEGER REFERENCES public.issues(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(30) NOT NULL,
    is_read BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ENABLE ROW LEVEL SECURITY (RLS) FOR OPEN PUBLIC ACCESS (Client Mode)
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_affected_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read-write for departments" ON public.departments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read-write for users" ON public.users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read-write for issues" ON public.issues FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read-write for issue_affected_users" ON public.issue_affected_users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read-write for issue_updates" ON public.issue_updates FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read-write for notifications" ON public.notifications FOR ALL USING (true) WITH CHECK (true);

-- SEED DEPARTMENTS
INSERT INTO public.departments (id, name, code, description, contact_email) VALUES
(1, 'Electrical', 'ELEC', 'Handles lighting, air conditioning, lab wiring, elevators, and campus power distribution.', 'electrical@unigoa.ac.in'),
(2, 'Network / IT', 'NET', 'Maintains campus Wi-Fi access points, fiber backbones, lab computer systems, and server networks.', 'it.network@unigoa.ac.in')
ON CONFLICT (id) DO NOTHING;

-- SEED USERS (Password for all: password123)
-- bcrypt hash: $2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW
INSERT INTO public.users (id, email, identifier, name, role, hashed_password, is_active, is_approved, department_id, designation, phone) VALUES
(1, 'shripad@unigoa', '202300098', 'Shripad Chodankar', 'student', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', true, true, NULL, 'B.Tech CSE - Final Year', '+91 98765 43210'),
(2, 'rahul.sharma@college.edu', '202300045', 'Rahul Sharma', 'student', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', true, true, NULL, 'B.Tech Mechanical', '+91 98221 00001'),
(3, 'priya.patel@college.edu', '202300067', 'Priya Patel', 'student', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', true, true, NULL, 'B.Tech IT - 3rd Year', '+91 98221 00002'),
(4, 'ananya.sen@college.edu', 'FAC001', 'Dr. Ananya Sen', 'faculty', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', true, true, NULL, 'Associate Professor, CS Dept', '+91 98221 00003'),
(5, 'elec.head@college.edu', 'EMP-ELEC-01', 'Rajesh Kulkarni', 'dept_head', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', true, true, 1, 'Head of Electrical Maintenance', '+91 98221 00004'),
(6, 'it.head@college.edu', 'EMP-IT-01', 'Amitabh Verma', 'dept_head', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', true, true, 2, 'Head of Campus IT & Networks', '+91 98221 00005'),
(7, 'sunil.elec@college.edu', 'EMP-ELEC-02', 'Sunil Pawar', 'dept_staff', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', true, true, 1, 'Senior Electrician & HVAC Tech', '+91 98221 00006'),
(8, 'neha.it@college.edu', 'EMP-IT-02', 'Neha Joshi', 'dept_staff', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', true, true, 2, 'Network Systems Engineer', '+91 98221 00007'),
(9, 'dean@college.edu', 'EMP-DEAN-01', 'Dr. Vikram Sarabhai', 'supervisor', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', true, true, NULL, 'Dean of Campus Operations & Infrastructure', '+91 98221 00008'),
(10, 'ramesh.elec@college.edu', 'EMP-ELEC-03', 'Ramesh Shinde', 'dept_staff', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', true, true, 1, 'Assistant Electrician & Power Systems Tech', '+91 98221 00010'),
(11, 'rohan.it@college.edu', 'EMP-IT-03', 'Rohan Deshmukh', 'dept_staff', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', true, true, 2, 'IT Support & Systems Hardware Specialist', '+91 98221 00011')
ON CONFLICT (id) DO NOTHING;

-- SEED REALISTIC INITIAL ISSUES
INSERT INTO public.issues (id, issue_code, title, description, category, building, floor, room_number, status, priority, affected_count, reporter_id, department_id, assigned_to_id, resolution_notes) VALUES
(1, 'ISS-ELEC-2026-001', 'Air conditioner tripping breaker in Computer Lab 3', 'The primary AC unit in Lab 3 causes the main MCCB to trip after 15 minutes of operation, causing lab workstations to shut down unexpectedly.', 'Electrical', 'Engineering Block', '2nd Floor', 'Lab 301', 'in_progress', 'high', 14, 1, 1, 7, NULL),
(2, 'ISS-NET-2026-002', 'Wi-Fi Access Point unreachable in Central Library', 'AP-LIB-02 shows blinking red LED; students in reading hall cannot connect to campus intranet or access IEEE research papers.', 'Network / IT', 'Library Complex', '1st Floor', 'Reading Hall A', 'assigned', 'medium', 18, 3, 2, 8, NULL),
(3, 'ISS-ELEC-2026-003', 'Exposed high-voltage conduit near water cooler', 'Exposed 230V live wire hanging loose near drinking water dispenser by the stairwell. Urgent safety hazard.', 'Electrical', 'Block A', 'Ground Floor', 'Near Staircase 1', 'in_progress', 'critical', 24, 2, 1, 7, NULL),
(4, 'ISS-NET-2026-004', 'Overhead smart projector HDMI signal flickering in Seminar Hall B', 'Ceiling-mounted projector loses video handshake every few minutes during faculty lectures and thesis presentations.', 'Network / IT', 'Main Academic Block', 'Ground Floor', 'Seminar Hall B', 'submitted', 'medium', 7, 4, 2, NULL, NULL),
(5, 'ISS-ELEC-2026-005', 'Server room secondary exhaust fan failure', 'Secondary HVAC exhaust fan unit B-02 stopped spinning, causing ambient rack temperatures to rise towards 31°C.', 'Electrical', 'IT Wing', 'Basement', 'Server Room B-02', 'assigned', 'high', 11, 1, 1, 10, NULL),
(6, 'ISS-NET-2026-006', 'Ethernet wall-ports dead at Workstations 14-18 in Coding Lab 2', '5 consecutive workstations in row 3 have no link lights. Cable tester shows open circuit on pin 3 and 6.', 'Network / IT', 'Engineering Block', '3rd Floor', 'Lab 202', 'in_progress', 'medium', 8, 3, 2, 11, NULL),
(7, 'ISS-ELEC-2026-007', 'Emergency corridor exit lights non-functional', 'Emergency exit signage and twin-spot battery lamps failed to light during routine weekend power testing.', 'Electrical', 'Hostel Block 4', '2nd Floor', 'West Wing Corridor', 'resolved', 'low', 6, 2, 1, 7, 'Replaced degraded 12V 7Ah SLA battery pack and tested trickle charging circuit. Both lamps now illuminate properly on AC cut.')
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  building = EXCLUDED.building,
  floor = EXCLUDED.floor,
  room_number = EXCLUDED.room_number,
  status = EXCLUDED.status,
  priority = EXCLUDED.priority,
  affected_count = EXCLUDED.affected_count,
  reporter_id = EXCLUDED.reporter_id,
  department_id = EXCLUDED.department_id,
  assigned_to_id = EXCLUDED.assigned_to_id,
  resolution_notes = EXCLUDED.resolution_notes;

-- SEED ISSUE UPDATES / PROGRESSION LOGS
INSERT INTO public.issue_updates (issue_id, author_id, update_type, message) VALUES
(1, 1, 'comment', 'Issue reported: AC compressor causes voltage sag and trips breaker.'),
(1, 5, 'assignment', 'Ticket assigned to Sunil Pawar (Senior Electrician & HVAC Tech).'),
(1, 7, 'status_change', 'Technician on-site in Lab 301. Isolated capacitor fault; replacement 32A breaker installed and running thermal test.'),
(2, 3, 'comment', 'Complaint registered: Library Wi-Fi disconnected across all student laptops in reading area.'),
(2, 6, 'assignment', 'Ticket validated and assigned to Neha Joshi (Network Systems Engineer) for AP diagnostic.'),
(3, 2, 'comment', 'Critical hazard reported near ground floor drinking water fountain.'),
(3, 5, 'escalation', 'Escalated to Critical priority due to 24 affected students. Safety caution barrier tape deployed.'),
(3, 7, 'status_change', 'Sub-panel breaker turned off. Installing heavy-duty waterproof IP65 PVC conduit and rerouting cable.'),
(4, 4, 'comment', 'Reported by Dr. Ananya Sen: Projector loses signal intermittently during faculty presentations.'),
(5, 1, 'comment', 'Reported by Shripad Chodankar during lab session: Server rack ambient alarm triggered.'),
(5, 5, 'assignment', 'Assigned to Sunil Pawar. Replacement exhaust fan assembly requisitioned from hardware store.'),
(6, 3, 'comment', 'Reported by Priya Patel: Coding lab desks 14 through 18 unable to connect to local compiler server.'),
(6, 6, 'assignment', 'Assigned to Neha Joshi for patch panel inspection.'),
(6, 8, 'status_change', 'Identified pinched patch cable inside floor raceway. Re-terminating Cat6 keystones and testing throughput.'),
(7, 2, 'comment', 'Reported by Rahul Sharma: Emergency lamps did not switch on during mock evacuation drill.'),
(7, 5, 'assignment', 'Assigned to Sunil Pawar.'),
(7, 7, 'status_change', 'Replaced degraded 12V 7Ah SLA battery pack and tested trickle charging circuit. Both lamps operational. Marked resolved.');

-- UPDATE SEQUENCES
SELECT setval('departments_id_seq', (SELECT MAX(id) FROM departments));
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));
SELECT setval('issues_id_seq', (SELECT MAX(id) FROM issues));
