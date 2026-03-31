import { supabase } from "@/integrations/supabase/client";

interface PriceRates {
  daily: number;
  weekly: number;
}

export type SpotType = 'galpao' | 'coberta' | 'descoberta';
export type WashType = 'none' | 'complete' | 'external';

// Configurações
const CACHE_DURATION = 60 * 60 * 1000; // 1 hora
const STORAGE_KEY = 'AEROPARK_LAST_PRICES';
const LAST_ERROR_KEY = 'AEROPARK_PRICES_ERROR';

// Cache para preços
let pricesCache: Record<SpotType, PriceRates> | null = null;
let lastFetchTime = 0;
let isCurrentlyFetching = false;

// Flag para controlar se os preços já foram carregados nesta sessão
let pricesAlreadyLoaded = false;

// Constantes para armazenamento local
const PRICES_STORAGE_KEY = 'aeropark_prices';
const PRICES_LAST_UPDATED_KEY = 'aeropark_prices_last_updated';
const FALLBACK_CACHE_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 dias em milissegundos

// Preços padrão que serão usados caso não seja possível carregar do banco
export const DEFAULT_PRICES: Record<SpotType, PriceRates> = {
  galpao: { daily: 30, weekly: 25 },
  coberta: { daily: 26.9, weekly: 18 },
  descoberta: { daily: 20, weekly: 17 }
};

// Preços atuais (serão atualizados do banco de dados)
export let PRICES: Record<SpotType, PriceRates> = { ...DEFAULT_PRICES };

// Preços de lavagem
export const WASH_PRICES: Record<Exclude<WashType, 'none'>, number> = {
  external: 40,
  complete: 80
};

// Verifica se o localStorage está disponível (não disponível em Node.js)
const isLocalStorageAvailable = () => {
  try {
    return typeof window !== 'undefined' && window.localStorage !== undefined;
  } catch (e) {
    return false;
  }
};

// Função para salvar preços no localStorage
const savePricesToLocalStorage = (prices: Record<SpotType, PriceRates>) => {
  if (!isLocalStorageAvailable()) {
    console.log('localStorage não disponível, ignorando salvamento de preços');
    return;
  }

  try {
    localStorage.setItem(PRICES_STORAGE_KEY, JSON.stringify(prices));
    localStorage.setItem(PRICES_LAST_UPDATED_KEY, Date.now().toString());
    console.log('Preços salvos no localStorage');
  } catch (error) {
    console.error('Erro ao salvar preços no localStorage:', error);
  }
};

// Função para carregar preços do localStorage
const loadPricesFromLocalStorage = (): Record<SpotType, PriceRates> | null => {
  if (!isLocalStorageAvailable()) {
    console.log('localStorage não disponível, ignorando carregamento de preços');
    return null;
  }

  try {
    const pricesJson = localStorage.getItem(PRICES_STORAGE_KEY);
    const lastUpdated = localStorage.getItem(PRICES_LAST_UPDATED_KEY);

    if (!pricesJson || !lastUpdated) return null;

    // Verificar se o cache está expirado (mais de 7 dias)
    const lastUpdatedTime = parseInt(lastUpdated, 10);
    if (Date.now() - lastUpdatedTime > FALLBACK_CACHE_DURATION) {
      console.log('Cache de preços expirado');
      return null;
    }

    const prices = JSON.parse(pricesJson);
    console.log('Preços carregados do localStorage, última atualização:', new Date(lastUpdatedTime).toLocaleString());
    return prices;
  } catch (error) {
    console.error('Erro ao carregar preços do localStorage:', error);
    return null;
  }
};

// Função para registrar erro no localStorage
const saveError = (error: any) => {
  try {
    localStorage.setItem(LAST_ERROR_KEY, JSON.stringify({
      message: error.message || 'Erro desconhecido',
      code: error.code || 'UNKNOWN',
      timestamp: Date.now()
    }));
  } catch (e) {
    console.warn('Erro ao salvar registro de erro:', e);
  }
};

const HOUR_RATE = 2;
const MINIMUM_CHARGE = 30;
const MINIMUM_DAYS = 2;
const MAX_EXTRA_HOURS = 12;

