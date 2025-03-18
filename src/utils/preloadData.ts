import { fetchPrices } from './parkingCalculator';
import { getBlockedPeriods } from './blockedPeriodsService';

// Flag para controlar se os dados já foram carregados nesta sessão
let dataAlreadyLoaded = false;
const LOAD_TIMESTAMP_KEY = 'AEROPARK_LAST_LOAD_TIMESTAMP';

/**
 * Pré-carrega todos os dados necessários para a aplicação funcionar offline
 * Esta função deve ser chamada o mais cedo possível na inicialização da aplicação
 * e garante que os dados sejam carregados apenas uma vez por sessão
 */
export const preloadAllData = async () => {
  // Verifica se os dados já foram carregados nesta sessão
  if (dataAlreadyLoaded) {
    console.log('Dados já foram carregados nesta sessão. Ignorando nova requisição.');
    return true;
  }

  // Verifica se os dados foram carregados recentemente (últimos 30 minutos)
  try {
    const lastLoadTimestamp = localStorage.getItem(LOAD_TIMESTAMP_KEY);
    if (lastLoadTimestamp) {
      const lastLoad = parseInt(lastLoadTimestamp, 10);
      const now = Date.now();
      const timeSinceLastLoad = now - lastLoad;
      
      // Se os dados foram carregados nos últimos 30 minutos, não carrega novamente
      if (timeSinceLastLoad < 30 * 60 * 1000) {
        console.log(`Dados foram carregados há ${Math.round(timeSinceLastLoad/60000)} minutos. Usando cache.`);
        dataAlreadyLoaded = true;
        return true;
      }
    }
  } catch (error) {
    console.warn('Erro ao verificar timestamp de carregamento:', error);
  }

  console.log('Iniciando pré-carregamento de dados...');
  
  try {
    // Carrega os preços em paralelo com os períodos bloqueados
    const [prices, blockedPeriods] = await Promise.allSettled([
      fetchPrices(),
      getBlockedPeriods()
    ]);
    
    // Verifica o resultado de cada promessa
    if (prices.status === 'fulfilled') {
      console.log('Preços pré-carregados com sucesso');
    } else {
      console.error('Falha ao pré-carregar preços:', prices.reason);
    }
    
    if (blockedPeriods.status === 'fulfilled') {
      console.log(`${blockedPeriods.value.length} períodos bloqueados pré-carregados com sucesso`);
    } else {
      console.error('Falha ao pré-carregar períodos bloqueados:', blockedPeriods.reason);
    }
    
    // Marca que os dados foram carregados nesta sessão
    dataAlreadyLoaded = true;
    
    // Salva o timestamp do carregamento
    try {
      localStorage.setItem(LOAD_TIMESTAMP_KEY, Date.now().toString());
    } catch (error) {
      console.warn('Erro ao salvar timestamp de carregamento:', error);
    }
    
    console.log('Pré-carregamento de dados concluído');
    return true;
  } catch (error) {
    console.error('Erro durante o pré-carregamento de dados:', error);
    return false;
  }
};

// Exporta uma função para verificar se os dados estão disponíveis offline
export const isDataAvailableOffline = () => {
  try {
    const hasPrices = localStorage.getItem('AEROPARK_LAST_PRICES') !== null;
    const hasBlockedPeriods = localStorage.getItem('AEROPARK_BLOCKED_PERIODS') !== null;
    return { hasPrices, hasBlockedPeriods, isFullyAvailable: hasPrices && hasBlockedPeriods };
  } catch (error) {
    console.error('Erro ao verificar disponibilidade offline:', error);
    return { hasPrices: false, hasBlockedPeriods: false, isFullyAvailable: false };
  }
};

// Exporta uma função para limpar o cache
export const clearDataCache = () => {
  try {
    localStorage.removeItem('AEROPARK_LAST_PRICES');
    localStorage.removeItem('AEROPARK_BLOCKED_PERIODS');
    localStorage.removeItem('AEROPARK_PRICES_ERROR');
    localStorage.removeItem('AEROPARK_BLOCKED_PERIODS_ERROR');
    localStorage.removeItem(LOAD_TIMESTAMP_KEY);
    dataAlreadyLoaded = false;
    console.log('Cache de dados limpo com sucesso');
    return true;
  } catch (error) {
    console.error('Erro ao limpar cache de dados:', error);
    return false;
  }
};

// Exporta uma função para forçar o recarregamento dos dados
export const forceReloadData = async () => {
  dataAlreadyLoaded = false;
  localStorage.removeItem(LOAD_TIMESTAMP_KEY);
  return await preloadAllData();
};

// Exporta uma função para obter informações sobre erros
export const getErrorInfo = () => {
  try {
    const pricesError = localStorage.getItem('AEROPARK_PRICES_ERROR');
    const blockedPeriodsError = localStorage.getItem('AEROPARK_BLOCKED_PERIODS_ERROR');
    
    return {
      pricesError: pricesError ? JSON.parse(pricesError) : null,
      blockedPeriodsError: blockedPeriodsError ? JSON.parse(blockedPeriodsError) : null,
      hasErrors: pricesError !== null || blockedPeriodsError !== null
    };
  } catch (error) {
    console.error('Erro ao obter informações de erro:', error);
    return { pricesError: null, blockedPeriodsError: null, hasErrors: false };
  }
}; 