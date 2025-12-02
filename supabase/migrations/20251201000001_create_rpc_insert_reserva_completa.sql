-- ============================================
-- RPC FUNCTION: insert_reserva_completa
-- Data: 2025-12-01
-- Descrição: Function que recebe payload completo e 
--           organiza dados nas tabelas normalizadas
-- ============================================

CREATE OR REPLACE FUNCTION insert_reserva_completa(payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_cliente_id UUID;
  v_veiculo_id UUID;
  v_reserva_id UUID;
  v_lavagem_id UUID;
  v_codigo_reserva TEXT;
  v_cliente JSONB;
  v_veiculo JSONB;
  v_reserva JSONB;
  v_entrada TIMESTAMP WITH TIME ZONE;
  v_saida TIMESTAMP WITH TIME ZONE;
  v_servicos TEXT[];
  v_lavagem TEXT;
  v_result JSONB;
BEGIN
  -- Extrair dados do payload
  v_cliente := payload->'cliente';
  v_veiculo := payload->'veiculo';
  v_reserva := payload->'reserva';

  -- Validar payload
  IF v_cliente IS NULL OR v_veiculo IS NULL OR v_reserva IS NULL THEN
    RAISE EXCEPTION 'Payload inválido: cliente, veiculo e reserva são obrigatórios';
  END IF;

  -- Validar campos obrigatórios do cliente
  IF v_cliente->>'nome' IS NULL OR v_cliente->>'telefone' IS NULL OR v_cliente->>'email' IS NULL THEN
    RAISE EXCEPTION 'Dados do cliente incompletos: nome, telefone e email são obrigatórios';
  END IF;

  -- Validar campos obrigatórios do veículo
  IF v_veiculo->>'placa' IS NULL OR v_veiculo->>'marca' IS NULL OR 
     v_veiculo->>'modelo' IS NULL OR v_veiculo->>'cor' IS NULL THEN
    RAISE EXCEPTION 'Dados do veículo incompletos: placa, marca, modelo e cor são obrigatórios';
  END IF;

  -- Validar campos obrigatórios da reserva
  IF v_reserva->>'entrada' IS NULL OR v_reserva->>'saida' IS NULL OR 
     v_reserva->>'tipo_estacionamento' IS NULL THEN
    RAISE EXCEPTION 'Dados da reserva incompletos: entrada, saida e tipo_estacionamento são obrigatórios';
  END IF;

  -- Normalizar telefone (apenas números)
  v_cliente := jsonb_set(
    v_cliente,
    '{telefone}',
    to_jsonb(regexp_replace(v_cliente->>'telefone', '[^0-9]', '', 'g'))
  );

  -- Normalizar placa (sem espaços, maiúsculas)
  v_veiculo := jsonb_set(
    v_veiculo,
    '{placa}',
    to_jsonb(upper(regexp_replace(v_veiculo->>'placa', '\s+', '', 'g')))
  );

  -- Converter timestamps de entrada e saída
  v_entrada := (v_reserva->>'entrada')::TIMESTAMP WITH TIME ZONE;
  v_saida := (v_reserva->>'saida')::TIMESTAMP WITH TIME ZONE;

  -- Extrair array de serviços
  v_servicos := ARRAY(SELECT jsonb_array_elements_text(v_reserva->'servicos'));
  
  -- Extrair tipo de lavagem
  v_lavagem := COALESCE(v_reserva->>'lavagem', 'none');

  -- ============================================
  -- 1. INSERIR OU LOCALIZAR CLIENTE
  -- ============================================
  
  -- Tentar localizar cliente existente pelo telefone
  SELECT id INTO v_cliente_id
  FROM clientes
  WHERE telefone = v_cliente->>'telefone'
  LIMIT 1;

  -- Se não encontrou, inserir novo cliente
  IF v_cliente_id IS NULL THEN
    INSERT INTO clientes (nome, telefone, email)
    VALUES (
      v_cliente->>'nome',
      v_cliente->>'telefone',
      v_cliente->>'email'
    )
    RETURNING id INTO v_cliente_id;
    
    RAISE NOTICE 'Novo cliente criado com ID: %', v_cliente_id;
  ELSE
    -- Atualizar dados do cliente se já existir
    UPDATE clientes
    SET 
      nome = v_cliente->>'nome',
      email = v_cliente->>'email',
      updated_at = CURRENT_TIMESTAMP
    WHERE id = v_cliente_id;
    
    RAISE NOTICE 'Cliente existente atualizado: %', v_cliente_id;
  END IF;

  -- ============================================
  -- 2. INSERIR OU LOCALIZAR VEÍCULO
  -- ============================================
  
  -- Tentar localizar veículo existente pela placa e cliente
  SELECT id INTO v_veiculo_id
  FROM veiculos
  WHERE placa = v_veiculo->>'placa' 
    AND cliente_id = v_cliente_id
  LIMIT 1;

  -- Se não encontrou, inserir novo veículo
  IF v_veiculo_id IS NULL THEN
    INSERT INTO veiculos (cliente_id, placa, marca, modelo, cor)
    VALUES (
      v_cliente_id,
      v_veiculo->>'placa',
      v_veiculo->>'marca',
      v_veiculo->>'modelo',
      v_veiculo->>'cor'
    )
    RETURNING id INTO v_veiculo_id;
    
    RAISE NOTICE 'Novo veículo criado com ID: %', v_veiculo_id;
  ELSE
    -- Atualizar dados do veículo se já existir
    UPDATE veiculos
    SET 
      marca = v_veiculo->>'marca',
      modelo = v_veiculo->>'modelo',
      cor = v_veiculo->>'cor',
      updated_at = CURRENT_TIMESTAMP
    WHERE id = v_veiculo_id;
    
    RAISE NOTICE 'Veículo existente atualizado: %', v_veiculo_id;
  END IF;

  -- ============================================
  -- 3. VERIFICAR CONFLITO DE RESERVAS
  -- ============================================
  
  -- Verificar se já existe uma reserva confirmada para este veículo
  -- no período solicitado (usando OVERLAPS para detectar sobreposição)
  IF EXISTS (
    SELECT 1
    FROM reservas
    WHERE veiculo_id = v_veiculo_id
      AND status = 'confirmada'
      AND (entrada, saida) OVERLAPS (v_entrada, v_saida)
  ) THEN
    RAISE EXCEPTION 'Já existe uma reserva confirmada para este veículo no período solicitado. Por favor, escolha outro período.';
  END IF;

  -- ============================================
  -- 4. INSERIR RESERVA
  -- ============================================
  
  -- Gerar código de reserva único
  v_codigo_reserva := COALESCE(
    v_reserva->>'codigo_reserva',
    'R-' || upper(substring(v_cliente_id::text, 1, 8))
  );

  -- Inserir nova reserva com TODAS as colunas (antigas e novas)
  INSERT INTO reservas (
    -- Novas colunas normalizadas
    cliente_id,
    veiculo_id,
    tipo_estacionamento,
    entrada,
    saida,
    servicos,
    observacoes,
    lavagem,
    preco_total,
    codigo_reserva,
    -- Colunas antigas (para compatibilidade)
    nome_cliente,
    email_cliente,
    telefone_cliente,
    data_entrada,
    hora_entrada,
    data_saida,
    hora_saida,
    tipo_vaga,
    servicos_opcionais,
    valor_total,
    veiculos,
    status,
    metadados
  )
  VALUES (
    -- Novas colunas
    v_cliente_id,
    v_veiculo_id,
    v_reserva->>'tipo_estacionamento',
    v_entrada,
    v_saida,
    v_servicos,
    COALESCE(v_reserva->>'observacoes', ''),
    v_lavagem,
    COALESCE((v_reserva->>'preco_total')::DECIMAL, 0),
    v_codigo_reserva,
    -- Colunas antigas (duplicadas para compatibilidade)
    v_cliente->>'nome',
    v_cliente->>'email',
    v_cliente->>'telefone',
    v_entrada::DATE,
    v_entrada::TIME,
    v_saida::DATE,
    v_saida::TIME,
    v_reserva->>'tipo_estacionamento',
    v_lavagem,
    COALESCE((v_reserva->>'preco_total')::DECIMAL, 0),
    jsonb_build_array(v_veiculo),
    'confirmada',
    jsonb_build_object(
      'origem', 'site',
      'data_criacao', CURRENT_TIMESTAMP,
      'versao_api', '2.0'
    )
  )
  RETURNING id INTO v_reserva_id;

  RAISE NOTICE 'Nova reserva criada com ID: % e código: %', v_reserva_id, v_codigo_reserva;

  -- ============================================
  -- 5. CRIAR LAVAGEM SE HOUVER
  -- ============================================
  
  IF v_lavagem IS NOT NULL AND v_lavagem != 'none' THEN
    -- Determinar valor da lavagem (pode ser passado no payload ou calculado)
    INSERT INTO lavagens (reserva_id, tipo, valor, status)
    VALUES (
      v_reserva_id,
      v_lavagem,
      CASE 
        WHEN v_lavagem = 'externa' THEN 50.00
        WHEN v_lavagem = 'completa' THEN 80.00
        ELSE 0.00
      END,
      'pendente'
    )
    RETURNING id INTO v_lavagem_id;
    
    RAISE NOTICE 'Lavagem criada com ID: %', v_lavagem_id;
  END IF;

  -- ============================================
  -- 6. RETORNAR RESULTADO
  -- ============================================
  
  v_result := jsonb_build_object(
    'success', true,
    'reserva_id', v_reserva_id,
    'codigo_reserva', v_codigo_reserva,
    'cliente_id', v_cliente_id,
    'veiculo_id', v_veiculo_id,
    'lavagem_id', v_lavagem_id,
    'message', 'Reserva criada com sucesso'
  );

  RETURN v_result;

EXCEPTION
  WHEN OTHERS THEN
    -- Em caso de erro, retornar informações detalhadas
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM,
      'detail', SQLSTATE,
      'message', 'Erro ao criar reserva'
    );
END;
$$;

-- ============================================
-- CONFIGURAR PERMISSÕES
-- ============================================

-- Permitir execução da function para usuários anônimos e autenticados
GRANT EXECUTE ON FUNCTION insert_reserva_completa(JSONB) TO anon, authenticated;

-- ============================================
-- COMENTÁRIOS PARA DOCUMENTAÇÃO
-- ============================================

COMMENT ON FUNCTION insert_reserva_completa IS 
'Function RPC que recebe payload completo de reserva e organiza dados nas tabelas normalizadas.
Previne duplicação de clientes/veículos e garante integridade dos dados.
Payload esperado: {"cliente": {...}, "veiculo": {...}, "reserva": {...}}
IMPORTANTE: tipo_estacionamento aceita: galpao, coberto, descoberto (masculino)
status aceita: pendente, ativo, cancelado, concluido
lavagem: nenhuma, externa, completa';
