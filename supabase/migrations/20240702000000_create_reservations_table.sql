-- Migração para criar a tabela de reservas
CREATE TABLE IF NOT EXISTS reservations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reservation_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  entry_date DATE NOT NULL,
  entry_time TIME NOT NULL,
  exit_date DATE NOT NULL,
  exit_time TIME NOT NULL,
  spot_type TEXT NOT NULL CHECK (spot_type IN ('galpao', 'coberta', 'descoberta')),
  optional_services TEXT,
  total_amount DECIMAL(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled', 'completed')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid')),
  vehicles JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  -- Campo JSON para dados adicionais
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Criar índices para melhorar a performance das consultas
CREATE INDEX IF NOT EXISTS idx_reservations_customer_email ON reservations(customer_email);
CREATE INDEX IF NOT EXISTS idx_reservations_entry_date ON reservations(entry_date);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON reservations(status);

-- Trigger para atualizar o campo updated_at automaticamente
CREATE OR REPLACE FUNCTION update_reservations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_reservations_updated_at
  BEFORE UPDATE ON reservations
  FOR EACH ROW
  EXECUTE FUNCTION update_reservations_updated_at();

-- Configurar RLS (Row Level Security)
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;

-- Políticas para leitura pública (qualquer usuário autenticado ou não pode visualizar)
CREATE POLICY "Allow public read access to reservations"
  ON reservations
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Políticas para inserção e atualização (usuários anônimos e autenticados)
CREATE POLICY "Allow insert to reservations"
  ON reservations
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

CREATE POLICY "Allow update to reservations"
  ON reservations
  FOR UPDATE
  TO authenticated
  USING (true); 