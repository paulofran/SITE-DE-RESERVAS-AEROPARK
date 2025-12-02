import { supabase } from "@/integrations/supabase/client";
import { toBrasiliaTime, toISOStringBrasilia, extractDate, formatBrasiliaDateTime } from "@/utils/timezone";

// Função de fallback para gerar UUID caso crypto.randomUUID não esteja disponível
function generateUUID() {
  // Se randomUUID estiver disponível no objeto crypto, use-o
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  // Implementação de fallback baseada em Math.random()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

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

    // Converter strings de data para objetos Date usando timezone de Brasília
    const periods = parsedData.map((period: any) => {
      // Usar funções de timezone para garantir horário correto
      const startDate = typeof period.startDate === 'string'
        ? (period.startDate.includes('T') ? new Date(period.startDate) : toBrasiliaTime(period.startDate, '00:00'))
        : new Date(period.startDate);

      const endDate = typeof period.endDate === 'string'
        ? (period.endDate.includes('T') ? new Date(period.endDate) : toBrasiliaTime(period.endDate, '23:59'))
        : new Date(period.endDate);

      return {
        ...period,
        startDate,
        endDate
      };
    });

    console.log(`${periods.length} períodos bloqueados carregados do localStorage, última atualização:`,
      formatBrasiliaDateTime(new Date(lastUpdatedTime)));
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
      Math.round((CACHE_DURATION - (now - lastFetchTime)) / 60000), 'minutos)');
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
      .from('periodos_bloqueados')
      .select('*')
      .order('data_inicio', { ascending: true });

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
      const startDate = toBrasiliaTime(period.data_inicio, '00:00');
      const endDate = toBrasiliaTime(period.data_fim, '23:59');

      return {
        id: period.id,
        startDate,
        endDate,
        startTime: period.hora_inicio,
        endTime: period.hora_fim,
        reason: period.motivo,
        created_at: period.criado_em,
        updated_at: period.atualizado_em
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

    // Gerar um UUID válido para o período
    const uuid = generateUUID();
    console.log('UUID gerado para o período:', uuid);

    const { data, error } = await supabase
      .from('periodos_bloqueados')
      .insert([{
        id: uuid,
        data_inicio: startDateFormatted,
        data_fim: endDateFormatted,
        hora_inicio: period.startTime,
        hora_fim: period.endTime,
        motivo: period.reason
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
      startDate: toBrasiliaTime(data.data_inicio, '00:00'),
      endDate: toBrasiliaTime(data.data_fim, '23:59'),
      startTime: data.hora_inicio,
      endTime: data.hora_fim,
      reason: data.motivo,
      created_at: data.criado_em,
      updated_at: data.atualizado_em
    } : null;

    if (newPeriod) {
      console.log('Novo período após processamento:', {
        ...newPeriod,
        startDate: formatBrasiliaDateTime(newPeriod.startDate),
        endDate: formatBrasiliaDateTime(newPeriod.endDate)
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
      .from('periodos_bloqueados')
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
    // Validar se a data é um objeto Date válido
    if (!(date instanceof Date) || isNaN(date.getTime())) {
      console.error('Data inválida recebida:', date);
      return null;
    }

    // Validar e corrigir o formato do tempo
    let validTime = "00:00";
    if (time && /^\d{1,2}:\d{1,2}$/.test(time)) {
      validTime = time;
    } else {
      console.warn('Formato de tempo inválido recebido:', time, 'usando padrão 00:00');
    }

    const blockedPeriods = await getBlockedPeriods();

    // Cria um objeto Date para a data e hora fornecidas
    const dateTime = new Date(date);
    try {
      const [hours, minutes] = validTime.split(':').map(Number);
      dateTime.setHours(hours, minutes, 0, 0);

      // Timestamp para comparação
      const dateTimeTimestamp = dateTime.getTime();

      console.log('Verificando se a data está bloqueada:', {
        data: formatBrasiliaDateTime(dateTime),
        timestamp: dateTimeTimestamp
      });

      for (const period of blockedPeriods) {
        // Validar as datas do período antes de usar
        if (!(period.startDate instanceof Date) || isNaN(period.startDate.getTime()) ||
          !(period.endDate instanceof Date) || isNaN(period.endDate.getTime())) {
          console.warn('Período com datas inválidas ignorado:', period);
          continue;
        }

        // Cria objetos Date para o início e fim do período bloqueado
        const startDateTime = new Date(period.startDate);
        const [startHours, startMinutes] = period.startTime.split(':').map(Number);
        startDateTime.setHours(startHours, startMinutes, 0, 0);

        const endDateTime = new Date(period.endDate);
        const [endHours, endMinutes] = period.endTime.split(':').map(Number);
        endDateTime.setHours(endHours, endMinutes, 0, 0);

        const startTimestamp = startDateTime.getTime();
        const endTimestamp = endDateTime.getTime();

        // Validar se os timestamps calculados são válidos
        if (isNaN(startTimestamp) || isNaN(endTimestamp)) {
          console.warn('Timestamp inválido calculado para o período, ignorando:', period);
          continue;
        }

        console.log('Comparando com período:', {
          id: period.id,
          reason: period.reason,
          inicio: formatBrasiliaDateTime(startDateTime),
          inicioTimestamp: startTimestamp,
          fim: formatBrasiliaDateTime(endDateTime),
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
    } catch (parseError) {
      console.error('Erro ao processar horários:', parseError);
      return null;
    }
  } catch (error) {
    console.error('Erro ao verificar se a data está bloqueada:', error);
    return null;
  }
};
