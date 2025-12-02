import emailjs from '@emailjs/browser';

// Configurações do EmailJS
interface EmailJSConfig {
  serviceId: string;
  templateId: string;
  clientTemplateId: string;
  publicKey: string;
  receiverEmail: string;
}

// Configurações do EmailJS
export const emailJSConfig: EmailJSConfig = {
  serviceId: 'service_j30qjkk',
  templateId: 'template_0g71l1y',    // ID do template para a empresa
  clientTemplateId: 'template_5voh1zv', // ID do template para o cliente
  publicKey: 'v801ldgWy7s5vH2YV',
  receiverEmail: 'aeroparkconfins@gmail.com'  // Atualizado para um e-mail válido
};

// Inicializa o EmailJS
emailjs.init({
  publicKey: emailJSConfig.publicKey,
});

// Set para rastrear emails já enviados nesta sessão (evita duplicação)
const sentEmails = new Set<string>();

/**
 * Função para enviar e-mail com os dados da reserva
 * @param reservationData Dados da reserva a serem enviados por e-mail
 * @returns Promise com o resultado do envio
 */
export const sendReservationEmail = async (reservationData: any) => {
  try {
    console.log("📩 Iniciando envio de e-mail com os dados:", reservationData);

    if (!reservationData) {
      throw new Error("Dados da reserva não fornecidos");
    }

    // 🚨 PROTEÇÃO: Verificar se já enviamos email para esta reserva
    const emailKey = `${reservationData.id}_${reservationData.email}_${reservationData.telefone}`;
    if (sentEmails.has(emailKey)) {
      console.log("🛡️ E-mail já enviado para esta reserva - evitando duplicação");
      return {
        success: true,
        message: "E-mail já foi enviado anteriormente",
        wasCached: true
      };
    }

    if (!reservationData.veiculos || !Array.isArray(reservationData.veiculos) || reservationData.veiculos.length === 0) {
      throw new Error("Dados do veículo inválidos ou não fornecidos");
    }

    // Formatação dos dados do veículo para exibição no e-mail
    const veiculosFormatados = reservationData.veiculos.map((v: any, index: number) =>
      `Veículo ${index + 1}: ${v.marca} ${v.modelo}, Placa: ${v.placa}, Cor: ${v.cor}`
    ).join('\n');

    // Formatação das datas para exibição no e-mail
    const dataEntrada = formatDate(reservationData.data_entrada, reservationData.hora_entrada);
    const dataSaida = formatDate(reservationData.data_saida, reservationData.hora_saida);

    if (dataEntrada === "Data inválida" || dataSaida === "Data inválida") {
      throw new Error("Datas de entrada ou saída inválidas");
    }

    console.log("Dados formatados: ", { veiculosFormatados, dataEntrada, dataSaida });

    // Preparação dos dados para os templates conforme estrutura do código original
    const templateParams = {
      to_email: emailJSConfig.receiverEmail,
      cliente_nome: reservationData.nome,
      cliente_email: reservationData.email,
      cliente_telefone: reservationData.telefone,
      nome: reservationData.nome,
      telefone: reservationData.telefone,
      modelo: reservationData.veiculos[0]?.modelo || "",
      placa: reservationData.veiculos[0]?.placa || "",
      cor: reservationData.veiculos[0]?.cor || "",
      vaga: getTipoVagaDisplay(reservationData.tipo_vaga),
      servico: getServicoDisplay(reservationData.servicos_opcionais),
      dataEntrada: dataEntrada.split(' às ')[0],
      horaEntrada: dataEntrada.split(' às ')[1],
      dataSaida: dataSaida.split(' às ')[0],
      horaSaida: dataSaida.split(' às ')[1],
      total: `R$ ${reservationData.valor_total.toFixed(2).replace('.', ',')}`,
      veiculos: veiculosFormatados,
      data_entrada: dataEntrada,
      data_saida: dataSaida,
      tipo_vaga: getTipoVagaDisplay(reservationData.tipo_vaga),
      servicos: getServicoDisplay(reservationData.servicos_opcionais),
      valor_total: `R$ ${reservationData.valor_total.toFixed(2).replace('.', ',')}`,
      mensagem: `Nova reserva realizada pelo site em ${new Date().toLocaleString()}`,
      codigo_reserva: reservationData.codigo_reserva || reservationData.id || "N/A",
      qrcode_info: `Use o código ${reservationData.codigo_reserva || reservationData.id} para acessar o estacionamento`,
      empresa_nome: "AeroPark Confins",
      empresa_endereco: "Aeroporto Internacional de Confins",
      empresa_telefone: "(31) 3333-4444"
    };

    console.log("Enviando e-mail para a empresa com params:", templateParams);

    // Envio do e-mail para a empresa (usando o formato do código fornecido)
    const companyResponse = await emailjs.send(
      emailJSConfig.serviceId,
      emailJSConfig.templateId,
      templateParams
    );

    console.log("✅ E-mail enviado com sucesso para a empresa!", companyResponse);

    // Envio do e-mail para o cliente (usando o formato do código fornecido)
    const clientResponse = await emailjs.send(
      emailJSConfig.serviceId,
      emailJSConfig.clientTemplateId,
      templateParams
    );

    console.log("✅ E-mail de confirmação enviado ao cliente:", clientResponse);

    // 🚨 PROTEÇÃO: Marcar como enviado
    sentEmails.add(emailKey);
    console.log(`✅ E-mail marcado como enviado (total: ${sentEmails.size})`);

    return { success: true, companyResponse, clientResponse };
  } catch (error) {
    console.error("🚨 Erro ao enviar e-mail:", error);
    const errorMessage = error instanceof Error ? error.message : "Erro desconhecido ao enviar e-mail";
    return {
      success: false,
      error: errorMessage,
      details: error instanceof Error ? error.stack : undefined
    };
  }
};

