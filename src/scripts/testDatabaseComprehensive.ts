import { supabase } from "../integrations/supabase/client";

/**
 * Script de teste abrangente para verificar a conexão com o Supabase
 * e a funcionalidade das tabelas de preços e períodos bloqueados
 */

// Cores para a saída do console
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
};

// Função auxiliar para imprimir mensagens formatadas
const log = {
  info: (message: string) => console.log(`${colors.cyan}INFO:${colors.reset} ${message}`),
  success: (message: string) => console.log(`${colors.green}SUCESSO:${colors.reset} ${message}`),
  warning: (message: string) => console.log(`${colors.yellow}AVISO:${colors.reset} ${message}`),
  error: (message: string) => console.log(`${colors.red}ERRO:${colors.reset} ${message}`),
  title: (message: string) => console.log(`\n${colors.bright}${colors.magenta}${message}${colors.reset}\n`)
};

// Testar a tabela parking_prices
const testParkingPrices = async () => {
  log.title("TESTANDO TABELA: parking_prices");
  
  try {
    log.info("Consultando preços atuais...");
    
    const { data: prices, error: pricesError } = await supabase
      .from('parking_prices')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1);
    
    if (pricesError) {
      log.error(`Falha ao acessar a tabela parking_prices: ${pricesError.message}`);
      if (pricesError.code) {
        log.error(`Código do erro: ${pricesError.code}`);
      }
      return false;
    }
    
    log.success("Conexão com a tabela parking_prices está funcionando corretamente!");
    
    if (prices && prices.length > 0) {
      log.info("\nPreços atuais registrados no banco de dados:");
      console.log("Galpão:", {
        diária: prices[0].galpao_daily,
        semanal: prices[0].galpao_weekly
      });
      console.log("Coberta:", {
        diária: prices[0].coberta_daily,
        semanal: prices[0].coberta_weekly
      });
      console.log("Descoberta:", {
        diária: prices[0].descoberta_daily,
        semanal: prices[0].descoberta_weekly
      });
      console.log("Última atualização:", new Date(prices[0].updated_at).toLocaleString());
      return true;
    } else {
      log.warning("Nenhum preço encontrado na tabela parking_prices");
      
      log.info("Tentando inserir preços padrão...");
      
      const { error: insertError } = await supabase
        .from('parking_prices')
        .insert([{
          galpao_daily: 35.00,
          galpao_weekly: 25.00,
          coberta_daily: 26.90,
          coberta_weekly: 18.00,
          descoberta_daily: 20.00,
          descoberta_weekly: 17.00
        }]);
      
      if (insertError) {
        log.error(`Falha ao inserir preços padrão: ${insertError.message}`);
        return false;
      } else {
        log.success("Preços padrão inseridos com sucesso!");
        return true;
      }
    }
  } catch (error: any) {
    log.error(`Erro não tratado: ${error.message || 'Desconhecido'}`);
    console.error("Detalhes do erro:", error);
    return false;
  }
};

