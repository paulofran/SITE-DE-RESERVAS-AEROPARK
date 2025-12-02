import { supabase } from "@/integrations/supabase/client";

export const testDatabaseConnection = async () => {
  try {
    console.log('Iniciando teste de conexão com o banco de dados...');

    // Teste 1: Verificar conexão com parking_prices
    const { data: prices, error: pricesError } = await supabase
      .from('parking_prices')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1);
    
    if (pricesError) {
      console.error('Erro ao acessar parking_prices:', pricesError);
    } else {
      console.log('Conexão com parking_prices OK!', prices);
      
      if (prices && prices.length > 0) {
        console.log('Preços atuais:');
        console.log('Galpão:', {
          daily: prices[0].galpao_daily,
          weekly: prices[0].galpao_weekly
        });
        console.log('Coberta:', {
          daily: prices[0].coberta_daily,
          weekly: prices[0].coberta_weekly
        });
        console.log('Descoberta:', {
          daily: prices[0].descoberta_daily,
          weekly: prices[0].descoberta_weekly
        });
      } else {
        console.warn('Nenhum preço encontrado na tabela parking_prices');
      }
    }

    // Teste 2: Verificar conexão com periodos_bloqueados
    const { data: blockedPeriods, error: blockedError } = await supabase
      .from('periodos_bloqueados')
      .select('*')
      .limit(1);
    
    if (blockedError) {
      console.error('Erro ao acessar periodos_bloqueados:', blockedError);
    } else {
      console.log('Conexão com periodos_bloqueados OK!', blockedPeriods);
    }

    return {
      parkingPricesStatus: !pricesError,
      blockedPeriodsStatus: !blockedError,
      parkingPricesData: prices,
      parkingPricesError: pricesError,
      blockedPeriodsError: blockedError
    };
  } catch (error) {
    console.error('Erro ao testar conexão:', error);
    return {
      parkingPricesStatus: false,
      blockedPeriodsStatus: false,
      error
    };
  }
}; 