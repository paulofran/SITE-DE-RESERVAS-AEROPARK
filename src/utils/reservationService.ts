import { supabase } from "@/integrations/supabase/client";
import { v4 as uuidv4 } from "uuid";
import { toISOStringBrasilia, combineDateAndTime } from "@/utils/timezone";

/**
 * Interface para dados do cliente
 */
interface Cliente {
  nome: string;
  telefone: string;
  email: string;
}

/**
 * Interface para dados do veículo
 */
interface Veiculo {
  placa: string;
  marca: string;
  modelo: string;
  cor: string;
}

/**
 * Interface para dados da reserva
 */
interface DadosReserva {
  nome: string;
  email: string;
  telefone: string;
  data_entrada: Date;
  hora_entrada: string;
  data_saida: Date;
  hora_saida: string;
  tipo_vaga: string;
  servicos_opcionais?: string;
  veiculos: Veiculo[];
  valor_total: number;
}

/**
 * Normaliza telefone removendo caracteres não numéricos
 */
const normalizeTelefone = (telefone: string): string => {
  return telefone.replace(/\D/g, '');
};

/**
 * Normaliza placa removendo espaços e convertendo para maiúsculas
 */
const normalizePlaca = (placa: string): string => {
  return placa.replace(/\s+/g, '').toUpperCase();
};

/**
 * Converte tipo de lavagem do formato antigo para o novo
 */
const convertWashType = (servicosOpcionais?: string): string => {
  if (!servicosOpcionais) return 'nenhuma';

  const lower = servicosOpcionais.toLowerCase();
  if (lower.includes('completa')) return 'completa';
  if (lower.includes('externa')) return 'externa';

  return 'nenhuma';
};

/**
 * Converte tipo de vaga do formato antigo (feminino) para o formato do banco (masculino)
 */
const convertTipoVaga = (tipoVaga: string): string => {
  const conversoes: Record<string, string> = {
    'coberta': 'coberto',
    'descoberta': 'descoberto',
    'galpao': 'galpao'
  };

  return conversoes[tipoVaga] || tipoVaga;
};/**
 * Salva uma reserva no Supabase usando a RPC insert_reserva_completa
 * @param reservationData Dados da reserva
 * @returns Objeto com informações de sucesso/erro
 */
export const saveReservationToSupabase = async (reservationData: DadosReserva) => {
  try {
    console.log("📊 Iniciando salvamento da reserva via RPC:", reservationData);

    // Validações básicas
    if (!reservationData) {
      throw new Error("Dados da reserva não fornecidos");
    }

    if (!reservationData.veiculos || !Array.isArray(reservationData.veiculos) || reservationData.veiculos.length === 0) {
      throw new Error("Dados do veículo inválidos ou não fornecidos");
    }

    // Pegar o primeiro veículo (sistema ainda não suporta múltiplos veículos na versão normalizada)
    const primeiroVeiculo = reservationData.veiculos[0];

    // Combinar data e hora para criar timestamps ISO 8601 com fuso -03:00
    const entrada = combineDateAndTime(reservationData.data_entrada, reservationData.hora_entrada);
    const saida = combineDateAndTime(reservationData.data_saida, reservationData.hora_saida);

    // Converter timestamps para ISO 8601 com timezone de Brasília
    const entradaISO = toISOStringBrasilia(entrada);
    const saidaISO = toISOStringBrasilia(saida);

    // Determinar tipo de lavagem e converter para formato do banco
    const lavagem = convertWashType(reservationData.servicos_opcionais);
    const servicos = lavagem !== 'nenhuma' ? [`lavagem_${lavagem}`] : [];

    // Converter tipo de vaga para formato do banco (masculino)
    const tipoEstacionamento = convertTipoVaga(reservationData.tipo_vaga);

    // Gerar código de reserva único
    const codigoReserva = `R-${uuidv4().substring(0, 8).toUpperCase()}`;

    // Montar payload completo e normalizado
    const payload = {
      cliente: {
        nome: reservationData.nome.trim(),
        telefone: normalizeTelefone(reservationData.telefone),
        email: reservationData.email.trim().toLowerCase()
      },
      veiculo: {
        placa: normalizePlaca(primeiroVeiculo.placa),
        marca: primeiroVeiculo.marca?.trim() || 'Não informado',
        modelo: primeiroVeiculo.modelo?.trim() || 'Não informado',
        cor: primeiroVeiculo.cor?.trim() || 'Não informado'
      },
      reserva: {
        tipo_estacionamento: tipoEstacionamento,
        entrada: entradaISO,
        saida: saidaISO,
        servicos: servicos,
        observacoes: "",
        lavagem: lavagem || 'nenhuma',
        codigo_reserva: codigoReserva,
        preco_total: reservationData.valor_total || 0
      }
    };

    console.log("📤 Payload sendo enviado para RPC:", JSON.stringify(payload, null, 2));

    // Chamar a RPC function no Supabase
    const { data, error } = await supabase.rpc('insert_reserva_completa', { payload });

    console.log("📥 Resposta da RPC - data:", data);
    console.log("📥 Resposta da RPC - error:", error);

    if (error) {
      console.error("🚨 Erro ao chamar RPC insert_reserva_completa:", error);

      // Verificar se é erro de reserva duplicada
      if (error.message && error.message.includes('já existe uma reserva')) {
        return {
          success: false,
          error: "Este veículo já possui uma reserva confirmada para o período selecionado. Por favor, escolha outro período.",
          details: error,
          isDuplicateReservation: true
        };
      }

      return {
        success: false,
        error: error.message,
        details: error
      };
    }

    // Verificar se a RPC retornou sucesso
    if (data && typeof data === 'object' && 'success' in data) {
      if (data.success) {
        console.log("✅ Reserva salva com sucesso via RPC:", data);
        return {
          success: true,
          data: data,
          reservationId: data.reserva_id,
          codigoReserva: data.codigo_reserva
        };
      } else {
        console.error("🚨 RPC retornou erro:", data);
        return {
          success: false,
          error: data.error || "Erro desconhecido ao criar reserva",
          details: data
        };
      }
    }

    // Se chegou aqui, algo inesperado aconteceu
    console.error("🚨 Resposta inesperada da RPC:", data);
    return {
      success: false,
      error: "Resposta inesperada do servidor",
      details: data
    };

  } catch (error) {
    console.error("🚨 Erro ao processar reserva:", error);
    const errorMessage = error instanceof Error ? error.message : "Erro desconhecido ao salvar reserva";
    return {
      success: false,
      error: errorMessage,
      details: error instanceof Error ? error.stack : undefined
    };
  }
};

/**
 * Interface para compatibilidade com código antigo
 * @deprecated Use saveReservationToSupabase com a nova estrutura
 */
export interface DadosReservaLegacy {
  id?: string;
  nome: string;
  email: string;
  telefone: string;
  data_entrada: Date | string;
  hora_entrada: string;
  data_saida: Date | string;
  hora_saida: string;
  tipo_vaga: string;
  servicos_opcionais?: string;
  veiculos: Veiculo[];
  valor_total: number;
} 