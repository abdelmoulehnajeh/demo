-- Updated schema for pointeuse attendance system
-- Only admin role, with id_zkteco for device integration

-- Drop existing tables to rebuild (be careful in production!)
DROP TABLE IF EXISTS attendance_logs CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Create users table with id_zkteco for device integration
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL,
  id_zkteco INTEGER UNIQUE,
  role VARCHAR(50) NOT NULL DEFAULT 'admin',
  department VARCHAR(255),
  join_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create daily attendance tables (one per day)
-- Table name format: attendance_YYYY_MM_DD
-- This will be created dynamically by the application

-- Create a master attendance log for all-time records
CREATE TABLE attendance_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  clock_in TIMESTAMP NOT NULL,
  clock_out TIMESTAMP,
  date DATE NOT NULL,
  punch_time TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create device status table
CREATE TABLE device_status (
  id SERIAL PRIMARY KEY,
  status VARCHAR(50) NOT NULL,
  last_sync TIMESTAMP,
  users_count INTEGER,
  logs_count INTEGER,
  health VARCHAR(50),
  connection_time_ms INTEGER,
  checked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX idx_attendance_logs_user_id ON attendance_logs(user_id);
CREATE INDEX idx_attendance_logs_date ON attendance_logs(date);
CREATE INDEX idx_attendance_logs_clock_in ON attendance_logs(clock_in);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_id_zkteco ON users(id_zkteco);

-- Insert sample admin user
INSERT INTO users (email, name, password, role, department, id_zkteco) VALUES
  ('admin@hospital.com', 'Admin User', 'password', 'admin', 'Administration', 1);
