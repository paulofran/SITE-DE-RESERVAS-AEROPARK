-- Criar tabela precos_estacionamento
CREATE TABLE IF NOT EXISTS precos_estacionamento (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    galpao_diario DECIMAL(10,2) NOT NULL DEFAULT 30.00,
    galpao_semanal DECIMAL(10,2) NOT NULL DEFAULT 25.00,
    coberta_diario DECIMAL(10,2) NOT NULL DEFAULT 26.90,
    coberta_semanal DECIMAL(10,2) NOT NULL DEFAULT 18.00,
    descoberta_diario DECIMAL(10,2) NOT NULL DEFAULT 20.00,
    descoberta_semanal DECIMAL(10,2) NOT NULL DEFAULT 17.00,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Criar índice para melhor performance
CREATE INDEX IF NOT EXISTS idx_precos_estacionamento_atualizado_em ON precos_estacionamento(atualizado_em DESC);

-- Criar função para atualizar atualizado_em automaticamente
CREATE OR REPLACE FUNCTION atualizar_precos_estacionamento_atualizado_em()
RETURNS TRIGGER AS $$
BEGIN
    NEW.atualizado_em = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Criar trigger para atualizar atualizado_em
CREATE TRIGGER precos_estacionamento_atualizado_em_trigger
    BEFORE UPDATE ON precos_estacionamento
    FOR EACH ROW
    EXECUTE FUNCTION atualizar_precos_estacionamento_atualizado_em();

-- Inserir preços padrão
INSERT INTO precos_estacionamento (
    galpao_diario, 
    galpao_semanal, 
    coberta_diario, 
    coberta_semanal, 
    descoberta_diario, 
    descoberta_semanal
) VALUES (
    30.00, 
    25.00, 
    26.90, 
    18.00, 
    20.00, 
    17.00
); 