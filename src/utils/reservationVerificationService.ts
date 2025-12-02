import { supabase } from "@/integrations/supabase/client";

/**
 * Verifica se a tabela reservas está configurada corretamente
 */
export const verificarTabelaReservas = async () => {
  try {
    console.log("🔍 Verificando configuração da tabela reservas...");
    
    // Tentar buscar registros para verificar se a tabela existe
    const { data, error } = await supabase
      .from('reservas')
      .select('*')
      .limit(1);
    
    if (error) {
      console.error("❌ Erro ao acessar tabela reservas:", error);
      return {
        success: false,
        error: error.message,
        needsMigration: error.message.includes('does not exist')
      };
    }
    
    // Verificar se as colunas necessárias existem
    const testData = {
      codigo_reserva: 'TEST123',
      nome_cliente: 'Teste',
      email_cliente: 'teste@teste.com',
      telefone_cliente: '123456789',
      data_entrada: '2024-12-25',
      hora_entrada: '08:00',
      data_saida: '2024-12-25',
      hora_saida: '18:00',
      tipo_vaga: 'descoberta',
      valor_total: 50.00,
      status: 'confirmada',
      veiculos: [],
      metadados: { teste: true }
    };
    
    // Testar se conseguimos inserir com a nova estrutura
    const { data: insertData, error: insertError } = await supabase
      .from('reservas')
      .insert(testData)
      .select();
    
    if (insertError) {
      console.error("❌ Erro ao testar inserção:", insertError);
      return {
        success: false,
        error: insertError.message,
        needsMigration: insertError.message.includes('does not exist')
      };
    }
    
    // Limpar dados de teste
    if (insertData && insertData.length > 0) {
      await supabase
        .from('reservas')
        .delete()
        .eq('id', insertData[0].id);
    }
    
    console.log("✅ Tabela reservas configurada corretamente!");
    return {
      success: true,
      message: "Tabela reservas está funcionando corretamente"
    };
    
  } catch (error) {
    console.error("❌ Erro ao verificar tabela reservas:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido"
    };
  }
};

/**
 * Lista as reservas mais recentes
 */
export const listarReservasRecentes = async (limit: number = 10) => {
  try {
    console.log("📋 Buscando reservas recentes...");
    
    const { data, error } = await supabase
      .from('reservas')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error) {
      console.error("❌ Erro ao buscar reservas:", error);
      return {
        success: false,
        error: error.message
      };
    }
    
    console.log(`✅ ${data.length} reservas encontradas`);
    return {
      success: true,
      data,
      count: data.length
    };
    
  } catch (error) {
    console.error("❌ Erro ao listar reservas:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido"
    };
  }
};

/**
 * Busca uma reserva específica por código
 */
export const buscarReservaPorCodigo = async (codigo: string) => {
  try {
    console.log("🔍 Buscando reserva por código:", codigo);
    
    const { data, error } = await supabase
      .from('reservas')
      .select('*')
      .eq('codigo_reserva', codigo)
      .single();
    
    if (error) {
      console.error("❌ Erro ao buscar reserva:", error);
      return {
        success: false,
        error: error.message
      };
    }
    
    console.log("✅ Reserva encontrada:", data);
    return {
      success: true,
      data
    };
    
  } catch (error) {
    console.error("❌ Erro ao buscar reserva:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido"
    };
  }
};

/**
 * Verifica estatísticas das reservas
 */
export const obterEstatisticasReservas = async () => {
  try {
    console.log("📊 Obtendo estatísticas das reservas...");
    
    // Total de reservas
    const { count: totalReservas, error: errorTotal } = await supabase
      .from('reservas')
      .select('*', { count: 'exact', head: true });
    
    if (errorTotal) {
      console.error("❌ Erro ao contar reservas:", errorTotal);
      return {
        success: false,
        error: errorTotal.message
      };
    }
    
    // Reservas por status
    const { data: reservasPorStatus, error: errorStatus } = await supabase
      .from('reservas')
      .select('status')
      .not('status', 'is', null);
    
    if (errorStatus) {
      console.error("❌ Erro ao buscar status das reservas:", errorStatus);
      return {
        success: false,
        error: errorStatus.message
      };
    }
    
    // Contar por status
    const statusCount = reservasPorStatus.reduce((acc, reserva) => {
      acc[reserva.status] = (acc[reserva.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    console.log("✅ Estatísticas obtidas com sucesso");
    return {
      success: true,
      data: {
        totalReservas: totalReservas || 0,
        statusCount
      }
    };
    
  } catch (error) {
    console.error("❌ Erro ao obter estatísticas:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Erro desconhecido"
    };
  }
}; 