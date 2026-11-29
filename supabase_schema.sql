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
(9, 'dean@college.edu', 'EMP-DEAN-01', 'Dr. Vikram Sarabhai', 'supervisor', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', true, true, NULL, 'Dean of Campus Operations & Infrastructure', '+91 98221 00008')
ON CONFLICT (id) DO NOTHING;

-- SEED REALISTIC INITIAL ISSUES
INSERT INTO public.issues (id, issue_code, title, description, category, building, floor, room_number, status, priority, affected_count, reporter_id, department_id, assigned_to_id) VALUES
(1, 'ISS-ELEC-2026-001', 'Air conditioner tripping breaker in Computer Lab 3', 'The primary AC unit in Lab 3 causes the main MCCB to trip after 15 minutes of operation.', 'Electrical', 'Engineering Block', '2nd Floor', 'Lab 301', 'in_progress', 'high', 14, 1, 1, 7),
(2, 'ISS-NET-2026-002', 'Wi-Fi Access Point unreachable in Central Library', 'AP-LIB-02 shows no signal; library users unable to access research databases.', 'Network / IT', 'Library Complex', '1st Floor', 'Reading Hall', 'submitted', 'high', 9, 3, 2, NULL),
(3, 'ISS-ELEC-2026-003', 'Exposed wiring near water cooler', 'Exposed 230V live wire hanging near drinking water dispenser. High safety hazard.', 'Electrical', 'Block A', 'Ground Floor', 'Near Staircase 1', 'assigned', 'critical', 22, 2, 1, 7)
ON CONFLICT (id) DO NOTHING;

-- UPDATE SEQUENCES
SELECT setval('departments_id_seq', (SELECT MAX(id) FROM departments));
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));
SELECT setval('issues_id_seq', (SELECT MAX(id) FROM issues));
