-- Migration para adicionar colunas necessárias à tabela reservas existente
-- Mantém os dados existentes e adiciona novos campos

-- Adicionar colunas necessárias para o sistema de reservas
ALTER TABLE reservas 
ADD COLUMN IF NOT EXISTS codigo_reserva TEXT,
ADD COLUMN IF NOT EXISTS nome_cliente TEXT,
ADD COLUMN IF NOT EXISTS email_cliente TEXT,
ADD COLUMN IF NOT EXISTS telefone_cliente TEXT,
ADD COLUMN IF NOT EXISTS data_entrada DATE,
ADD COLUMN IF NOT EXISTS hora_entrada TIME,
ADD COLUMN IF NOT EXISTS data_saida DATE,
ADD COLUMN IF NOT EXISTS hora_saida TIME,
ADD COLUMN IF NOT EXISTS tipo_vaga TEXT,
ADD COLUMN IF NOT EXISTS servicos_opcionais TEXT,
ADD COLUMN IF NOT EXISTS valor_total DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS veiculos JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS metadados JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;

-- Adicionar constraint para codigo_reserva ser único (quando não for null)
ALTER TABLE reservas 
ADD CONSTRAINT reservas_codigo_reserva_unique UNIQUE (codigo_reserva);

-- Adicionar constraint para tipo_vaga
ALTER TABLE reservas 
ADD CONSTRAINT reservas_tipo_vaga_check 
CHECK (tipo_vaga IS NULL OR tipo_vaga IN ('galpao', 'coberta', 'descoberta'));

-- Adicionar constraint para status (incluindo valores antigos e novos)
ALTER TABLE reservas 
DROP CONSTRAINT IF EXISTS reservas_status_check;

ALTER TABLE reservas 
ADD CONSTRAINT reservas_status_check 
CHECK (status IN ('pendente', 'confirmada', 'cancelada', 'concluida'));

-- Criar índices para melhorar a performance
CREATE INDEX IF NOT EXISTS idx_reservas_codigo_reserva ON reservas(codigo_reserva);
CREATE INDEX IF NOT EXISTS idx_reservas_nome_cliente ON reservas(nome_cliente);
CREATE INDEX IF NOT EXISTS idx_reservas_email_cliente ON reservas(email_cliente);
CREATE INDEX IF NOT EXISTS idx_reservas_data_entrada ON reservas(data_entrada);
CREATE INDEX IF NOT EXISTS idx_reservas_tipo_vaga ON reservas(tipo_vaga);
CREATE INDEX IF NOT EXISTS idx_reservas_created_at ON reservas(created_at);

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION atualizar_reservas_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger para atualizar updated_at
DROP TRIGGER IF EXISTS atualizar_reservas_updated_at ON reservas;
CREATE TRIGGER atualizar_reservas_updated_at
  BEFORE UPDATE ON reservas
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_reservas_updated_at();

-- Comentários para documentação
COMMENT ON COLUMN reservas.codigo_reserva IS 'Código único da reserva para identificação';
COMMENT ON COLUMN reservas.nome_cliente IS 'Nome completo do cliente';
COMMENT ON COLUMN reservas.email_cliente IS 'Email do cliente';
COMMENT ON COLUMN reservas.telefone_cliente IS 'Telefone do cliente';
COMMENT ON COLUMN reservas.data_entrada IS 'Data de entrada do veículo';
COMMENT ON COLUMN reservas.hora_entrada IS 'Hora de entrada do veículo';
COMMENT ON COLUMN reservas.data_saida IS 'Data de saída do veículo';
COMMENT ON COLUMN reservas.hora_saida IS 'Hora de saída do veículo';
COMMENT ON COLUMN reservas.tipo_vaga IS 'Tipo de vaga: galpao, coberta ou descoberta';
COMMENT ON COLUMN reservas.servicos_opcionais IS 'Serviços opcionais contratados';
COMMENT ON COLUMN reservas.valor_total IS 'Valor total da reserva';
COMMENT ON COLUMN reservas.veiculos IS 'Dados dos veículos em formato JSON';
COMMENT ON COLUMN reservas.metadados IS 'Metadados adicionais em formato JSON';

-- Atualizar políticas RLS para incluir novos campos
-- Permitir inserção com novos campos
DROP POLICY IF EXISTS "Allow insert to reservas" ON reservas;
CREATE POLICY "Allow insert to reservas"
  ON reservas
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

-- Permitir leitura de todos os campos
DROP POLICY IF EXISTS "Allow public read access to reservas" ON reservas;
CREATE POLICY "Allow public read access to reservas"
  ON reservas
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Permitir atualização de todos os campos
DROP POLICY IF EXISTS "Allow update to reservas" ON reservas;
CREATE POLICY "Allow update to reservas"
  ON reservas
  FOR UPDATE
  TO authenticated
  USING (true); 