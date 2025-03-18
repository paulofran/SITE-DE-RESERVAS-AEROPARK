-- Create blocked_periods table
CREATE TABLE IF NOT EXISTS blocked_periods (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  start_time TIME NOT NULL DEFAULT '00:00',
  end_time TIME NOT NULL DEFAULT '23:59',
  reason TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create trigger to update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_blocked_periods_updated_at
  BEFORE UPDATE ON blocked_periods
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create RLS policies
ALTER TABLE blocked_periods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anonymous read access"
  ON blocked_periods
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow authenticated insert"
  ON blocked_periods
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated delete"
  ON blocked_periods
  FOR DELETE
  TO authenticated
  USING (true); 