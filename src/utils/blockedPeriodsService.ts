import { supabase } from "@/integrations/supabase/client";

// Constantes para armazenamento local
const STORAGE_KEY = 'aeropark_blocked_periods';
const LAST_UPDATED_KEY = 'aeropark_blocked_periods_last_updated';
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutos em milissegundos
const FALLBACK_CACHE_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 dias em milissegundos

// Cache em memória
let blockedPeriodsCache: BlockedPeriod[] | null = null;
let lastFetchTime = 0;
let isCurrentlyFetching = false;

// Flag para controlar se os períodos já foram carregados nesta sessão
let periodsAlreadyLoaded = false;

export interface BlockedPeriod {
  id: string;
  startDate: Date;
  endDate: Date;
  startTime: string;
  endTime: string;
  reason: string;
  created_at?: string;
  updated_at?: string;
}

// Verifica se o localStorage está disponível (não disponível em Node.js)
const isLocalStorageAvailable = () => {
  try {
    return typeof window !== 'undefined' && window.localStorage !== undefined;
  } catch (e) {
    return false;
  }
};

// Função para carregar períodos bloqueados do localStorage
const loadStoredPeriods = (): BlockedPeriod[] | null => {
  if (!isLocalStorageAvailable()) {
    console.log('localStorage não disponível, ignorando carregamento de períodos bloqueados');
    return null;
  }
  
  try {
    const periodsJson = localStorage.getItem(STORAGE_KEY);
    const lastUpdated = localStorage.getItem(LAST_UPDATED_KEY);
    
    if (!periodsJson || !lastUpdated) return null;
    
    // Verificar se o cache está expirado (mais de 7 dias)
    const lastUpdatedTime = parseInt(lastUpdated, 10);
    if (Date.now() - lastUpdatedTime > FALLBACK_CACHE_DURATION) {
      console.log('Cache de períodos bloqueados expirado');
      return null;
    }
    
    const parsedData = JSON.parse(periodsJson);
    
    // Converter strings de data para objetos Date
    const periods = parsedData.map((period: any) => {
      // Garantir que as datas sejam interpretadas corretamente
      let startDate, endDate;
      
      // Verificar se a data já é um objeto Date serializado ou uma string ISO
      if (typeof period.startDate === 'string') {
        // Se for uma string ISO, garantir que seja interpretada como data local
        if (period.startDate.includes('T')) {
          startDate = new Date(period.startDate);
        } else {
          startDate = new Date(period.startDate + 'T00:00:00');
        }
      } else {
        startDate = new Date(period.startDate);
      }
      
      if (typeof period.endDate === 'string') {
        if (period.endDate.includes('T')) {
          endDate = new Date(period.endDate);
        } else {
          endDate = new Date(period.endDate + 'T00:00:00');
        }
      } else {
        endDate = new Date(period.endDate);
      }
      
      return {
        ...period,
        startDate,
        endDate
      };
    });
    
    console.log(`${periods.length} períodos bloqueados carregados do localStorage, última atualização:`, 
      new Date(lastUpdatedTime).toLocaleString());
    return periods;
  } catch (error) {
    console.error('Erro ao carregar períodos bloqueados do localStorage:', error);
    return null;
  }
};

// Função para salvar períodos bloqueados no localStorage
const saveStoredPeriods = (periods: BlockedPeriod[]) => {
  if (!isLocalStorageAvailable()) {
    console.log('localStorage não disponível, ignorando salvamento de períodos bloqueados');
    return;
  }
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(periods));
    localStorage.setItem(LAST_UPDATED_KEY, Date.now().toString());
    console.log(`${periods.length} períodos bloqueados salvos no localStorage`);
  } catch (error) {
    console.error('Erro ao salvar períodos bloqueados no localStorage:', error);
  }
};

// Função para registrar erros (pode ser expandida para enviar para um serviço de monitoramento)
const saveError = (error: any) => {
  console.error('Erro no serviço de períodos bloqueados:', error);
  // Aqui poderia enviar o erro para um serviço de monitoramento
};

