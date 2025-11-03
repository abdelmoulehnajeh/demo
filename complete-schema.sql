-- ========================================
-- POINTEUSE DATABASE SCHEMA
-- Empty database with all tables and functions
-- PostgreSQL 12+
-- ========================================

-- ========================================
-- DEPARTMENTS TABLE
-- ========================================
CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_departments_name ON departments(name);

-- ========================================
-- USERS TABLE
-- ========================================
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    employee_id VARCHAR(50) UNIQUE NOT NULL,
    zk_id INTEGER UNIQUE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),
    department_id INTEGER REFERENCES departments(id),
    position VARCHAR(100),
    hire_date DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_employee_id ON users(employee_id);
CREATE INDEX idx_users_zk_id ON users(zk_id);
CREATE INDEX idx_users_department_id ON users(department_id);
CREATE INDEX idx_users_is_active ON users(is_active);

-- ========================================
-- POINTAGE TABLE (Base Attendance Records)
-- ========================================
CREATE TABLE pointage (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    check_in TIMESTAMP,
    check_out TIMESTAMP,
    date DATE NOT NULL,
    duration_minutes INTEGER,
    status VARCHAR(50) DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pointage_user_id ON pointage(user_id);
CREATE INDEX idx_pointage_date ON pointage(date);
CREATE INDEX idx_pointage_user_date ON pointage(user_id, date);
CREATE INDEX idx_pointage_status ON pointage(status);

-- ========================================
-- ATTENDANCE SUMMARY TABLE
-- ========================================
CREATE TABLE attendance_summary (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    check_in TIMESTAMP,
    check_out TIMESTAMP,
    total_hours NUMERIC(5,2),
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, date)
);

CREATE INDEX idx_attendance_summary_user_id ON attendance_summary(user_id);
CREATE INDEX idx_attendance_summary_date ON attendance_summary(date);
CREATE INDEX idx_attendance_summary_user_date ON attendance_summary(user_id, date);

-- ========================================
-- SYNC LOGS TABLE (Audit Trail)
-- ========================================
CREATE TABLE sync_logs (
    id SERIAL PRIMARY KEY,
    sync_type VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    records_count INTEGER DEFAULT 0,
    error_message TEXT,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sync_logs_sync_type ON sync_logs(sync_type);
CREATE INDEX idx_sync_logs_status ON sync_logs(status);
CREATE INDEX idx_sync_logs_created_at ON sync_logs(created_at DESC);

-- ========================================
-- DEVICE STATUS LOGS TABLE
-- ========================================
CREATE TABLE device_status_logs (
    id SERIAL PRIMARY KEY,
    device_ip VARCHAR(50) NOT NULL,
    device_name VARCHAR(100),
    status VARCHAR(50) DEFAULT 'offline',
    last_seen TIMESTAMP,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_device_status_logs_device_ip ON device_status_logs(device_ip);
CREATE INDEX idx_device_status_logs_status ON device_status_logs(status);
CREATE INDEX idx_device_status_logs_updated_at ON device_status_logs(updated_at DESC);

-- ========================================
-- FUNCTIONS
-- ========================================

-- Function to update attendance summary from pointage
CREATE OR REPLACE FUNCTION update_attendance_summary()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO attendance_summary (user_id, date, check_in, check_out, status, total_hours)
    VALUES (
        NEW.user_id,
        NEW.date,
        NEW.check_in,
        NEW.check_out,
        NEW.status,
        EXTRACT(EPOCH FROM (NEW.check_out - NEW.check_in)) / 3600
    )
    ON CONFLICT (user_id, date) DO UPDATE SET
        check_out = NEW.check_out,
        total_hours = EXTRACT(EPOCH FROM (NEW.check_out - NEW.check_in)) / 3600,
        updated_at = CURRENT_TIMESTAMP;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for attendance summary updates
CREATE TRIGGER trigger_update_attendance_summary
AFTER INSERT OR UPDATE ON pointage
FOR EACH ROW
EXECUTE FUNCTION update_attendance_summary();

-- Function to get user daily attendance
CREATE OR REPLACE FUNCTION get_user_daily_attendance(p_user_id INTEGER, p_date DATE)
RETURNS TABLE (
    check_in TIMESTAMP,
    check_out TIMESTAMP,
    total_hours NUMERIC,
    status VARCHAR
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        a.check_in,
        a.check_out,
        a.total_hours,
        a.status
    FROM attendance_summary a
    WHERE a.user_id = p_user_id AND a.date = p_date;
END;
$$ LANGUAGE plpgsql;

-- Function to get attendance range
CREATE OR REPLACE FUNCTION get_attendance_range(p_user_id INTEGER, p_start_date DATE, p_end_date DATE)
RETURNS TABLE (
    date DATE,
    check_in TIMESTAMP,
    check_out TIMESTAMP,
    total_hours NUMERIC,
    status VARCHAR
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        a.date,
        a.check_in,
        a.check_out,
        a.total_hours,
        a.status
    FROM attendance_summary a
    WHERE a.user_id = p_user_id 
    AND a.date BETWEEN p_start_date AND p_end_date
    ORDER BY a.date DESC;
END;
$$ LANGUAGE plpgsql;

-- ========================================
-- SCHEMA COMPLETE
-- ========================================
-- All tables and functions created successfully
-- No data has been inserted
