-- Migração para criar a tabela de reservas
CREATE TABLE IF NOT EXISTS reservas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  codigo_reserva TEXT NOT NULL UNIQUE,
  nome_cliente TEXT NOT NULL,
  email_cliente TEXT NOT NULL,
  telefone_cliente TEXT NOT NULL,
  data_entrada DATE NOT NULL,
  hora_entrada TIME NOT NULL,
  data_saida DATE NOT NULL,
  hora_saida TIME NOT NULL,
  tipo_vaga TEXT NOT NULL CHECK (tipo_vaga IN ('galpao', 'coberta', 'descoberta')),
  servicos_opcionais TEXT,
  valor_total DECIMAL(10, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmada' CHECK (status IN ('confirmada', 'cancelada', 'concluida')),
  veiculos JSONB DEFAULT '[]'::jsonb,
  metadados JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Criar índices para melhorar a performance das consultas
CREATE INDEX IF NOT EXISTS idx_reservas_email_cliente ON reservas(email_cliente);
CREATE INDEX IF NOT EXISTS idx_reservas_data_entrada ON reservas(data_entrada);
CREATE INDEX IF NOT EXISTS idx_reservas_status ON reservas(status);
CREATE INDEX IF NOT EXISTS idx_reservas_codigo_reserva ON reservas(codigo_reserva);
CREATE INDEX IF NOT EXISTS idx_reservas_created_at ON reservas(created_at);

-- Trigger para atualizar o campo updated_at automaticamente
CREATE OR REPLACE FUNCTION atualizar_reservas_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER atualizar_reservas_updated_at
  BEFORE UPDATE ON reservas
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_reservas_updated_at();

-- Configurar RLS (Row Level Security)
ALTER TABLE reservas ENABLE ROW LEVEL SECURITY;

-- Políticas para leitura pública (qualquer usuário autenticado ou não pode visualizar)
CREATE POLICY "Allow public read access to reservas"
  ON reservas
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Políticas para inserção (usuários anônimos e autenticados)
CREATE POLICY "Allow insert to reservas"
  ON reservas
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

-- Políticas para atualização (usuários autenticados)
CREATE POLICY "Allow update to reservas"
  ON reservas
  FOR UPDATE
  TO authenticated
  USING (true);

-- Comentários para documentação
COMMENT ON TABLE reservas IS 'Tabela para armazenar reservas de estacionamento';
COMMENT ON COLUMN reservas.id IS 'ID único da reserva';
COMMENT ON COLUMN reservas.codigo_reserva IS 'Código de reserva único para identificação';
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
COMMENT ON COLUMN reservas.status IS 'Status da reserva: confirmada, cancelada ou concluida';
COMMENT ON COLUMN reservas.veiculos IS 'Dados dos veículos em formato JSON';
COMMENT ON COLUMN reservas.metadados IS 'Metadados adicionais em formato JSON'; 