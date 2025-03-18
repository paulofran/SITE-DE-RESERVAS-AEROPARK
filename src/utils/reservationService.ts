import { supabase } from "@/integrations/supabase/client";
import { v4 as uuidv4 } from "uuid";
import type { Json } from "@/integrations/supabase/types";

interface Veiculo {
  id?: string;
  placa: string;
  marca: string;
  modelo: string;
  cor: string;
}

interface DadosReserva {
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

/**
 * Salva uma reserva no Supabase
 * @param reservationData Dados da reserva
 * @returns Objeto com informações de sucesso/erro
 */
export const saveReservationToSupabase = async (reservationData: DadosReserva) => {
  try {
    console.log("📊 Iniciando salvamento da reserva no Supabase:", reservationData);
    
    if (!reservationData) {
      throw new Error("Dados da reserva não fornecidos");
    }

    if (!reservationData.veiculos || !Array.isArray(reservationData.veiculos) || reservationData.veiculos.length === 0) {
      throw new Error("Dados do veículo inválidos ou não fornecidos");
    }
    
    // Gerar ID da reserva se não fornecido
    const reservationId = reservationData.id || uuidv4();
    
    // Formatar datas
    const formatarData = (data: Date | string): string => {
      if (data instanceof Date) {
        return data.toISOString().split('T')[0];
      } else if (typeof data === 'string') {
        if (data.includes('T')) {
          return data.split('T')[0];
        }
        return data;
      }
      return new Date().toISOString().split('T')[0];
    };
    
    // Preparar dados para inserção na tabela 'reservas'
    const dadosReserva = {
      id: reservationId,
      codigo_reserva: reservationId.substring(0, 8).toUpperCase(),
      nome_cliente: reservationData.nome,
      email_cliente: reservationData.email,
      telefone_cliente: reservationData.telefone,
      data_entrada: formatarData(reservationData.data_entrada),
      hora_entrada: reservationData.hora_entrada,
      data_saida: formatarData(reservationData.data_saida),
      hora_saida: reservationData.hora_saida,
      tipo_vaga: reservationData.tipo_vaga,
      servicos_opcionais: reservationData.servicos_opcionais || null,
      valor_total: reservationData.valor_total,
      veiculos: reservationData.veiculos as unknown as Json,
      status: "confirmada",
      metadados: {
        origem: "site",
        data_criacao: new Date().toISOString()
      } as Json
    };
    
    // Inserir na tabela 'reservas'
    const { data, error } = await supabase
      .from('reservas')
      .insert(dadosReserva)
      .select();
    
    if (error) {
      console.error("🚨 Erro ao salvar reserva no Supabase:", error);
      return { 
        success: false, 
        error: error.message,
        details: error
      };
    }
    
    console.log("✅ Reserva salva com sucesso no Supabase:", data);
    return { 
      success: true, 
      data,
      reservationId
    };
    
  } catch (error) {
    console.error("🚨 Erro ao processar reserva para Supabase:", error);
    const errorMessage = error instanceof Error ? error.message : "Erro desconhecido ao salvar reserva";
    return { 
      success: false, 
      error: errorMessage,
      details: error instanceof Error ? error.stack : undefined
    };
  }
}; 