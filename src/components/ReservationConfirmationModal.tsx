import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle, XCircle, Download, Mail, Car, Calendar, Clock, CreditCard, Phone, User } from "lucide-react";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";
import { QRCodeSVG } from "qrcode.react";
import { sendReservationEmail } from "@/utils/emailService";
import { saveReservationToSupabase } from "@/utils/reservationService";

// Função para formatar o telefone para exibição
const formatPhoneForDisplay = (phone: string) => {
  if (!phone) return '';

  // Remove qualquer caractere que não seja número 
  const numbersOnly = phone.replace(/\D/g, '');

  // Format: (XX) XXXXX-XXXX ou (XX) XXXX-XXXX
  if (numbersOnly.length === 11) {
    // Celular: (XX) XXXXX-XXXX
    return `(${numbersOnly.substring(0, 2)}) ${numbersOnly.substring(2, 7)}-${numbersOnly.substring(7)}`;
  } else if (numbersOnly.length === 10) {
    // Fixo: (XX) XXXX-XXXX
    return `(${numbersOnly.substring(0, 2)}) ${numbersOnly.substring(2, 6)}-${numbersOnly.substring(6)}`;
  }

  return numbersOnly;
};

interface DadosReserva {
  id?: string;
  nome: string;
  email: string;
  password?: string; // Optional password field
  telefone: string;
  data_entrada: Date;
  hora_entrada: string;
  data_saida: Date;
  hora_saida: string;
  tipo_vaga: string;
  servicos_opcionais?: string;
  veiculos: {
    id: string;
    placa: string;
    marca: string;
    modelo: string;
    cor: string;
  }[];
  valor_total: number;
}

interface ReservationConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservationData: DadosReserva;
}