export const getBlockedPeriods = async (): Promise<BlockedPeriod[]> => {
  const now = Date.now();

  // Se os períodos já foram carregados nesta sessão e temos cache, usa o cache
  if (periodsAlreadyLoaded && blockedPeriodsCache) {
    console.log('Períodos bloqueados já foram carregados nesta sessão. Usando cache em memória.');
    return blockedPeriodsCache;
  }

  // Usar cache se disponível e válido
  if (blockedPeriodsCache && (now - lastFetchTime) < CACHE_DURATION) {
    console.log('Usando períodos bloqueados em cache (válido por mais', 
      Math.round((CACHE_DURATION - (now - lastFetchTime))/60000), 'minutos)');
    periodsAlreadyLoaded = true;
    return blockedPeriodsCache;
  }

  // Tenta carregar do localStorage primeiro
  const storedPeriods = loadStoredPeriods();
  if (storedPeriods) {
    blockedPeriodsCache = storedPeriods;
    periodsAlreadyLoaded = true;
    return storedPeriods;
  }

  // Evita múltiplas requisições simultâneas
  if (isCurrentlyFetching) {
    console.log('Já existe uma requisição em andamento, aguardando...');
    // Espera um pouco e tenta novamente
    await new Promise(resolve => setTimeout(resolve, 1000));
    return getBlockedPeriods();
  }

  console.log('Buscando períodos bloqueados do servidor...');
  isCurrentlyFetching = true;
  
  try {
    const { data, error } = await supabase
      .from('blocked_periods')
      .select('*')
      .order('start_date', { ascending: true });
    
    isCurrentlyFetching = false;
    
    if (error) {
      console.error('Erro ao buscar períodos bloqueados:', error);
      saveError(error);
      
      // Log detalhado para diagnóstico
      if (error.message?.includes('fetch') || 
          error.message?.includes('timeout') || 
          error.message?.includes('503') ||
          error.message?.includes('connect error')) {
        console.warn('Problema de conexão com o servidor. Usando períodos em cache local.');
      } else {
        console.error('Erro desconhecido:', error.code, error.message);
      }
      
      // Retorna um array vazio se não tiver cache
      periodsAlreadyLoaded = true;
      return [];
    }
    
    const periods = (data || []).map(period => {
      // Garantir que as datas sejam interpretadas corretamente
      const startDate = new Date(period.start_date + 'T00:00:00');
      const endDate = new Date(period.end_date + 'T00:00:00');
      
      return {
        id: period.id,
        startDate,
        endDate,
        startTime: period.start_time,
        endTime: period.end_time,
        reason: period.reason,
        created_at: period.created_at,
        updated_at: period.updated_at
      };
    });
    
    // Atualiza cache e localStorage
    blockedPeriodsCache = periods;
    lastFetchTime = now;
    saveStoredPeriods(periods);
    console.log(`${periods.length} períodos bloqueados carregados com sucesso`);
    
    periodsAlreadyLoaded = true;
    return periods;
  } catch (error) {
    isCurrentlyFetching = false;
    console.error('Erro não tratado ao buscar períodos bloqueados:', error);
    saveError(error);
    
    // Retorna um array vazio se não tiver cache
    periodsAlreadyLoaded = true;
    return [];
  }
};

// Função para resetar o estado de carregamento (usado para testes ou forçar recarregamento)
export const resetPeriodsLoadState = () => {
  periodsAlreadyLoaded = false;
  blockedPeriodsCache = null;
  lastFetchTime = 0;
};

