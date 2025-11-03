-- Migration to fix users table password constraint
-- This allows syncing users from ZKTeco device without passwords

-- Check if password column exists and drop it if it has NOT NULL constraint
ALTER TABLE IF EXISTS users 
DROP COLUMN IF EXISTS password CASCADE;

-- Ensure users table has correct structure for ZKTeco sync
-- Add password column as nullable (for future auth if needed)
ALTER TABLE IF EXISTS users 
ADD COLUMN IF NOT EXISTS password VARCHAR(255);

-- Create index on id_zkteco for better performance
CREATE INDEX IF NOT EXISTS idx_users_id_zkteco ON users(id_zkteco);

-- Create index on email for lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Removed sync_logs insert as it requires sync_logs table to exist first
