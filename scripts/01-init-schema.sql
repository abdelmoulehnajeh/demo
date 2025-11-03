-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'doctor', -- 'doctor' or 'super_admin'
  department VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create time logs table
CREATE TABLE IF NOT EXISTS time_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  clock_in TIMESTAMP NOT NULL,
  clock_out TIMESTAMP,
  break_duration_minutes INTEGER DEFAULT 0,
  lunch_duration_minutes INTEGER DEFAULT 0,
  notes VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create breaks table
CREATE TABLE IF NOT EXISTS breaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  time_log_id UUID NOT NULL REFERENCES time_logs(id) ON DELETE CASCADE,
  break_start TIMESTAMP NOT NULL,
  break_end TIMESTAMP,
  break_type VARCHAR(50) NOT NULL, -- 'lunch' or 'break'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create pointeuse (clock stations) table
CREATE TABLE IF NOT EXISTS pointeuses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  station_name VARCHAR(255) NOT NULL,
  location VARCHAR(255) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX idx_time_logs_user_id ON time_logs(user_id);
CREATE INDEX idx_time_logs_clock_in ON time_logs(clock_in);
CREATE INDEX idx_breaks_time_log_id ON breaks(time_log_id);
CREATE INDEX idx_users_role ON users(role);

-- Insert sample pointeuses
INSERT INTO pointeuses (station_name, location) VALUES
  ('Pointeuse 1', 'Main Entrance'),
  ('Pointeuse 2', 'Emergency Department'),
  ('Pointeuse 3', 'Surgery Wing');
