-- ============================================
-- MIGRAÇÃO: Criação de Tabelas Normalizadas
-- Data: 2025-12-01
-- Descrição: Cria tabelas clientes, veiculos e lavagens
--           para normalização dos dados de reservas
-- ============================================

-- 1. TABELA CLIENTES
-- ============================================
CREATE TABLE IF NOT EXISTS clientes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome TEXT NOT NULL,
  telefone TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para clientes
CREATE INDEX IF NOT EXISTS idx_clientes_telefone ON clientes(telefone);
CREATE INDEX IF NOT EXISTS idx_clientes_email ON clientes(email);
CREATE INDEX IF NOT EXISTS idx_clientes_nome ON clientes(nome);

-- Trigger para atualizar updated_at em clientes
CREATE OR REPLACE FUNCTION atualizar_clientes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_atualizar_clientes_updated_at
  BEFORE UPDATE ON clientes
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_clientes_updated_at();

-- 2. TABELA VEÍCULOS
-- ============================================
CREATE TABLE IF NOT EXISTS veiculos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cliente_id UUID REFERENCES clientes(id) ON DELETE CASCADE,
  placa TEXT NOT NULL,
  marca TEXT NOT NULL,
  modelo TEXT NOT NULL,
  cor TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(placa, cliente_id)
);

-- Índices para veiculos
CREATE INDEX IF NOT EXISTS idx_veiculos_cliente_id ON veiculos(cliente_id);
CREATE INDEX IF NOT EXISTS idx_veiculos_placa ON veiculos(placa);

-- Trigger para atualizar updated_at em veiculos
CREATE OR REPLACE FUNCTION atualizar_veiculos_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_atualizar_veiculos_updated_at
  BEFORE UPDATE ON veiculos
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_veiculos_updated_at();

-- 3. ADICIONAR COLUNAS À TABELA RESERVAS
-- ============================================
-- Adicionar referências normalizadas se não existirem
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='reservas' AND column_name='cliente_id') THEN
    ALTER TABLE reservas ADD COLUMN cliente_id UUID REFERENCES clientes(id);
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='reservas' AND column_name='veiculo_id') THEN
    ALTER TABLE reservas ADD COLUMN veiculo_id UUID REFERENCES veiculos(id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='reservas' AND column_name='tipo_estacionamento') THEN
    ALTER TABLE reservas ADD COLUMN tipo_estacionamento TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='reservas' AND column_name='entrada') THEN
    ALTER TABLE reservas ADD COLUMN entrada TIMESTAMP WITH TIME ZONE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='reservas' AND column_name='saida') THEN
    ALTER TABLE reservas ADD COLUMN saida TIMESTAMP WITH TIME ZONE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='reservas' AND column_name='servicos') THEN
    ALTER TABLE reservas ADD COLUMN servicos TEXT[];
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='reservas' AND column_name='observacoes') THEN
    ALTER TABLE reservas ADD COLUMN observacoes TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='reservas' AND column_name='lavagem') THEN
    ALTER TABLE reservas ADD COLUMN lavagem TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='reservas' AND column_name='preco_total') THEN
    ALTER TABLE reservas ADD COLUMN preco_total DECIMAL(10, 2);
  END IF;
END $$;

-- Criar índices para as novas colunas
CREATE INDEX IF NOT EXISTS idx_reservas_cliente_id ON reservas(cliente_id);
CREATE INDEX IF NOT EXISTS idx_reservas_veiculo_id ON reservas(veiculo_id);
CREATE INDEX IF NOT EXISTS idx_reservas_entrada ON reservas(entrada);
CREATE INDEX IF NOT EXISTS idx_reservas_saida ON reservas(saida);

-- 4. TABELA LAVAGENS
-- ============================================
CREATE TABLE IF NOT EXISTS lavagens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reserva_id UUID REFERENCES reservas(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('externa', 'completa', 'none')),
  valor DECIMAL(10, 2),
  status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'em_andamento', 'concluida', 'cancelada')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para lavagens
CREATE INDEX IF NOT EXISTS idx_lavagens_reserva_id ON lavagens(reserva_id);
CREATE INDEX IF NOT EXISTS idx_lavagens_status ON lavagens(status);

-- Trigger para atualizar updated_at em lavagens
CREATE OR REPLACE FUNCTION atualizar_lavagens_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_atualizar_lavagens_updated_at
  BEFORE UPDATE ON lavagens
  FOR EACH ROW
  EXECUTE FUNCTION atualizar_lavagens_updated_at();

-- ============================================
-- CONFIGURAR RLS (Row Level Security)
-- ============================================

-- Clientes
ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to clientes"
  ON clientes FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert to clientes via RPC"
  ON clientes FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

CREATE POLICY "Allow update to clientes"
  ON clientes FOR UPDATE
  TO authenticated
  USING (true);

-- Veículos
ALTER TABLE veiculos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to veiculos"
  ON veiculos FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert to veiculos via RPC"
  ON veiculos FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

CREATE POLICY "Allow update to veiculos"
  ON veiculos FOR UPDATE
  TO authenticated
  USING (true);

-- Lavagens
ALTER TABLE lavagens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to lavagens"
  ON lavagens FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow insert to lavagens via RPC"
  ON lavagens FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

CREATE POLICY "Allow update to lavagens"
  ON lavagens FOR UPDATE
  TO authenticated
  USING (true);

-- ============================================
-- COMENTÁRIOS PARA DOCUMENTAÇÃO
-- ============================================

COMMENT ON TABLE clientes IS 'Tabela normalizada para armazenar dados dos clientes';
COMMENT ON TABLE veiculos IS 'Tabela normalizada para armazenar dados dos veículos';
COMMENT ON TABLE lavagens IS 'Tabela para armazenar serviços de lavagem contratados';

COMMENT ON COLUMN clientes.telefone IS 'Telefone único do cliente (usado como chave natural)';
COMMENT ON COLUMN veiculos.placa IS 'Placa do veículo (deve ser única por cliente)';
COMMENT ON COLUMN lavagens.tipo IS 'Tipo de lavagem: externa, completa ou none';
