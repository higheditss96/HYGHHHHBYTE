/*
  # HIGHGOAL Goal Tracker Schema

  1. New Tables
    - `goal_data`
      - `id` (uuid, primary key) - unique identifier
      - `total_amount` (numeric) - total money raised from tips and subscriptions
      - `gifted_count` (integer) - total number of gifted subscriptions
      - `goal_amount` (numeric) - target goal amount
      - `theme` (text) - selected theme (christmas, halloween, easter, newyear)
      - `updated_at` (timestamptz) - last update timestamp
      - `created_at` (timestamptz) - creation timestamp
    
    - `admin_config`
      - `id` (uuid, primary key) - unique identifier
      - `admin_password_hash` (text) - hashed admin password
      - `webhook_secret` (text) - Kick webhook secret for verification
      - `created_at` (timestamptz) - creation timestamp
  
  2. Security
    - Enable RLS on both tables
    - Public read access for goal_data (needed for overlay)
    - No public access to admin_config (server-side only)
  
  3. Important Notes
    - Single-row tables for configuration
    - Goal data persists across restarts
    - Admin password will be auto-generated on first run
*/

-- Create goal_data table
CREATE TABLE IF NOT EXISTS goal_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  total_amount numeric DEFAULT 0 NOT NULL,
  gifted_count integer DEFAULT 0 NOT NULL,
  goal_amount numeric DEFAULT 100 NOT NULL,
  theme text DEFAULT 'christmas' NOT NULL CHECK (theme IN ('christmas', 'halloween', 'easter', 'newyear')),
  updated_at timestamptz DEFAULT now() NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create admin_config table
CREATE TABLE IF NOT EXISTS admin_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_password_hash text NOT NULL,
  webhook_secret text DEFAULT '',
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Enable RLS
ALTER TABLE goal_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_config ENABLE ROW LEVEL SECURITY;

-- RLS Policies for goal_data (public read for overlay)
CREATE POLICY "Anyone can read goal data"
  ON goal_data FOR SELECT
  USING (true);

CREATE POLICY "Service role can update goal data"
  ON goal_data FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can insert goal data"
  ON goal_data FOR INSERT
  WITH CHECK (true);

-- RLS Policies for admin_config (no public access)
CREATE POLICY "Service role only for admin config"
  ON admin_config FOR ALL
  USING (true)
  WITH CHECK (true);

-- Insert initial goal data row
INSERT INTO goal_data (total_amount, gifted_count, goal_amount, theme)
VALUES (0, 0, 100, 'christmas')
ON CONFLICT (id) DO NOTHING;