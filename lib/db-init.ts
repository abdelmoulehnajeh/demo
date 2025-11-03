import { Pool } from "pg"

const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  host: process.env.DB_HOST || "localhost",
  port: Number.parseInt(process.env.DB_PORT || "5432"),
  database: process.env.DB_NAME || "pointeuse",
})

let functionInitialized = false

export async function initializeDatabaseFunctions() {
  if (functionInitialized) {
    console.log("[v0] ✅ Database functions already initialized")
    return true
  }

  const createFunctionSQL = `
    CREATE OR REPLACE FUNCTION create_daily_pointage_table(log_date DATE)
    RETURNS TABLE(table_created BOOLEAN, table_name TEXT, message TEXT) AS $func$
    DECLARE
      v_table_name TEXT;
      v_table_exists BOOLEAN;
    BEGIN
      v_table_name := 'pointage_' || TO_CHAR(log_date, 'DDMMYYYY');
      
      v_table_exists := EXISTS (
        SELECT 1 FROM information_schema.tables ist
        WHERE ist.table_schema = 'public' 
        AND ist.table_name = v_table_name
      );
      
      IF NOT v_table_exists THEN
        EXECUTE format('CREATE TABLE IF NOT EXISTS %I (
          id SERIAL PRIMARY KEY,
          id_user INTEGER NOT NULL,
          id_zkteco VARCHAR(255),
          timestamp TIMESTAMP NOT NULL UNIQUE,
          date VARCHAR(10),
          time VARCHAR(8),
          device_id VARCHAR(50),
          type VARCHAR(20),
          state INTEGER,
          created_at TIMESTAMP DEFAULT NOW(),
          CONSTRAINT fk_user_daily_%s FOREIGN KEY (id_user) REFERENCES users(id) ON DELETE CASCADE
        )', v_table_name, TO_CHAR(log_date, 'DDMMYYYY'));
        
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%s_user ON %I(id_user)', 
          TO_CHAR(log_date, 'DDMMYYYY'), v_table_name);
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%s_timestamp ON %I(timestamp)', 
          TO_CHAR(log_date, 'DDMMYYYY'), v_table_name);
        EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%s_date ON %I(date)', 
          TO_CHAR(log_date, 'DDMMYYYY'), v_table_name);
        
        RETURN QUERY SELECT true, v_table_name, 'Table created successfully';
      ELSE
        RETURN QUERY SELECT false, v_table_name, 'Table already exists';
      END IF;
    END;
    $func$ LANGUAGE plpgsql;
  `

  try {
    await pool.query(createFunctionSQL)
    functionInitialized = true
    console.log("[v0] ✅ Database functions initialized successfully")
    return true
  } catch (error: any) {
    console.error("[v0] ❌ Error initializing database functions:", error.message)
    return false
  }
}

export async function ensureDatabaseReady() {
  try {
    await initializeDatabaseFunctions()
  } catch (error) {
    console.error("[v0] Error ensuring database is ready:", error)
  }
}