export const addBlockedPeriod = async (period: Omit<BlockedPeriod, "id" | "created_at" | "updated_at">): Promise<BlockedPeriod | null> => {
  try {
    // Ajuste para preservar a data local corretamente
    const formatLocalDate = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    // Log para diagnóstico
    console.log('Adicionando período bloqueado:');
    console.log('Data de início original:', period.startDate);
    console.log('Data de fim original:', period.endDate);
    
    const startDateFormatted = formatLocalDate(period.startDate);
    const endDateFormatted = formatLocalDate(period.endDate);
    
    console.log('Data de início formatada:', startDateFormatted);
    console.log('Data de fim formatada:', endDateFormatted);

    const { data, error } = await supabase
      .from('blocked_periods')
      .insert([{
        start_date: startDateFormatted,
        end_date: endDateFormatted,
        start_time: period.startTime,
        end_time: period.endTime,
        reason: period.reason
      }])
      .select()
      .single();
    
    if (error) {
      console.error('Erro ao adicionar período bloqueado:', error);
      return null;
    }
    
    console.log('Período bloqueado adicionado com sucesso:', data);
    
    const newPeriod = data ? {
      id: data.id,
      startDate: new Date(data.start_date + 'T00:00:00'),
      endDate: new Date(data.end_date + 'T00:00:00'),
      startTime: data.start_time,
      endTime: data.end_time,
      reason: data.reason,
      created_at: data.created_at,
      updated_at: data.updated_at
    } : null;

    if (newPeriod) {
      console.log('Novo período após processamento:', {
        ...newPeriod,
        startDate: newPeriod.startDate.toISOString(),
        endDate: newPeriod.endDate.toISOString()
      });
      
      // Invalida o cache
      blockedPeriodsCache = null;
      lastFetchTime = 0;
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LAST_UPDATED_KEY);
      periodsAlreadyLoaded = false;
    }

    return newPeriod;
  } catch (error) {
    console.error('Erro ao adicionar período bloqueado:', error);
    return null;
  }
};

export const removeBlockedPeriod = async (id: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('blocked_periods')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('Erro ao remover período bloqueado:', error);
      return false;
    }
    
    // Invalida o cache
    blockedPeriodsCache = null;
    lastFetchTime = 0;
    localStorage.removeItem(STORAGE_KEY);
    
    return true;
  } catch (error) {
    console.error('Erro ao remover período bloqueado:', error);
    return false;
  }
};

export const isDateBlocked = async (date: Date, time: string): Promise<BlockedPeriod | null> => {
  try {
    const blockedPeriods = await getBlockedPeriods();
    
    // Cria um objeto Date para a data e hora fornecidas
    const dateTime = new Date(date);
    const [hours, minutes] = time.split(':').map(Number);
    dateTime.setHours(hours, minutes, 0, 0);
    
    // Timestamp para comparação
    const dateTimeTimestamp = dateTime.getTime();
    
    console.log('Verificando se a data está bloqueada:', {
      data: dateTime.toISOString(),
      timestamp: dateTimeTimestamp
    });
    
    for (const period of blockedPeriods) {
      // Cria objetos Date para o início e fim do período bloqueado
      const startDateTime = new Date(period.startDate);
      const [startHours, startMinutes] = period.startTime.split(':').map(Number);
      startDateTime.setHours(startHours, startMinutes, 0, 0);
      
      const endDateTime = new Date(period.endDate);
      const [endHours, endMinutes] = period.endTime.split(':').map(Number);
      endDateTime.setHours(endHours, endMinutes, 0, 0);
      
      const startTimestamp = startDateTime.getTime();
      const endTimestamp = endDateTime.getTime();
      
      console.log('Comparando com período:', {
        id: period.id,
        reason: period.reason,
        inicio: startDateTime.toISOString(),
        inicioTimestamp: startTimestamp,
        fim: endDateTime.toISOString(),
        fimTimestamp: endTimestamp,
        estaBloqueado: dateTimeTimestamp >= startTimestamp && dateTimeTimestamp <= endTimestamp
      });
      
      // Compara timestamps
      if (dateTimeTimestamp >= startTimestamp && dateTimeTimestamp <= endTimestamp) {
        console.log('Data bloqueada encontrada!');
        return period;
      }
    }
    
    console.log('Nenhum bloqueio encontrado para esta data.');
    return null;
  } catch (error) {
    console.error('Erro ao verificar se a data está bloqueada:', error);
    return null;
  }
};
