import { supabase } from "@/integrations/supabase/client";

export const testConnectivity = async () => {
  console.log('🔍 Iniciando teste de conectividade...');
  
  const results = {
    dnsResolution: false,
    httpConnection: false,
    supabaseAuth: false,
    databaseAccess: false,
    tableAccess: false,
    networkInfo: {},
    errors: [] as string[]
  };

  try {
    // 1. Teste básico de DNS
    console.log('1. Testando resolução DNS...');
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
      const response = await fetch(`${supabaseUrl}/rest/v1/`, {
        method: 'HEAD',
        mode: 'no-cors'
      });
      results.dnsResolution = true;
      console.log('✅ DNS OK');
    } catch (error) {
      results.dnsResolution = false;
      results.errors.push(`DNS Error: ${error.message}`);
      console.log('❌ DNS falhou:', error.message);
    }

    // 2. Teste de conexão HTTP
    console.log('2. Testando conexão HTTP...');
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-key';
      const response = await fetch(`${supabaseUrl}/rest/v1/`, {
        method: 'GET',
        headers: {
          'apikey': supabaseKey
        }
      });
      results.httpConnection = response.ok;
      console.log('✅ HTTP OK:', response.status);
    } catch (error) {
      results.httpConnection = false;
      results.errors.push(`HTTP Error: ${error.message}`);
      console.log('❌ HTTP falhou:', error.message);
    }

    // 3. Teste de autenticação Supabase
    console.log('3. Testando autenticação Supabase...');
    try {
      const { data, error } = await supabase.auth.getSession();
      results.supabaseAuth = !error;
      console.log('✅ Auth OK');
    } catch (error) {
      results.supabaseAuth = false;
      results.errors.push(`Auth Error: ${error.message}`);
      console.log('❌ Auth falhou:', error.message);
    }

    // 4. Teste de acesso ao banco
    console.log('4. Testando acesso ao banco...');
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('count(*)')
        .limit(1);
      
      results.databaseAccess = !error;
      console.log('✅ Database OK');
    } catch (error) {
      results.databaseAccess = false;
      results.errors.push(`Database Error: ${error.message}`);
      console.log('❌ Database falhou:', error.message);
    }

    // 5. Teste de acesso à tabela de períodos bloqueados
    console.log('5. Testando tabela periodos_bloqueados...');
    try {
      const { data, error } = await supabase
        .from('periodos_bloqueados')
        .select('count(*)')
        .limit(1);
      
      results.tableAccess = !error;
      if (error) {
        results.errors.push(`Table Error: ${error.message}`);
        console.log('❌ Tabela não existe ou sem acesso:', error.message);
      } else {
        console.log('✅ Tabela periodos_bloqueados OK');
      }
    } catch (error) {
      results.tableAccess = false;
      results.errors.push(`Table Error: ${error.message}`);
      console.log('❌ Erro na tabela:', error.message);
    }

    // 6. Informações da rede
    try {
      results.networkInfo = {
        userAgent: navigator.userAgent,
        online: navigator.onLine,
        connection: (navigator as any).connection ? {
          effectiveType: (navigator as any).connection.effectiveType,
          downlink: (navigator as any).connection.downlink,
          rtt: (navigator as any).connection.rtt
        } : 'N/A',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.log('Informações de rede não disponíveis');
    }

  } catch (error) {
    console.error('Erro geral no teste:', error);
    results.errors.push(`General Error: ${error.message}`);
  }

  console.log('📊 Resultado do teste:', results);
  return results;
};

export const diagnoseConnectivity = async () => {
  const results = await testConnectivity();
  
  let diagnosis = '';
  let recommendations = [];

  if (!results.dnsResolution) {
    diagnosis = 'Problema de DNS - não consegue resolver o endereço do Supabase';
    recommendations.push('Verificar configuração de DNS');
    recommendations.push('Tentar usar DNS público (8.8.8.8, 1.1.1.1)');
    recommendations.push('Verificar firewall/antivírus');
  } else if (!results.httpConnection) {
    diagnosis = 'Problema de conectividade HTTP';
    recommendations.push('Verificar conexão com internet');
    recommendations.push('Verificar proxy/firewall corporativo');
    recommendations.push('Tentar em outra rede');
  } else if (!results.databaseAccess) {
    diagnosis = 'Problema de acesso ao banco de dados';
    recommendations.push('Verificar se o projeto Supabase está ativo');
    recommendations.push('Verificar chaves de API');
    recommendations.push('Verificar políticas RLS');
  } else if (!results.tableAccess) {
    diagnosis = 'Tabela periodos_bloqueados não existe ou sem acesso';
    recommendations.push('Executar o script create_blocked_periods_table.sql');
    recommendations.push('Verificar permissões da tabela');
  } else {
    diagnosis = 'Conectividade OK';
    recommendations.push('Sistema funcionando normalmente');
  }

  console.log('🔍 Diagnóstico:', diagnosis);
  console.log('💡 Recomendações:', recommendations);

  return {
    diagnosis,
    recommendations,
    results
  };
}; 