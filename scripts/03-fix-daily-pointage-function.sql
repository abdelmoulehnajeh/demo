-- ============================================
-- FIX: Create Daily Pointage Table Function
-- with proper schema checking and DDMMYYYY format
-- ============================================

-- Drop the old function first
DROP FUNCTION IF EXISTS create_daily_pointage_table(DATE);

-- Create improved function with proper schema checking
CREATE OR REPLACE FUNCTION create_daily_pointage_table(table_date DATE)
RETURNS TABLE(table_created BOOLEAN, table_name TEXT, message TEXT) AS $$
DECLARE
  v_table_name TEXT;
  v_table_exists BOOLEAN;
BEGIN
  -- Format: DDMMYYYY (e.g., 01112025 for November 1, 2025)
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
    
    RAISE NOTICE 'Daily pointage table created: %', v_table_name;
    
    RETURN QUERY SELECT true, v_table_name, 'Table created successfully for date ' || to_char(table_date, 'DD/MM/YYYY');
  ELSE
    RAISE NOTICE 'Daily pointage table already exists: %', v_table_name;
    
    RETURN QUERY SELECT false, v_table_name, 'Table already exists for date ' || to_char(table_date, 'DD/MM/YYYY') || ' - only current day logs will be processed';
  END IF;
END;
$$ LANGUAGE plpgsql;
