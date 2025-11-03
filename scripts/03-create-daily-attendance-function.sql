-- Function to create daily attendance tables automatically
-- This function will be called by the sync API to create tables for specific dates

CREATE OR REPLACE FUNCTION create_daily_attendance_table(table_date DATE)
RETURNS TABLE(table_name VARCHAR, created BOOLEAN) AS $$
DECLARE
  v_table_name TEXT;
  v_table_exists BOOLEAN;
BEGIN
  -- Format table name as attendance_YYYY_MM_DD
  v_table_name := 'attendance_' || TO_CHAR(table_date, 'YYYY_MM_DD');
  
  -- Check if table already exists
  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = v_table_name
  ) INTO v_table_exists;
  
  -- Create table if it doesn't exist
  IF NOT v_table_exists THEN
    EXECUTE 'CREATE TABLE ' || v_table_name || ' (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      punch_time TIMESTAMP NOT NULL,
      punch_type VARCHAR(50),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )';
    
    -- Create index for user_id
    EXECUTE 'CREATE INDEX idx_' || v_table_name || '_user_id ON ' || v_table_name || '(user_id)';
    EXECUTE 'CREATE INDEX idx_' || v_table_name || '_punch_time ON ' || v_table_name || '(punch_time)';
    
    RETURN QUERY SELECT v_table_name::VARCHAR, TRUE;
  ELSE
    RETURN QUERY SELECT v_table_name::VARCHAR, FALSE;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to get or create table for a date range
CREATE OR REPLACE FUNCTION ensure_attendance_tables(start_date DATE, end_date DATE)
RETURNS TABLE(table_name VARCHAR, created BOOLEAN) AS $$
DECLARE
  v_current_date DATE;
BEGIN
  v_current_date := start_date;
  WHILE v_current_date <= end_date LOOP
    RETURN QUERY SELECT * FROM create_daily_attendance_table(v_current_date);
    v_current_date := v_current_date + INTERVAL '1 day';
  END LOOP;
END;
$$ LANGUAGE plpgsql;