// Função auxiliar para formatar data
function formatDate(date: Date | string, time: string): string {
  if (!date) return "Não informado";

  try {
    let dateObj: Date;

    if (date instanceof Date) {
      dateObj = date;
    } else {
      // Tenta converter a string para Date
      if (date.includes('T')) {
        // Se a data estiver no formato ISO
        dateObj = new Date(date);
      } else if (date.includes('-')) {
        // Se a data estiver no formato YYYY-MM-DD
        const [year, month, day] = date.split('-').map(Number);
        dateObj = new Date(year, month - 1, day);
      } else if (date.includes('/')) {
        // Se a data estiver no formato DD/MM/YYYY
        const [day, month, year] = date.split('/').map(Number);
        dateObj = new Date(year, month - 1, day);
      } else {
        throw new Error('Formato de data não reconhecido');
      }
    }

    if (isNaN(dateObj.getTime())) {
      throw new Error('Data inválida após conversão');
    }

    const dataFormatada = dateObj.toLocaleDateString('pt-BR');
    return `${dataFormatada} às ${time || "Não informado"}`;
  } catch (error) {
    console.error("Erro ao formatar data:", error, { date, time });
    return "Data inválida";
  }
}

// Função auxiliar para obter o tipo de vaga formatado
function getTipoVagaDisplay(tipoVaga: string): string {
  if (!tipoVaga) return "Não selecionada";

  switch (tipoVaga) {
    case 'galpao': return 'Galpão';
    case 'coberta': return 'Coberta';
    case 'descoberta': return 'Descoberta';
    default: return tipoVaga;
  }
}

// Função auxiliar para obter o serviço formatado
function getServicoDisplay(servico: string | undefined): string {
  if (!servico) return "Nenhum";

  if (servico === 'complete' || servico === 'Completa') return 'Lavagem Completa';
  if (servico === 'external' || servico === 'Externa') return 'Lavagem Externa';

  return servico;
}
