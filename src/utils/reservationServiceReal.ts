import { supabase } from '@/integrations/supabase/client';

// Interfaces baseadas na estrutura real descoberta
interface Cliente {
  id: string;
  nome: string;
  telefone?: string;
  email?: string;
  criado_em: string;
  atualizado_em: string;
}

interface Veiculo {
  id: string;
  placa: string;
  cliente_id: string;
  cor?: string;
  valor_acumulado?: number;
  tipo_estacionamento?: 'galpao' | 'coberto' | 'descoberto';
  criado_em: string;
  atualizado_em: string;
}

interface Reserva {
  id: string;
  cliente_id?: string;
  placa: string;
  horario_chegada?: string;
  saida_estimada?: string;
  tipo_estacionamento: 'galpao' | 'coberto' | 'descoberto';
  status: string;
  servicos: any[];
  observacoes?: string;
  codigo_reserva?: string;
  criado_por?: string;
  criado_em: string;
  atualizado_em: string;
}

// Dados do formulário de reserva
interface DadosReserva {
  nome: string;
  email: string;
  telefone: string;
  dataEntrada: string;
  horaEntrada: string;
  dataSaida: string;
  horaSaida: string;
  tipoVaga: string;
  veiculos: Array<{
    placa: string;
    marca: string;
    modelo: string;
    cor: string;
  }>;
  servicosOpcionais?: string[];
  valorTotal: number;
  observacoes?: string;
}

/**
 * Serviço para gerenciar reservas na estrutura real do banco
 * Utiliza tabelas normalizadas: clientes, veiculos, reservas
 */
export class ReservationServiceReal {
  
  /**
   * Busca ou cria um cliente
   */
  private async buscarOuCriarCliente(dados: DadosReserva): Promise<Cliente> {
    console.log('🔍 Buscando cliente por email:', dados.email);
    
    // Primeiro, tentar buscar cliente existente por email
    const { data: clienteExistente, error: erroLeitura } = await supabase
      .from('clientes')
      .select('*')
      .eq('email', dados.email)
      .single();
    
    if (clienteExistente) {
      console.log('✅ Cliente encontrado:', clienteExistente);
      return clienteExistente;
    }
    
    // Se não encontrou ou houve erro, criar novo cliente
    console.log('👤 Criando novo cliente...');
    const novoCliente = {
      nome: dados.nome,
      email: dados.email,
      telefone: dados.telefone,
    };
    
    const { data: clienteCriado, error: erroCriacao } = await supabase
      .from('clientes')
      .insert([novoCliente])
      .select('*')
      .single();
    
    if (erroCriacao) {
      console.error('❌ Erro ao criar cliente:', erroCriacao);
      throw new Error(`Erro ao criar cliente: ${erroCriacao.message}`);
    }
    
    console.log('✅ Cliente criado:', clienteCriado);
    return clienteCriado;
  }
  
