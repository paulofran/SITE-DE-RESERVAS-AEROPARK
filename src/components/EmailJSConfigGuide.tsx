
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Code } from "lucide-react";

export const EmailJSConfigGuide = () => {
  return (
    <Alert className="mb-6 border-blue-500 bg-blue-50 text-blue-900">
      <Code className="h-5 w-5 text-blue-700" />
      <AlertTitle>Configuração do EmailJS</AlertTitle>
      <AlertDescription className="mt-2 space-y-2 text-sm">
        <p>
          Para configurar o serviço de envio de e-mails, siga estas etapas:
        </p>
        <ol className="list-decimal pl-4 space-y-2">
          <li>Crie uma conta gratuita em <a href="https://www.emailjs.com/" target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">EmailJS.com</a></li>
          <li>Adicione um serviço de e-mail (Gmail, Outlook, etc) e anote o <strong>Service ID</strong></li>
          <li>Crie dois templates de e-mail:
            <ul className="list-disc pl-4 mt-1">
              <li><strong>Template para a empresa</strong> com os parâmetros:
                <ul className="list-disc pl-4 mt-1">
                  <li>nome</li>
                  <li>telefone</li>
                  <li>cliente_email</li>
                  <li>modelo</li>
                  <li>placa</li>
                  <li>cor</li>
                  <li>vaga</li>
                  <li>servico</li>
                  <li>dataEntrada</li>
                  <li>horaEntrada</li>
                  <li>dataSaida</li>
                  <li>horaSaida</li>
                  <li>total</li>
                  <li>mensagem</li>
                </ul>
              </li>
              <li><strong>Template para o cliente</strong> com os parâmetros:
                <ul className="list-disc pl-4 mt-1">
                  <li>nome</li>
                  <li>cliente_email</li>
                  <li>modelo</li>
                  <li>placa</li>
                  <li>cor</li>
                  <li>vaga</li>
                  <li>servico</li>
                  <li>dataEntrada</li>
                  <li>horaEntrada</li>
                  <li>dataSaida</li>
                  <li>horaSaida</li>
                  <li>total</li>
                  <li>codigo_reserva</li>
                  <li>empresa_nome</li>
                  <li>empresa_endereco</li>
                  <li>empresa_telefone</li>
                </ul>
              </li>
            </ul>
          </li>
          <li>Anote o <strong>Template ID</strong> para cada template e sua <strong>Public Key</strong> (disponível nas configurações da conta)</li>
          <li>Atualize esses valores no arquivo <code className="bg-blue-100 px-1 py-0.5 rounded">src/utils/emailService.ts</code></li>
        </ol>
        <p className="mt-2">
          Exemplo de configuração:
        </p>
        <pre className="bg-blue-100 p-2 rounded overflow-x-auto mt-1 text-xs">
{`export const emailJSConfig: EmailJSConfig = {
  serviceId: 'service_j30qjkk',
  templateId: 'template_0g71l1y',
  clientTemplateId: 'template_5voh1zv',
  publicKey: 'v801ldgWy7s5vH2YV',
  receiverEmail: 'reservas@seuemail.com'
};`}
        </pre>
      </AlertDescription>
    </Alert>
  );
};