// Função para buscar preços do banco de dados
export const fetchPrices = async (): Promise<Record<SpotType, PriceRates>> => {
  // Se os preços já foram carregados nesta sessão, retorna os preços atuais
  if (pricesAlreadyLoaded) {
    console.log('Preços já foram carregados nesta sessão. Usando cache em memória.');
    return PRICES;
  }

  // Tenta carregar do localStorage primeiro
  const cachedPrices = loadPricesFromLocalStorage();
  if (cachedPrices) {
    PRICES = cachedPrices;
    pricesAlreadyLoaded = true;
    return PRICES;
  }

  console.log('Buscando preços do banco de dados...');

  try {
    const { data, error } = await supabase
      .from('precos_estacionamento')
      .select('*')
      .order('atualizado_em', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      console.error('Erro ao buscar preços:', error);

      // Log detalhado para diagnóstico
      if (error.message?.includes('fetch') ||
        error.message?.includes('timeout') ||
        error.message?.includes('503') ||
        error.message?.includes('connect error')) {
        console.warn('Problema de conexão com o servidor. Usando preços padrão.');
      } else {
        console.error('Erro desconhecido:', error.code, error.message);
      }

      pricesAlreadyLoaded = true;
      return PRICES; // Retorna os preços padrão ou os últimos preços carregados
    }

    if (data) {
      // Atualiza os preços com os valores do banco de dados
      PRICES = {
        galpao: {
          daily: data.galpao_diario || DEFAULT_PRICES.galpao.daily,
          weekly: data.galpao_semanal || DEFAULT_PRICES.galpao.weekly
        },
        coberta: {
          daily: data.coberta_diario || DEFAULT_PRICES.coberta.daily,
          weekly: data.coberta_semanal || DEFAULT_PRICES.coberta.weekly
        },
        descoberta: {
          daily: data.descoberta_diario || DEFAULT_PRICES.descoberta.daily,
          weekly: data.descoberta_semanal || DEFAULT_PRICES.descoberta.weekly
        }
      };

      console.log('Preços atualizados do banco de dados:', PRICES);

      // Salva os preços atualizados no localStorage
      savePricesToLocalStorage(PRICES);

      pricesAlreadyLoaded = true;
      return PRICES;
    }

    console.log('Nenhum preço encontrado no banco de dados. Usando preços padrão.');
    pricesAlreadyLoaded = true;
    return PRICES;
  } catch (error) {
    console.error('Erro não tratado ao buscar preços:', error);
    pricesAlreadyLoaded = true;
    return PRICES; // Retorna os preços padrão ou os últimos preços carregados
  }
};

// Função para resetar o estado de carregamento (usado para testes ou forçar recarregamento)
export const resetPricesLoadState = () => {
  pricesAlreadyLoaded = false;
};

// Função para obter os preços atuais
export const getCurrentPrices = (): Record<SpotType, PriceRates> => {
  return PRICES;
};

// Função para atualizar preços no painel admin
export const updatePrices = async (newPrices: Record<SpotType, PriceRates>) => {
  try {
    console.log('Atualizando preços no banco de dados...', newPrices);

    const { error } = await supabase
      .from('precos_estacionamento')
      .insert({
        galpao_diario: newPrices.galpao.daily,
        galpao_semanal: newPrices.galpao.weekly,
        coberta_diario: newPrices.coberta.daily,
        coberta_semanal: newPrices.coberta.weekly,
        descoberta_diario: newPrices.descoberta.daily,
        descoberta_semanal: newPrices.descoberta.weekly
      });

    if (error) {
      console.error('Erro detalhado ao atualizar preços:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint
      });

      // Registrar erro no localStorage para diagnóstico
      saveError(error);

      // Melhorar mensagem de erro
      if (error.code === 'PGRST116' || error.code === '42P01' || error.message?.includes('does not exist')) {
        const enhancedError = new Error(`Tabela 'precos_estacionamento' não encontrada no banco de dados. É necessário criar a tabela primeiro.`);
        enhancedError.name = 'TableNotFoundError';
        (enhancedError as any).code = error.code;
        throw enhancedError;
      }

      throw error;
    }

    // Atualiza cache, localStorage e preços padrão
    PRICES = { ...newPrices };
    pricesCache = newPrices;
    lastFetchTime = Date.now();
    savePricesToLocalStorage(newPrices);

    console.log('Preços atualizados com sucesso!', PRICES);
    return PRICES;
  } catch (error) {
    console.error('Erro ao atualizar preços:', error);
    throw error;
  }
};

// Calcula o preço do estacionamento
export const calculateParkingPrice = (
  startDate: Date,
  endDate: Date,
  spotType: SpotType,
  washType?: Exclude<WashType, 'none'>
) => {
  const diffTime = endDate.getTime() - startDate.getTime();
  const totalHours = diffTime / (1000 * 60 * 60);
  const days = Math.floor(totalHours / 24);
  let extraHours = totalHours % 24;
  let adjustedDays = days;

  // Se horas extras forem maior ou igual a 12, conta como dia completo
  if (extraHours >= MAX_EXTRA_HOURS) {
    adjustedDays += 1;
    extraHours = 0;
  }

  let basePrice = 0;
  const rates = PRICES[spotType];

  // Calcula preço base para dias completos
  if (adjustedDays >= 7) {
    // Aplica taxa semanal para todos os dias quando a estadia é 7 dias ou mais
    basePrice = adjustedDays * rates.weekly;
  } else {
    basePrice = adjustedDays * rates.daily;
  }

  // Adiciona cobrança de horas extras apenas se houver (que será menos que 12)
  if (extraHours > 0) {
    const extraHoursCharge = extraHours * HOUR_RATE;
    basePrice += extraHoursCharge;
  }

  // Aplica cobrança mínima se aplicável
  if (days < MINIMUM_DAYS && basePrice < MINIMUM_CHARGE) {
    basePrice = MINIMUM_CHARGE;
  }

  // Adiciona serviço de lavagem se selecionado
  const washPrice = washType ? WASH_PRICES[washType] : 0;

  // Formata preços para 2 casas decimais
  const formattedBasePrice = Number(basePrice.toFixed(2));
  const formattedWashPrice = Number(washPrice.toFixed(2));
  const formattedTotalPrice = Number((basePrice + washPrice).toFixed(2));

  return {
    days: adjustedDays,
    extraHours,
    basePrice: formattedBasePrice,
    washPrice: formattedWashPrice,
    totalPrice: formattedTotalPrice
  };
};