// Testar a tabela blocked_periods
const testBlockedPeriods = async () => {
  log.title("TESTANDO TABELA: blocked_periods");
  
  try {
    log.info("Consultando períodos bloqueados...");
    
    const { data: periods, error: periodsError } = await supabase
      .from('blocked_periods')
      .select('*')
      .order('start_date', { ascending: true });
    
    if (periodsError) {
      log.error(`Falha ao acessar a tabela blocked_periods: ${periodsError.message}`);
      if (periodsError.code) {
        log.error(`Código do erro: ${periodsError.code}`);
      }
      return false;
    }
    
    log.success("Conexão com a tabela blocked_periods está funcionando corretamente!");
    
    if (periods && periods.length > 0) {
      log.info(`\nForam encontrados ${periods.length} períodos bloqueados:`);
      
      periods.slice(0, 5).forEach((period, index) => {
        console.log(`\n${index + 1}. Período bloqueado:`);
        console.log(`   De: ${period.start_date} ${period.start_time}`);
        console.log(`   Até: ${period.end_date} ${period.end_time}`);
        console.log(`   Motivo: ${period.reason}`);
      });
      
      if (periods.length > 5) {
        log.info(`\n... e mais ${periods.length - 5} períodos bloqueados (exibindo apenas os 5 primeiros)`);
      }
      
      return true;
    } else {
      log.info("Nenhum período bloqueado encontrado na tabela.");
      
      // Testar a capacidade de inserção
      log.info("Testando a capacidade de inserção...");
      
      // Criar datas para teste
      const today = new Date();
      const tomorrow = new Date();
      tomorrow.setDate(today.getDate() + 1);
      
      // Formatar datas
      const formatDate = (date: Date) => {
        return date.toISOString().split('T')[0];
      };
      
      const testPeriod = {
        start_date: formatDate(today),
        end_date: formatDate(tomorrow),
        start_time: '08:00',
        end_time: '18:00',
        reason: 'Teste automático - Favor desconsiderar'
      };
      
      const { data: insertData, error: insertError } = await supabase
        .from('blocked_periods')
        .insert([testPeriod])
        .select();
      
      if (insertError) {
        log.error(`Falha ao inserir período de teste: ${insertError.message}`);
        return false;
      } else {
        log.success("Período de teste inserido com sucesso!");
        
        // Remover o período de teste imediatamente
        if (insertData && insertData.length > 0) {
          const { error: deleteError } = await supabase
            .from('blocked_periods')
            .delete()
            .eq('id', insertData[0].id);
          
          if (deleteError) {
            log.warning(`Não foi possível remover o período de teste: ${deleteError.message}`);
          } else {
            log.success("Período de teste removido com sucesso!");
          }
        }
        
        return true;
      }
    }
  } catch (error: any) {
    log.error(`Erro não tratado: ${error.message || 'Desconhecido'}`);
    console.error("Detalhes do erro:", error);
    return false;
  }
};

// Testar a conexão geral com o Supabase
const testSupabaseConnection = async () => {
  log.title("TESTANDO CONEXÃO GERAL COM SUPABASE");
  
  try {
    log.info("Verificando configurações do cliente Supabase...");
    
    // Verificar se o cliente supabase foi inicializado corretamente
    if (!supabase) {
      log.error("O cliente Supabase não foi inicializado corretamente.");
      return false;
    }
    
    log.success("Cliente Supabase inicializado");
    
    // Tentar uma consulta simples para confirmar a comunicação
    log.info("Executando consulta de ping para verificar a conexão...");
    
    // Tentar uma operação mais simples primeiro
    try {
      const { error } = await supabase.auth.getSession();
      if (error) {
        log.error(`Falha ao verificar sessão: ${error.message}`);
        console.error("Detalhes do erro:", error);
        return false;
      }
      log.success("Verificação de sessão concluída com sucesso!");
    } catch (authError: any) {
      log.error(`Erro ao verificar sessão: ${authError.message || 'Desconhecido'}`);
      console.error("Detalhes do erro:", authError);
      return false;
    }
    
    // Agora tentar acessar uma tabela
    try {
      const startTime = Date.now();
      const { data, error, status, statusText } = await supabase
        .from('parking_prices')
        .select('count')
        .limit(1);
      const endTime = Date.now();
      
      if (error) {
        log.error(`Falha na consulta: ${error.message}`);
        if (error.code) {
          log.error(`Código do erro: ${error.code}`);
        }
        console.error("Detalhes completos do erro:", error);
        return false;
      }
      
      log.success(`Consulta concluída em ${endTime - startTime}ms (Status: ${status} ${statusText})`);
      return true;
    } catch (queryError: any) {
      log.error(`Erro não tratado na consulta: ${queryError.message || 'Desconhecido'}`);
      console.error("Detalhes do erro:", queryError);
      return false;
    }
  } catch (error: any) {
    log.error(`Erro ao testar conexão com o Supabase: ${error.message || 'Desconhecido'}`);
    console.error("Detalhes completos do erro:", error);
    return false;
  }
};

