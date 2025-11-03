-- ============================================
-- DEPARTMENTS TABLE
-- Stores all available departments
-- ============================================
CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- INSERT DEFAULT DEPARTMENTS
-- ============================================
INSERT INTO departments (name, description)
VALUES 
  ('General', 'General Department'),
  ('Pediatrics', 'Pediatrics Department'),
  ('Surgery', 'Surgery Department'),
  ('Cardiology', 'Cardiology Department'),
  ('Administration', 'Administration Department')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- CREATE INDEXES
-- ============================================
CREATE INDEX idx_departments_name ON departments(name);
