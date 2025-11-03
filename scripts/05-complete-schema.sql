-- ============================================
-- Pointeuse Hospital Time Tracking System
-- Complete PostgreSQL Schema Script
-- Database: pointeuse
-- ============================================
-- This script creates all necessary tables and functions
-- for the time tracking and attendance system.
-- NO DATA INCLUDED - Empty tables only
-- Compatible with PostgreSQL 12+
-- ============================================

-- ============================================
-- DEPARTMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on name for lookups
CREATE INDEX IF NOT EXISTS idx_departments_name ON departments(name);

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  id_zkteco VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  department VARCHAR(255),
  role VARCHAR(50) NOT NULL DEFAULT 'admin',
  password VARCHAR(255),
  join_date DATE DEFAULT CURRENT_DATE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes on users for performance
CREATE INDEX IF NOT EXISTS idx_users_id_zkteco ON users(id_zkteco);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- ============================================
-- POINTAGE TABLE (Main attendance log)
-- ============================================
CREATE TABLE IF NOT EXISTS pointage (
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

-- Create indexes on pointage for performance
CREATE INDEX IF NOT EXISTS idx_pointage_id_user ON pointage(id_user);
CREATE INDEX IF NOT EXISTS idx_pointage_date ON pointage(date);
CREATE INDEX IF NOT EXISTS idx_pointage_timestamp ON pointage(timestamp);
CREATE INDEX IF NOT EXISTS idx_pointage_id_zkteco ON pointage(id_zkteco);
CREATE INDEX IF NOT EXISTS idx_pointage_user_date ON pointage(id_user, date);

-- ============================================
-- ATTENDANCE SUMMARY TABLE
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

-- Create indexes on attendance_summary
CREATE INDEX IF NOT EXISTS idx_attendance_summary_user_date ON attendance_summary(id_user, date);

-- ============================================
-- SYNC LOGS TABLE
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
  status VARCHAR(50),
  error_message TEXT,
  duration_ms INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on sync_logs for date filtering
CREATE INDEX IF NOT EXISTS idx_sync_logs_sync_date ON sync_logs(sync_date);

-- ============================================
-- DEVICE STATUS LOGS TABLE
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

-- Create index on device_status_logs for time-based queries
CREATE INDEX IF NOT EXISTS idx_device_status_logs_check_time ON device_status_logs(check_time);

-- ============================================
-- FUNCTION: create_daily_pointage_table
-- Creates a daily pointage table for a specific date
-- Format: pointage_DDMMYYYY (e.g., pointage_15112025)
-- ============================================
CREATE OR REPLACE FUNCTION create_daily_pointage_table(table_date DATE)
RETURNS TABLE(table_created BOOLEAN, table_name TEXT, message TEXT) AS $$
DECLARE
  v_table_name TEXT;
  v_table_exists BOOLEAN;
BEGIN
  -- Format: DDMMYYYY
  v_table_name := 'pointage_' || to_char(table_date, 'DDMMYYYY');
  
  -- Check if table already exists in public schema
  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = v_table_name
  ) INTO v_table_exists;
  
  IF NOT v_table_exists THEN
    -- Create the table with proper structure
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
      )',
      v_table_name
    );
    
    -- Create indexes for performance
    EXECUTE format('CREATE INDEX %I ON %I(id_user)', 'idx_' || v_table_name || '_user', v_table_name);
    EXECUTE format('CREATE INDEX %I ON %I(date)', 'idx_' || v_table_name || '_date', v_table_name);
    EXECUTE format('CREATE INDEX %I ON %I(timestamp)', 'idx_' || v_table_name || '_timestamp', v_table_name);
    EXECUTE format('CREATE INDEX %I ON %I(id_zkteco)', 'idx_' || v_table_name || '_zkteco', v_table_name);
    
    RAISE NOTICE 'Daily pointage table created: %', v_table_name;
    RETURN QUERY SELECT true, v_table_name, 'Table created successfully for date ' || to_char(table_date, 'DD/MM/YYYY');
  ELSE
    RAISE NOTICE 'Daily pointage table already exists: %', v_table_name;
    RETURN QUERY SELECT false, v_table_name, 'Table already exists for date ' || to_char(table_date, 'DD/MM/YYYY');
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- FUNCTION: ensure_attendance_tables
-- Creates daily pointage tables for a date range
-- ============================================
CREATE OR REPLACE FUNCTION ensure_attendance_tables(start_date DATE, end_date DATE)
RETURNS TABLE(table_name VARCHAR, created BOOLEAN) AS $$
DECLARE
  v_current_date DATE;
BEGIN
  v_current_date := start_date;
  WHILE v_current_date <= end_date LOOP
    RETURN QUERY SELECT * FROM create_daily_pointage_table(v_current_date);
    v_current_date := v_current_date + INTERVAL '1 day';
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- FUNCTION: update_attendance_summary
-- Trigger function to auto-calculate clock in/out
-- ============================================
CREATE OR REPLACE FUNCTION update_attendance_summary()
RETURNS TRIGGER AS $$
DECLARE
  existing_record attendance_summary%ROWTYPE;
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
-- End of Schema Script
-- ============================================
-- All tables and functions are now ready to use
-- Database is empty - ready for data import
-- ============================================