// Criar uma versão simplificada do teste apenas para verificar a conexão
const testBasicConnection = async () => {
  log.title("TESTE BÁSICO DE CONEXÃO");
  
  try {
    log.info("Fazendo uma requisição simples para o Supabase...");
    
    // Verificar se o cliente está disponível
    if (!supabase) {
      log.error("Cliente Supabase não está disponível");
      return false;
    }
    
    // Usar fetch diretamente para verificar se o Supabase está acessível
    try {
      const url = "https://faxposghtljvvlyxhhfy.supabase.co/rest/v1/parking_prices?select=count";
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZheHBvc2dodGxqdnZseXhoaGZ5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MTgxMDA1MCwiZXhwIjoyMDU3Mzg2MDUwfQ.WuxlfX1SKWHS5jEJB1isPY8JFDkuI-yLZfThyDoQ63E',
          'Content-Type': 'application/json'
        }
      });
      
      log.info(`Status da resposta: ${response.status} ${response.statusText}`);
      
      if (!response.ok) {
        const errorText = await response.text();
        log.error(`Resposta do servidor não ok: ${errorText}`);
        return false;
      }
      
      log.success("Conexão básica com Supabase estabelecida!");
      return true;
    } catch (fetchError: any) {
      log.error(`Erro de fetch: ${fetchError.message || 'Desconhecido'}`);
      console.error("Detalhes do erro:", fetchError);
      return false;
    }
  } catch (error: any) {
    log.error(`Erro no teste básico: ${error.message || 'Desconhecido'}`);
    console.error("Detalhes do erro:", error);
    return false;
  }
};

// Função principal para executar todos os testes
const runAllTests = async () => {
  log.title("INICIANDO TESTES DE BANCO DE DADOS");
  console.log("Data e hora:", new Date().toLocaleString());
  console.log("----------------------------------------------------------------");
  
  // Primeiro fazer o teste básico de conexão
  const basicConnectionSuccess = await testBasicConnection();
  
  if (!basicConnectionSuccess) {
    log.warning("O teste básico de conexão falhou. Isso pode indicar problemas com a rede ou com o serviço Supabase.");
    // Continuar com os outros testes mesmo assim para diagnóstico
  }
  
  // Testar a conexão geral
  const connectionSuccess = await testSupabaseConnection();
  
  if (!connectionSuccess) {
    log.error("Falha na conexão com o Supabase. Tentaremos os testes específicos para diagnóstico adicional.");
  }
  
  // Testar as tabelas mesmo se a conexão geral falhar, para diagnóstico
  const pricesSuccess = await testParkingPrices();
  const periodsSuccess = await testBlockedPeriods();
  
  // Relatório final
  log.title("RELATÓRIO DE TESTES");
  console.log("Conexão básica:", basicConnectionSuccess ? `${colors.green}OK${colors.reset}` : `${colors.red}FALHOU${colors.reset}`);
  console.log("Conexão com Supabase:", connectionSuccess ? `${colors.green}OK${colors.reset}` : `${colors.red}FALHOU${colors.reset}`);
  console.log("Tabela parking_prices:", pricesSuccess ? `${colors.green}OK${colors.reset}` : `${colors.red}FALHOU${colors.reset}`);
  console.log("Tabela blocked_periods:", periodsSuccess ? `${colors.green}OK${colors.reset}` : `${colors.red}FALHOU${colors.reset}`);
  
  if (connectionSuccess && pricesSuccess && periodsSuccess) {
    log.success("\nTodos os testes foram concluídos com sucesso!");
    console.log("A aplicação deve funcionar corretamente com o banco de dados.");
  } else if (pricesSuccess || periodsSuccess) {
    log.warning("\nAlguns testes foram bem-sucedidos, mas outros falharam.");
    console.log("A aplicação pode funcionar parcialmente com o banco de dados.");
  } else {
    log.warning("\nTodos os testes falharam. A aplicação provavelmente enfrentará problemas de conexão com o banco de dados.");
    
    // Sugestões de solução de problemas
    log.info("\nPossíveis causas e soluções:");
    console.log("1. Verifique se sua conexão com a internet está funcionando");
    console.log("2. Verifique se o projeto Supabase está online em https://app.supabase.com");
    console.log("3. Verifique se as credenciais (URL e chave) estão corretas");
    console.log("4. Verifique se as tabelas necessárias foram criadas no banco de dados");
    console.log("5. Verifique se há algum firewall ou proxy bloqueando as conexões");
  }
};

// Executar testes
runAllTests()
  .then(() => {
    log.info("\nScript de teste concluído.");
    process.exit(0);
  })
  .catch(error => {
    log.error(`\nErro fatal durante os testes: ${error.message || 'Desconhecido'}`);
    console.error("Detalhes completos do erro:", error);
    process.exit(1);
  }); 