  /**
   * Busca ou cria veículos para um cliente
   */
  private async buscarOuCriarVeiculos(cliente: Cliente, veiculos: DadosReserva['veiculos'], dadosReserva: DadosReserva): Promise<Veiculo[]> {
    console.log('🚗 Processando veículos para cliente:', cliente.id);
    
    const veiculosProcessados: Veiculo[] = [];
    
    for (const veiculo of veiculos) {
      console.log(`🔍 Buscando veículo placa: ${veiculo.placa}`);
      
      // Buscar veículo existente por placa
      const { data: veiculoExistente, error: erroLeitura } = await supabase
        .from('veiculos')
        .select('*')
        .eq('placa', veiculo.placa)
        .single();
      
      if (veiculoExistente) {
        console.log('✅ Veículo encontrado:', veiculoExistente);
        
        // Atualizar cor e valor se necessário
        const dadosAtualizacao: any = {};
        
        if (veiculo.cor && veiculo.cor !== veiculoExistente.cor) {
          dadosAtualizacao.cor = veiculo.cor;
          console.log(`🎨 Atualizando cor: ${veiculo.cor}`);
        }
        
        if (dadosReserva.valorTotal && dadosReserva.valorTotal !== veiculoExistente.valor_acumulado) {
          dadosAtualizacao.valor_acumulado = dadosReserva.valorTotal;
          console.log(`💰 Atualizando valor: R$ ${dadosReserva.valorTotal.toFixed(2)}`);
        }
        
        if (Object.keys(dadosAtualizacao).length > 0) {
          console.log(`📝 Atualizando veículo com:`, dadosAtualizacao);
          
          const { data: veiculoAtualizado, error: erroAtualizacao } = await supabase
            .from('veiculos')
            .update(dadosAtualizacao)
            .eq('id', veiculoExistente.id)
            .select('*')
            .single();
          
          if (erroAtualizacao) {
            console.error('❌ Erro ao atualizar veículo:', erroAtualizacao);
            veiculosProcessados.push(veiculoExistente);
          } else {
            console.log('✅ Veículo atualizado:', veiculoAtualizado);
            veiculosProcessados.push(veiculoAtualizado);
          }
        } else {
          veiculosProcessados.push(veiculoExistente);
        }
      } else {
        // Criar novo veículo
        console.log('🚗 Criando novo veículo...');
        
        const tipoEstacionamento = this.converterTipoVaga(dadosReserva.tipoVaga);
        
        const novoVeiculo = {
          placa: veiculo.placa,
          cliente_id: cliente.id,
          tipo_estacionamento: tipoEstacionamento,
          cor: veiculo.cor || null,
          valor_acumulado: dadosReserva.valorTotal || null,
        };
        
        console.log(`📋 Dados do novo veículo:`, {
          placa: novoVeiculo.placa,
          cor: novoVeiculo.cor,
          valor_acumulado: novoVeiculo.valor_acumulado,
          tipo_estacionamento: novoVeiculo.tipo_estacionamento
        });
        
        const { data: veiculoCriado, error: erroCriacao } = await supabase
          .from('veiculos')
          .insert([novoVeiculo])
          .select('*')
          .single();
        
        if (erroCriacao) {
          console.error('❌ Erro ao criar veículo:', erroCriacao);
          throw new Error(`Erro ao criar veículo ${veiculo.placa}: ${erroCriacao.message}`);
        }
        
        console.log('✅ Veículo criado:', veiculoCriado);
        veiculosProcessados.push(veiculoCriado);
      }
    }
    
    return veiculosProcessados;
  }
  
  /**
   * Converte tipo de vaga para ENUM do banco
   */
  private converterTipoVaga(tipoVaga: string): 'galpao' | 'coberto' | 'descoberto' {
    const mapeamento: { [key: string]: 'galpao' | 'coberto' | 'descoberto' } = {
      'galpao': 'galpao',
      'coberta': 'coberto',
      'coberto': 'coberto',
      'descoberta': 'descoberto',
      'descoberto': 'descoberto',
    };
    
    return mapeamento[tipoVaga.toLowerCase()] || 'descoberto';
  }
  
