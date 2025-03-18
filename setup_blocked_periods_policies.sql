-- Habilitar RLS na tabela
ALTER TABLE "public"."blocked_periods" ENABLE ROW LEVEL SECURITY;

-- Criar política para permitir SELECT para todos (anônimo)
CREATE POLICY "Allow SELECT for anonymous" 
ON "public"."blocked_periods"
FOR SELECT 
TO anon
USING (true);

-- Criar política para permitir INSERT para todos (anônimo)
CREATE POLICY "Allow INSERT for anonymous"
ON "public"."blocked_periods"
FOR INSERT 
TO anon
WITH CHECK (true);

-- Criar política para permitir DELETE para todos (anônimo)
CREATE POLICY "Allow DELETE for anonymous"
ON "public"."blocked_periods"
FOR DELETE 
TO anon
USING (true);

-- Garantir que a tabela tem os índices necessários
CREATE INDEX IF NOT EXISTS idx_blocked_periods_dates 
ON "public"."blocked_periods" (start_date, end_date);

-- Garantir que as colunas não podem ser nulas
ALTER TABLE "public"."blocked_periods" 
  ALTER COLUMN start_date SET NOT NULL,
  ALTER COLUMN end_date SET NOT NULL,
  ALTER COLUMN start_time SET NOT NULL,
  ALTER COLUMN end_time SET NOT NULL,
  ALTER COLUMN reason SET NOT NULL; 