export function ReservationConfirmationModal({
  isOpen,
  onClose,
  reservationData
}: ReservationConfirmationModalProps) {
  // Constantes para IDs de botões
  const BTN_CONFIRM_ID = "btn_confirm_reservation";

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string>("");

  // 🔒 Proteção contra execução duplicada
  const isProcessingRef = useRef(false);
  const processedRef = useRef(false);
  const reservationIdRef = useRef<string | null>(null);
  const codigoReservaRef = useRef<string | null>(null);

  // Reset de proteções quando o modal é fechado
  useEffect(() => {
    if (!isOpen) {
      isProcessingRef.current = false;
      processedRef.current = false;
      reservationIdRef.current = null;
      setStatus("loading");
      setErrorMessage("");
    }
  }, [isOpen]);

  useEffect(() => {
    // 🚨 PROTEÇÃO: Só executa se o modal estiver aberto E ainda não foi processado
    if (!isOpen || processedRef.current || isProcessingRef.current) {
      console.log('🛡️ Proteção ativada - evitando duplicação:', {
        isOpen,
        processedRef: processedRef.current,
        isProcessingRef: isProcessingRef.current
      });
      return;
    }

    const saveReservation = async () => {
      // 🚨 PROTEÇÃO: Marca como processando no início
      if (isProcessingRef.current) {
        console.log('🛡️ Já está processando - cancelando execução duplicada');
        return;
      }

      isProcessingRef.current = true;
      console.log('🚀 Iniciando processamento da reserva...');

      try {
        // Gerar ID único se não existir
        const reservationId = reservationData.id || uuidv4();
        reservationIdRef.current = reservationId;

        console.log(`📋 ID da reserva: ${reservationId}`);

        // Formatar objeto para localStorage
        const reservation = {
          ...reservationData,
          id: reservationId,
          status_veiculo: "reserva",
          createdAt: new Date().toISOString()
        };

        // 🚨 VERIFICAÇÃO: Evitar duplicação no localStorage
        const existingReservations = localStorage.getItem("aeropark_reservations");
        const reservations = existingReservations ? JSON.parse(existingReservations) : [];

        // Verificar se já existe uma reserva com o mesmo ID
        const existingReservation = reservations.find((r: any) => r.id === reservationId);
        if (existingReservation) {
          console.log('🛡️ Reserva já existe no localStorage - evitando duplicação');
        } else {
          // Salvar no localStorage apenas se não existir
          reservations.push(reservation);
          localStorage.setItem("aeropark_reservations", JSON.stringify(reservations));
          console.log("✅ Reserva salva no localStorage");
        }

        console.log("🏗️ Preparando dados para o Supabase...");

        // Preparar dados para o novo serviço
        const dadosReservaReal = {
          nome: reservation.nome,
          email: reservation.email,
          telefone: reservation.telefone,
          dataEntrada: reservation.data_entrada.toISOString().split('T')[0],
          horaEntrada: reservation.hora_entrada,
          dataSaida: reservation.data_saida.toISOString().split('T')[0],
          horaSaida: reservation.hora_saida,
          tipoVaga: reservation.tipo_vaga,
          veiculos: reservation.veiculos,
          servicosOpcionais: reservation.servicos_opcionais?.split(',') || [],
          valorTotal: reservation.valor_total,
          observacoes: `Reserva ID: ${reservationId}`
        };

        // 🎯 Salvar no Supabase usando RPC insert_reserva_completa
        let supabaseSucesso = false;
        try {
          console.log("💾 Salvando no Supabase via RPC...");
          const supabaseResult = await saveReservationToSupabase(reservation);

          if (!supabaseResult.success) {
            console.error("🚨 Erro ao salvar no Supabase:", supabaseResult.error);

            // Verificar se é erro de reserva duplicada
            if ((supabaseResult as any).isDuplicateReservation) {
              setErrorMessage("Este veículo já possui uma reserva para o período selecionado. Por favor, escolha outro período.");
              throw new Error("Reserva duplicada");
            }

            throw new Error(supabaseResult.error || "Erro desconhecido ao salvar reserva");
          }

          console.log("✅ Reserva salva no Supabase com sucesso!");

          // Capturar código da reserva para QR Code
          if (supabaseResult.data?.codigo_reserva) {
            codigoReservaRef.current = supabaseResult.data.codigo_reserva;
            console.log("📋 Código da reserva:", codigoReservaRef.current);
          } else if (supabaseResult.codigoReserva) {
            codigoReservaRef.current = supabaseResult.codigoReserva;
            console.log("📋 Código da reserva:", codigoReservaRef.current);
          }

          supabaseSucesso = true;
        } catch (error: any) {
          console.error("🚨 Erro ao salvar no Supabase:", error);
          if (error.message !== "Reserva duplicada") {
            throw error;
          }
        }

        console.log("📧 Enviando e-mails...");

        // 📧 Enviar e-mails (para a empresa e para o cliente) com código da reserva
        const emailResult = await sendReservationEmail({
          ...reservation,
          codigo_reserva: codigoReservaRef.current
        });

        if (!emailResult.success) {
          console.error("🚨 Erro ao enviar e-mail:", emailResult.error);
          setErrorMessage(
            typeof emailResult.error === 'string'
              ? emailResult.error
              : "Falha ao enviar e-mail de confirmação. Por favor, entre em contato com o estacionamento."
          );
          throw new Error("Falha ao enviar e-mail de confirmação");
        }

        console.log("✅ E-mails de reserva enviados com sucesso!");

        // 📊 Executa a tag de conversão do Google Ads
        if (typeof window !== 'undefined' && (window as any).gtag) {
          (window as any).gtag('event', 'conversion', {
            'send_to': 'AW-16663658742/FE5vCPCsmakaEPaB7Yk-'
          });
          console.log("✅ Tag de conversão do Google Ads executada");
        }

        // 🚨 PROTEÇÃO: Marca como processado com sucesso
        processedRef.current = true;
        setStatus("success");

        console.log("🎉 Processamento concluído com sucesso!");

      } catch (error) {
        console.error("🚨 Erro ao processar reserva:", error);
        setStatus("error");
      } finally {
        // 🔓 Libera o lock de processamento
        isProcessingRef.current = false;
      }
    };

    // Iniciar processo de salvamento com um pequeno delay para mostrar o loading
    const timer = setTimeout(() => {
      saveReservation();
    }, 1000);

    return () => {
      clearTimeout(timer);
    };
  }, [isOpen]); // 🚨 IMPORTANTE: Removidas dependências desnecessárias

  // Função para baixar o QR Code
  const downloadQRCode = () => {
    const svg = document.getElementById('qr-code-svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    canvas.width = 300;
    canvas.height = 300;

    img.onload = () => {
      if (ctx) {
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, 300, 300);

        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `qrcode-${codigoReservaRef.current}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            toast.success('QR Code baixado com sucesso!');
          }
        });
      }
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  const handleComplete = () => {
    if (status === "success") {
      toast.success("Reserva confirmada com sucesso!");
      onClose();
      // Recarregar a página após fechar o modal de sucesso
      setTimeout(() => {
        window.location.reload();
      }, 300);
    } else {
      toast.error("Falha ao confirmar reserva. Tente novamente.");
      onClose();
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('pt-BR');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="space-y-3 pb-4 border-b">
          <div className="flex justify-center">
            {status === "loading" && (
              <Loader2 className="h-16 w-16 text-aeropark-primary animate-spin" />
            )}
            {status === "success" && (
              <div className="bg-green-100 dark:bg-green-900/30 p-4 rounded-full">
                <CheckCircle className="h-12 w-12 text-green-600 dark:text-green-400" />
              </div>
            )}
            {status === "error" && (
              <div className="bg-red-100 dark:bg-red-900/30 p-4 rounded-full">
                <XCircle className="h-12 w-12 text-red-600 dark:text-red-400" />
              </div>
            )}
          </div>
          <DialogTitle className="text-center text-2xl font-bold">
            {status === "loading" && "Processando Reserva"}
            {status === "success" && "Reserva Confirmada!"}
            {status === "error" && "Erro na Reserva"}
          </DialogTitle>
          <DialogDescription className="text-center text-sm">
            {status === "loading" && "Aguarde enquanto salvamos seus dados..."}
            {status === "success" && "Sua vaga está garantida! Guarde o QR Code abaixo."}
            {status === "error" && (errorMessage || "Algo deu errado. Tente novamente.")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          {status === "success" && (
            <>
              {/* QR Code Section */}
              {codigoReservaRef.current && (
                <div className="bg-gradient-to-br from-aeropark-primary/10 to-aeropark-secondary/10 dark:from-aeropark-primary/20 dark:to-aeropark-secondary/20 p-4 rounded-xl border-2 border-aeropark-primary/30">
                  <div className="text-center space-y-3">
                    <div className="flex items-center justify-center gap-2">
                      <div className="h-1 w-8 bg-aeropark-primary rounded-full" />
                      <span className="text-sm font-bold text-aeropark-primary dark:text-aeropark-accent uppercase tracking-wider">
                        QR Code de Acesso
                      </span>
                      <div className="h-1 w-8 bg-aeropark-primary rounded-full" />
                    </div>

                    <div className="bg-white p-4 rounded-lg inline-block shadow-lg">
                      <QRCodeSVG
                        id="qr-code-svg"
                        value={codigoReservaRef.current}
                        size={180}
                        level="H"
                        includeMargin={true}
                      />
                    </div>

                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-sm">
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Código da Reserva</p>
                      <p className="text-xl font-bold text-aeropark-primary dark:text-aeropark-accent font-mono tracking-wider">
                        {codigoReservaRef.current}
                      </p>
                    </div>

                    <Button
                      onClick={downloadQRCode}
                      variant="outline"
                      size="sm"
                      className="w-full gap-2 border-aeropark-primary text-aeropark-primary hover:bg-aeropark-primary hover:text-white transition-colors"
                    >
                      <Download className="h-4 w-4" />
                      Baixar QR Code
                    </Button>
                  </div>
                </div>
              )}

              {/* Reservation Details */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-aeropark-primary dark:text-aeropark-accent">
                  <div className="h-0.5 flex-1 bg-gradient-to-r from-transparent to-aeropark-primary/30" />
                  <span>Detalhes da Reserva</span>
                  <div className="h-0.5 flex-1 bg-gradient-to-l from-transparent to-aeropark-primary/30" />
                </div>

                <div className="grid gap-2">
                  {/* Cliente */}
                  <div className="flex items-start gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg">
                      <User className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Cliente</p>
                      <p className="text-sm font-medium truncate">{reservationData.nome}</p>
                    </div>
                  </div>

                  {/* Veículo */}
                  <div className="flex items-start gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div className="bg-purple-100 dark:bg-purple-900/30 p-2 rounded-lg">
                      <Car className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Veículo</p>
                      <p className="text-sm font-medium">{reservationData.veiculos[0].marca} {reservationData.veiculos[0].modelo}</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">Placa: {reservationData.veiculos[0].placa}</p>
                    </div>
                  </div>

                  {/* Data e Hora */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-start gap-2 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                      <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg">
                        <Calendar className="h-4 w-4 text-green-600 dark:text-green-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Entrada</p>
                        <p className="text-xs font-medium">{formatDate(reservationData.data_entrada)}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">{reservationData.hora_entrada}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                      <div className="bg-orange-100 dark:bg-orange-900/30 p-2 rounded-lg">
                        <Clock className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Saída</p>
                        <p className="text-xs font-medium">{formatDate(reservationData.data_saida)}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">{reservationData.hora_saida}</p>
                      </div>
                    </div>
                  </div>

                  {/* Contato e Valor */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-start gap-2 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                      <div className="bg-cyan-100 dark:bg-cyan-900/30 p-2 rounded-lg">
                        <Phone className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Telefone</p>
                        <p className="text-xs font-medium">{formatPhoneForDisplay(reservationData.telefone)}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                      <div className="bg-emerald-100 dark:bg-emerald-900/30 p-2 rounded-lg">
                        <CreditCard className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Valor Total</p>
                        <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                          R$ {reservationData.valor_total.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Email Notification */}
                <div className="flex items-center justify-center gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <Mail className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <p className="text-xs text-blue-700 dark:text-blue-300">
                    E-mail enviado para <span className="font-semibold">{reservationData.email}</span>
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        <DialogFooter className="border-t pt-4">
          <Button
            onClick={handleComplete}
            className="w-full"
            variant={status === "error" ? "destructive" : "default"}
            disabled={status === "loading"}
            id={BTN_CONFIRM_ID}
          >
            {status === "loading" && "Processando..."}
            {status === "success" && "Fechar"}
            {status === "error" && "Tentar Novamente"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}