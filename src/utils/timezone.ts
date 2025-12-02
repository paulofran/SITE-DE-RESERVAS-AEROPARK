/**
 * Utilitários para gerenciamento de fuso horário
 * Sistema configurado para trabalhar com horário de Brasília (America/Sao_Paulo - UTC-3)
 */

// Fuso horário padrão do sistema (Brasília)
export const BRASILIA_TIMEZONE = 'America/Sao_Paulo';
export const BRASILIA_OFFSET_HOURS = -3;

/**
 * Converte uma data/hora para o horário de Brasília
 * Garante que a data seja interpretada no contexto correto
 * 
 * @param dateString - String de data no formato 'YYYY-MM-DD'
 * @param timeString - String de hora no formato 'HH:MM'
 * @returns Date object configurado para o horário de Brasília
 */
export function toBrasiliaTime(dateString: string, timeString: string): Date {
    // Criar timestamp no formato ISO com timezone de Brasília
    // Exemplo: "2025-12-01T14:30:00-03:00"
    const isoString = `${dateString}T${timeString}:00-03:00`;
    return new Date(isoString);
}

/**
 * Converte um Date object para string ISO com timezone de Brasília
 * Evita a conversão automática para UTC do toISOString()
 * 
 * @param date - Date object a ser convertido
 * @returns String ISO com timezone de Brasília (ex: "2025-12-01T14:30:00-03:00")
 */
export function toISOStringBrasilia(date: Date): string {
    // Pegar componentes da data no timezone de Brasília
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    // Retornar no formato ISO com offset de Brasília
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}-03:00`;
}

/**
 * Formata uma data para exibição no formato brasileiro
 * 
 * @param date - Date object ou string de data
 * @returns String formatada no padrão brasileiro (dd/mm/yyyy HH:mm)
 */
export function formatBrasiliaDateTime(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;

    return dateObj.toLocaleString('pt-BR', {
        timeZone: BRASILIA_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Formata apenas a data no formato brasileiro
 * 
 * @param date - Date object ou string de data
 * @returns String formatada no padrão brasileiro (dd/mm/yyyy)
 */
export function formatBrasiliaDate(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;

    return dateObj.toLocaleDateString('pt-BR', {
        timeZone: BRASILIA_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });
}

/**
 * Formata apenas a hora no formato brasileiro
 * 
 * @param date - Date object ou string de data
 * @returns String formatada no padrão brasileiro (HH:mm)
 */
export function formatBrasiliaTime(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;

    return dateObj.toLocaleTimeString('pt-BR', {
        timeZone: BRASILIA_TIMEZONE,
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Obtém a data/hora atual no horário de Brasília
 * 
 * @returns Date object com a hora atual
 */
export function nowBrasilia(): Date {
    return new Date();
}

/**
 * Obtém a data/hora atual no formato ISO com timezone de Brasília
 * 
 * @returns String ISO com timezone de Brasília
 */
export function nowBrasiliaISO(): string {
    return toISOStringBrasilia(new Date());
}

/**
 * Converte uma string de data/hora do formato ISO (com qualquer timezone) 
 * para um Date object que representa o mesmo instante
 * 
 * @param isoString - String no formato ISO (ex: "2025-12-01T14:30:00-03:00")
 * @returns Date object
 */
export function fromISOString(isoString: string): Date {
    return new Date(isoString);
}

/**
 * Extrai a data no formato YYYY-MM-DD de uma string ISO ou Date object
 * 
 * @param date - Date object ou string ISO
 * @returns String no formato YYYY-MM-DD
 */
export function extractDate(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;

    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

/**
 * Extrai a hora no formato HH:MM de uma string ISO ou Date object
 * 
 * @param date - Date object ou string ISO
 * @returns String no formato HH:MM
 */
export function extractTime(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;

    const hours = String(dateObj.getHours()).padStart(2, '0');
    const minutes = String(dateObj.getMinutes()).padStart(2, '0');

    return `${hours}:${minutes}`;
}

/**
 * Cria um Date object combinando data e hora no horário de Brasília
 * Usado principalmente nos formulários
 * 
 * @param date - Date object com a data
 * @param timeString - String com a hora no formato "HH:MM"
 * @returns Date object com data e hora combinadas
 */
export function combineDateAndTime(date: Date, timeString: string): Date {
    const dateString = extractDate(date);
    return toBrasiliaTime(dateString, timeString);
}

/**
 * Verifica se uma data está no horário de verão de Brasília
 * (Brasil não tem mais horário de verão desde 2019, mas mantido para referência)
 * 
 * @param date - Date object a ser verificado
 * @returns false (Brasil não tem mais horário de verão)
 */
export function isDaylightSavingTime(date: Date): boolean {
    // Brasil aboliu o horário de verão em 2019
    return false;
}
