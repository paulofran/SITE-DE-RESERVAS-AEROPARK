import { useState, useEffect } from "react";
import { 
  Dialog,
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";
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
  
  useEffect(() => {
    if (isOpen) {
      const saveReservation = async () => {
        try {
          const reservationId = reservationData.id || uuidv4();
          
          // Formatar objeto para localStorage
          const reservation = {
            ...reservationData,
            id: reservationId,
            status_veiculo: "reserva",
            createdAt: new Date().toISOString()
          };
          
          // Salvar no localStorage
          const existingReservations = localStorage.getItem("aeropark_reservations");
          const reservations = existingReservations ? JSON.parse(existingReservations) : [];
          reservations.push(reservation);
          localStorage.setItem("aeropark_reservations", JSON.stringify(reservations));
          
          console.log("Reserva salva no localStorage, salvando no Supabase...");
          
          // Salvar no Supabase
          const supabaseResult = await saveReservationToSupabase(reservation);
          
          if (!supabaseResult.success) {
            console.error("🚨 Erro ao salvar no Supabase:", supabaseResult.error);
            // Continuamos mesmo com erro no Supabase, para não impedir o fluxo
          } else {
            console.log("✅ Reserva salva no Supabase com sucesso!");
          }
          
          console.log("Enviando e-mails...");
          
          // Enviar e-mails (para a empresa e para o cliente)
          const emailResult = await sendReservationEmail(reservation);
          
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
          
          // Executa a tag de conversão do Google Ads
          if (typeof window !== 'undefined' && (window as any).gtag) {
            (window as any).gtag('event', 'conversion', {
              'send_to': 'AW-16663658742/FE5vCPCsmakaEPaB7Yk-'
            });
            console.log("✅ Tag de conversão do Google Ads executada");
          }
          
          setStatus("success");
        } catch (error) {
          console.error("🚨 Erro ao processar reserva:", error);
          setStatus("error");
        }
      };
      
      // Iniciar processo de salvamento com um pequeno delay para mostrar o loading
      const timer = setTimeout(() => {
        saveReservation();
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [isOpen, reservationData]);
  
  const handleComplete = () => {
    if (status === "success") {
      toast.success("Reserva confirmada com sucesso! Um e-mail foi enviado para você.");
      onClose();
    } else {
      toast.error("Falha ao confirmar reserva. Tente novamente.");
      onClose();
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center text-xl">
            {status === "loading" && "Processando reserva..."}
            {status === "success" && "Reserva confirmada!"}
            {status === "error" && "Erro na reserva"}
          </DialogTitle>
          <DialogDescription className="text-center">
            {status === "loading" && "Por favor, aguarde enquanto processamos sua reserva."}
            {status === "success" && "Sua vaga foi reservada com sucesso no AeroPark. Um e-mail de confirmação foi enviado para você."}
            {status === "error" && (errorMessage || "Houve um problema ao processar sua reserva. Tente novamente.")}
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex justify-center py-6">
          {status === "loading" && (
            <Loader2 className="h-16 w-16 text-aeropark-primary animate-spin" />
          )}
          {status === "success" && (
            <CheckCircle className="h-16 w-16 text-green-500" />
          )}
          {status === "error" && (
            <XCircle className="h-16 w-16 text-red-500" />
          )}
        </div>
        
        {status === "success" && (
          <div className="bg-aeropark-secondary/20 p-4 rounded-lg border border-aeropark-primary/20 dark:bg-aeropark-primary/20 dark:border-aeropark-primary/30">
            <p className="text-sm text-aeropark-text mb-2 dark:text-gray-300">Detalhes da reserva:</p>
            <p className="font-medium dark:text-gray-100">Veículo: {reservationData.veiculos[0].marca} {reservationData.veiculos[0].modelo}</p>
            <p className="font-medium dark:text-gray-100">Placa: {reservationData.veiculos[0].placa}</p>
            <p className="font-medium dark:text-gray-100">Telefone: {formatPhoneForDisplay(reservationData.telefone)}</p>
            <p className="text-sm text-aeropark-text-light mt-2 dark:text-gray-400">
              Um e-mail com todos os detalhes da sua reserva foi enviado para {reservationData.email}.
            </p>
          </div>
        )}
        
        <DialogFooter className="sm:justify-center">
          <Button
            onClick={handleComplete}
            className="w-full mt-2"
            variant={status === "error" ? "destructive" : "default"}
            disabled={status === "loading"}
            id={BTN_CONFIRM_ID}
          >
            {status === "loading" && "Processando..."}
            {status === "success" && "Concluir"}
            {status === "error" && "Tentar novamente"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
