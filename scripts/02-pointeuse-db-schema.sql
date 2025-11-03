-- ============================================
-- PostgreSQL Schema for Pointeuse System
-- Database: pointeuse
-- ============================================

-- Create database (run this manually if needed)
-- CREATE DATABASE pointeuse;

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  id_zkteco VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  department VARCHAR(255),
  role VARCHAR(50) NOT NULL DEFAULT 'admin', -- 'admin' only
  password VARCHAR(255) NOT NULL,
  join_date DATE DEFAULT CURRENT_DATE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- POINTAGE TABLE (stores all attendance records)
-- ============================================
CREATE TABLE IF NOT EXISTS pointage (
  id BIGSERIAL PRIMARY KEY,
  id_user INTEGER REFERENCES users(id) ON DELETE CASCADE,
  id_zkteco VARCHAR(50) NOT NULL,
  timestamp TIMESTAMP NOT NULL,
  date DATE NOT NULL,
  time TIME NOT NULL,
  device_id VARCHAR(50),
  type VARCHAR(50), -- punch type
  state INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- DAILY ATTENDANCE TABLE (auto-created per date)
-- ============================================
-- Template for creating daily tables like: pointage_2025_01_15
CREATE TABLE IF NOT EXISTS pointage_2025_01_15 (
  id BIGSERIAL PRIMARY KEY,
  id_user INTEGER REFERENCES users(id) ON DELETE CASCADE,
  id_zkteco VARCHAR(50) NOT NULL,
  timestamp TIMESTAMP NOT NULL,
  date DATE NOT NULL,
  time TIME NOT NULL,
  device_id VARCHAR(50),
  type VARCHAR(50),
  state INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- ATTENDANCE SUMMARY TABLE
-- Stores clock in/out and calculated hours per day
-- ============================================
CREATE TABLE IF NOT EXISTS attendance_summary (
  id BIGSERIAL PRIMARY KEY,
  id_user INTEGER REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  clock_in TIMESTAMP,
  clock_out TIMESTAMP,
  work_hours DECIMAL(5,2),
  break_duration_minutes INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(id_user, date)
);

-- ============================================
-- SYNC LOG TABLE
-- Tracks all sync operations from device
-- ============================================
CREATE TABLE IF NOT EXISTS sync_logs (
  id BIGSERIAL PRIMARY KEY,
  sync_date DATE DEFAULT CURRENT_DATE,
  sync_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  records_synced INTEGER,
  time_range_start TIMESTAMP,
  time_range_end TIMESTAMP,
  hours_range INTEGER,
  device_ip VARCHAR(50),
  status VARCHAR(50), -- 'success' or 'error'
  error_message TEXT,
  duration_ms INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- DEVICE STATUS LOG TABLE
-- Tracks device connection status
-- ============================================
CREATE TABLE IF NOT EXISTS device_status_logs (
  id BIGSERIAL PRIMARY KEY,
  check_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  device_ip VARCHAR(50),
  device_port VARCHAR(10),
  is_connected BOOLEAN,
  firmware_version VARCHAR(100),
  user_count INTEGER,
  log_count INTEGER,
  connection_time_ms INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- INDEXES for Performance
-- ============================================
CREATE INDEX idx_pointage_id_user ON pointage(id_user);
CREATE INDEX idx_pointage_date ON pointage(date);
CREATE INDEX idx_pointage_timestamp ON pointage(timestamp);
CREATE INDEX idx_pointage_id_zkteco ON pointage(id_zkteco);
CREATE INDEX idx_users_id_zkteco ON users(id_zkteco);
CREATE INDEX idx_attendance_summary_user_date ON attendance_summary(id_user, date);
CREATE INDEX idx_sync_logs_sync_date ON sync_logs(sync_date);

-- ============================================
-- INSERT SAMPLE ADMIN USER
-- ============================================
INSERT INTO users (id_zkteco, name, email, department, role, password, join_date)
VALUES (
  '999',
  'Admin User',
  'admin@hospital.local',
  'Administration',
  'admin',
  'hashed_password_here',
  CURRENT_DATE
) ON CONFLICT (id_zkteco) DO NOTHING;

-- ============================================
-- INSERT SAMPLE STAFF USERS
-- ============================================
INSERT INTO users (id_zkteco, name, email, department, role, password, join_date)
VALUES 
  ('1', 'Dr. Ahmed Hassan', 'ahmed@hospital.local', 'Cardiology', 'admin', 'hashed_password', CURRENT_DATE),
  ('2', 'Dr. Fatima Ali', 'fatima@hospital.local', 'Pediatrics', 'admin', 'hashed_password', CURRENT_DATE),
  ('3', 'Dr. Mohamed Karim', 'mohamed@hospital.local', 'Surgery', 'admin', 'hashed_password', CURRENT_DATE)
ON CONFLICT (id_zkteco) DO NOTHING;

-- ============================================
-- CREATE FUNCTION TO GENERATE DAILY TABLES
-- ============================================
CREATE OR REPLACE FUNCTION create_daily_pointage_table(table_date DATE)
RETURNS void AS $$
DECLARE
  table_name TEXT;
BEGIN
  table_name := 'pointage_' || to_char(table_date, 'YYYY_MM_DD');
  
  -- Check if table already exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_name = table_name
  ) THEN
    EXECUTE format(
      'CREATE TABLE %I (
        id BIGSERIAL PRIMARY KEY,
        id_user INTEGER REFERENCES users(id) ON DELETE CASCADE,
        id_zkteco VARCHAR(50) NOT NULL,
        timestamp TIMESTAMP NOT NULL,
        date DATE NOT NULL,
        time TIME NOT NULL,
        device_id VARCHAR(50),
        type VARCHAR(50),
        state INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE INDEX %I ON %I(id_user);
      CREATE INDEX %I ON %I(date);
      CREATE INDEX %I ON %I(id_zkteco);',
      table_name,
      'idx_' || table_name || '_user', table_name,
      'idx_' || table_name || '_date', table_name,
      'idx_' || table_name || '_zkteco', table_name
    );
    
    RAISE NOTICE 'Table % created successfully', table_name;
  ELSE
    RAISE NOTICE 'Table % already exists', table_name;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- CREATE TRIGGER FUNCTION FOR AUTO CLOCK OUT
-- ============================================
CREATE OR REPLACE FUNCTION update_attendance_summary()
RETURNS TRIGGER AS $$
DECLARE
  existing_record attendance_summary%ROWTYPE;
  v_clock_in TIMESTAMP;
  v_clock_out TIMESTAMP;
BEGIN
  -- Get existing record for today
  SELECT * INTO existing_record FROM attendance_summary
  WHERE id_user = NEW.id_user AND date = NEW.date;
  
  IF existing_record.id IS NULL THEN
    -- First punch of the day = Clock In
    INSERT INTO attendance_summary (id_user, date, clock_in)
    VALUES (NEW.id_user, NEW.date, NEW.timestamp);
  ELSE
    -- Update Clock Out with the latest punch
    UPDATE attendance_summary
    SET clock_out = NEW.timestamp,
        work_hours = EXTRACT(EPOCH FROM (NEW.timestamp - existing_record.clock_in)) / 3600,
        updated_at = CURRENT_TIMESTAMP
    WHERE id_user = NEW.id_user AND date = NEW.date;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- CREATE SAMPLE DATA FOR TODAY
-- ============================================
SELECT create_daily_pointage_table(CURRENT_DATE);
SELECT create_daily_pointage_table(CURRENT_DATE - INTERVAL '1 day');
SELECT create_daily_pointage_table(CURRENT_DATE - INTERVAL '2 days');
