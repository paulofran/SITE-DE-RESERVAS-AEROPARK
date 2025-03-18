import { fetchPrices, getCurrentPrices } from '@/utils/parkingCalculator';
import { getBlockedPeriods } from '@/utils/blockedPeriodsService';

/**
 * Script para inicializar o aplicativo com dados padrão
 * Este script carrega os preços e períodos bloqueados no cache
 * para garantir que o aplicativo funcione mesmo sem conexão com o banco de dados
 */
async function initializeApp() {
  console.log('Inicializando aplicativo...');
  
  try {
    // Inicializa os preços
    console.log('Carregando preços...');
    await fetchPrices();
    const prices = getCurrentPrices();
    console.log('Preços carregados:', prices);
    
    // Inicializa os períodos bloqueados
    console.log('Carregando períodos bloqueados...');
    const blockedPeriods = await getBlockedPeriods();
    console.log(`${blockedPeriods.length} períodos bloqueados carregados`);
    
    console.log('Aplicativo inicializado com sucesso!');
    return {
      success: true,
      prices,
      blockedPeriodsCount: blockedPeriods.length
    };
  } catch (error) {
    console.error('Erro ao inicializar aplicativo:', error);
    return {
      success: false,
      error
    };
  }
}

// Executa a inicialização
initializeApp().then(result => {
  console.log('Resultado da inicialização:', result);
});

export default initializeApp; 