  /**
   * Gera código único para a reserva
   */
  private gerarCodigoReserva(): string {
    const prefixo = 'RES';
    const timestamp = Date.now().toString().slice(-6); // Últimos 6 dígitos do timestamp
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefixo}${timestamp}${random}`;
  }
  
  /**
   * Cria reservas para os veículos
   */
  private async criarReservas(dados: DadosReserva, cliente: Cliente, veiculos: Veiculo[]): Promise<Reserva[]> {
    console.log('📅 Criando reservas...');
    
    const reservasCriadas: Reserva[] = [];
    
    // Preparar dados da reserva
    const horarioChegada = `${dados.dataEntrada}T${dados.horaEntrada}:00+00:00`;
    const saidaEstimada = `${dados.dataSaida}T${dados.horaSaida}:00+00:00`;
    const tipoEstacionamento = this.converterTipoVaga(dados.tipoVaga);
    
    for (const veiculo of veiculos) {
      console.log(`📋 Criando reserva para veículo: ${veiculo.placa}`);
      
      const codigoReserva = this.gerarCodigoReserva();
      
      const novaReserva = {
        cliente_id: cliente.id,
        placa: veiculo.placa,
        horario_chegada: horarioChegada,
        saida_estimada: saidaEstimada,
        tipo_estacionamento: tipoEstacionamento,
        status: 'pendente',
        servicos: dados.servicosOpcionais || [],
        observacoes: dados.observacoes || `Reserva para ${dados.nome} - ${dados.telefone}`,
        codigo_reserva: codigoReserva,
      };
      
      console.log(`📋 Dados da reserva para ${veiculo.placa}:`, {
        cliente_id: cliente.id,
        placa: veiculo.placa,
        horario_chegada: horarioChegada,
        saida_estimada: saidaEstimada,
        tipo_estacionamento: tipoEstacionamento,
        codigo_reserva: codigoReserva,
        valor_estimado: `R$ ${dados.valorTotal.toFixed(2)}`
      });
      
      const { data: reservaCriada, error: erroCriacao } = await supabase
        .from('reservas')
        .insert([novaReserva])
        .select('*')
        .single();
      
      if (erroCriacao) {
        console.error('❌ Erro ao criar reserva:', erroCriacao);
        throw new Error(`Erro ao criar reserva para ${veiculo.placa}: ${erroCriacao.message}`);
      }
      
      console.log('✅ Reserva criada:', reservaCriada);
      reservasCriadas.push(reservaCriada);
    }
    
    return reservasCriadas;
  }
  
  /**
   * Função principal para salvar reserva completa
   */
  async salvarReservaCompleta(dados: DadosReserva): Promise<{
    cliente: Cliente;
    veiculos: Veiculo[];
    reservas: Reserva[];
  }> {
    console.log('🏁 Iniciando salvamento de reserva completa...');
    
    try {
      // 1. Buscar ou criar cliente
      const cliente = await this.buscarOuCriarCliente(dados);
      
      // 2. Buscar ou criar veículos
      const veiculos = await this.buscarOuCriarVeiculos(cliente, dados.veiculos, dados);
      
      // 3. Criar reservas
      const reservas = await this.criarReservas(dados, cliente, veiculos);
      
      console.log('🎉 Reserva completa salva com sucesso!');
      console.log('📊 Resumo:');
      console.log(`  - Cliente: ${cliente.nome} (${cliente.email})`);
      console.log(`  - Veículos: ${veiculos.length}`);
      console.log(`  - Reservas: ${reservas.length}`);
      
      return {
        cliente,
        veiculos,
        reservas,
      };
      
    } catch (error) {
      console.error('❌ Erro ao salvar reserva completa:', error);
      throw error;
    }
  }
  
  /**
   * Busca reservas por cliente
   */
  async buscarReservasPorCliente(emailCliente: string): Promise<{
    cliente: Cliente;
    reservas: Reserva[];
  } | null> {
    console.log('🔍 Buscando reservas para cliente:', emailCliente);
    
    // Buscar cliente
    const { data: cliente, error: erroCliente } = await supabase
      .from('clientes')
      .select('*')
      .eq('email', emailCliente)
      .single();
    
    if (erroCliente || !cliente) {
      console.log('❌ Cliente não encontrado');
      return null;
    }
    
    // Buscar veículos do cliente
    const { data: veiculos, error: erroVeiculos } = await supabase
      .from('veiculos')
      .select('*')
      .eq('cliente_id', cliente.id);
    
    if (erroVeiculos) {
      console.error('❌ Erro ao buscar veículos:', erroVeiculos);
      return null;
    }
    
    if (!veiculos || veiculos.length === 0) {
      console.log('❌ Nenhum veículo encontrado para o cliente');
      return { cliente, reservas: [] };
    }
    
    // Buscar reservas por placas dos veículos
    const placas = veiculos.map(v => v.placa);
    const { data: reservas, error: erroReservas } = await supabase
      .from('reservas')
      .select('*')
      .in('placa', placas)
      .order('criado_em', { ascending: false });
    
    if (erroReservas) {
      console.error('❌ Erro ao buscar reservas:', erroReservas);
      return null;
    }
    
    console.log(`✅ Encontradas ${reservas?.length || 0} reservas para o cliente`);
    
    return {
      cliente,
      reservas: reservas || [],
    };
  }
  
  /**
   * Atualiza status de uma reserva
   */
  async atualizarStatusReserva(reservaId: string, novoStatus: string): Promise<Reserva | null> {
    console.log(`📝 Atualizando status da reserva ${reservaId} para: ${novoStatus}`);
    
    const { data: reserva, error } = await supabase
      .from('reservas')
      .update({ status: novoStatus })
      .eq('id', reservaId)
      .select('*')
      .single();
    
    if (error) {
      console.error('❌ Erro ao atualizar status:', error);
      return null;
    }
    
    console.log('✅ Status atualizado:', reserva);
    return reserva;
  }
  
  /**
   * Lista todas as reservas (para admin)
   */
  async listarTodasReservas(): Promise<Reserva[]> {
    console.log('📋 Listando todas as reservas...');
    
    const { data: reservas, error } = await supabase
      .from('reservas')
      .select('*')
      .order('criado_em', { ascending: false });
    
    if (error) {
      console.error('❌ Erro ao listar reservas:', error);
      return [];
    }
    
    console.log(`✅ Encontradas ${reservas?.length || 0} reservas`);
    return reservas || [];
  }
}

// Instância singleton do serviço
export const reservationServiceReal = new ReservationServiceReal(); 