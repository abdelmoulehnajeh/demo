-- ============================================
-- Pointeuse Hospital Time Tracking System
-- PostgreSQL Schema
-- ============================================

-- Create users table (removed password field - uses auth system only)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  id_zkteco VARCHAR(50) UNIQUE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE,
  department VARCHAR(255),
  role VARCHAR(50) DEFAULT 'staff',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Main pointage table (all records)
CREATE TABLE IF NOT EXISTS pointage (
  id SERIAL PRIMARY KEY,
  id_user INTEGER REFERENCES users(id) ON DELETE SET NULL,
  id_zkteco VARCHAR(50),
  timestamp TIMESTAMP NOT NULL,
  date DATE NOT NULL,
  time TIME NOT NULL,
  device_id VARCHAR(255),
  type VARCHAR(50),
  state INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(id_user, timestamp)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_pointage_user_id ON pointage(id_user);
CREATE INDEX IF NOT EXISTS idx_pointage_date ON pointage(date);
CREATE INDEX IF NOT EXISTS idx_pointage_timestamp ON pointage(timestamp);
CREATE INDEX IF NOT EXISTS idx_pointage_user_date ON pointage(id_user, date);

-- Attendance summary table
CREATE TABLE IF NOT EXISTS attendance_summary (
  id SERIAL PRIMARY KEY,
  id_user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  clock_in TIMESTAMP,
  clock_out TIMESTAMP,
  work_hours DECIMAL(5,2),
  status VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(id_user, date)
);

CREATE INDEX IF NOT EXISTS idx_attendance_summary_user_date ON attendance_summary(id_user, date);

-- Sync logs table
CREATE TABLE IF NOT EXISTS sync_logs (
  id SERIAL PRIMARY KEY,
  records_synced INTEGER,
  time_range_start TIMESTAMP,
  time_range_end TIMESTAMP,
  hours_range INTEGER,
  device_ip VARCHAR(50),
  status VARCHAR(50),
  error_message TEXT,
  duration_ms INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sync_logs_date ON sync_logs(created_at);

-- Function to create daily pointage tables
CREATE OR REPLACE FUNCTION create_daily_pointage_table(target_date DATE)
RETURNS void AS $$
DECLARE
  table_name TEXT;
BEGIN
  table_name := 'pointage_' || to_char(target_date, 'YYYY_MM_DD');
  
  EXECUTE format('
    CREATE TABLE IF NOT EXISTS %I (
      id SERIAL PRIMARY KEY,
      id_user INTEGER,
      id_zkteco VARCHAR(50),
      timestamp TIMESTAMP NOT NULL,
      date DATE NOT NULL,
      time TIME NOT NULL,
      device_id VARCHAR(255),
      type VARCHAR(50),
      state INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(id_user, timestamp)
    )
  ', table_name);

  EXECUTE format('
    CREATE INDEX IF NOT EXISTS %I ON %I(id_user)
  ', 'idx_' || table_name || '_user', table_name);

  EXECUTE format('
    CREATE INDEX IF NOT EXISTS %I ON %I(timestamp)
  ', 'idx_' || table_name || '_timestamp', table_name);

  RAISE NOTICE 'Daily table created/verified: %', table_name;
END;
$$ LANGUAGE plpgsql;

-- Insert sample users
INSERT INTO users (id_zkteco, name, email, department, role) VALUES
  ('1', 'Ahmed Ali', 'ahmed@hospital.com', 'Emergency', 'staff'),
  ('2', 'Fatima Hassan', 'fatima@hospital.com', 'Surgery', 'staff'),
  ('3', 'Mohamed Hassan', 'mohamed@hospital.com', 'Pediatrics', 'staff'),
  ('4', 'Aisha Karim', 'aisha@hospital.com', 'ICU', 'staff'),
  ('5', 'Omar Ahmed', 'omar@hospital.com', 'Cardiology', 'staff')
ON CONFLICT DO NOTHING;
