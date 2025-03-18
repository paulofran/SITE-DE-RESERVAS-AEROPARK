import { supabase } from "../integrations/supabase/client";

const testConnection = async () => {
  try {
    console.log('Iniciando teste de conexão com o banco de dados...');

    // Teste de conexão com parking_prices
    const { data: prices, error: pricesError } = await supabase
      .from('parking_prices')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1);
    
    if (pricesError) {
      console.error('Erro ao acessar parking_prices:', pricesError);
    } else {
      console.log('Conexão com parking_prices OK!');
      
      if (prices && prices.length > 0) {
        console.log('\nPreços atuais:');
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
        console.warn('\nNenhum preço encontrado na tabela parking_prices');
        
        // Tentar inserir preços padrão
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
          console.error('Erro ao inserir preços padrão:', insertError);
        } else {
          console.log('Preços padrão inseridos com sucesso!');
        }
      }
    }

  } catch (error) {
    console.error('Erro ao testar conexão:', error);
  }
};

// Executar o teste
testConnection()
  .then(() => {
    console.log('\nTeste de conexão concluído');
    process.exit(0);
  })
  .catch(error => {
    console.error('\nErro durante o teste:', error);
    process.exit(1);
  }); 