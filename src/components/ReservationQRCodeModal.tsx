import { useState, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download, Share, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { format } from "date-fns";

interface ReservationQRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  reservation: any;
}

const ReservationQRCodeModal = ({
  isOpen,
  onClose,
  reservation,
}: ReservationQRCodeModalProps) => {
  // Constantes para IDs de botões
  const BTN_DOWNLOAD_ID = "btn_download_qrcode";
  const BTN_SHARE_ID = "btn_share_qrcode";
  
  const [isDownloading, setIsDownloading] = useState(false);
  const qrCodeRef = useRef<HTMLDivElement>(null);

  // Formata as datas para o QR code
  const formatarDataHora = (data: string, hora: string) => {
    try {
      const [ano, mes, dia] = data.split('-').map(Number);
      const [hora24, minuto] = hora.split(':').map(Number);
      
      const dataObj = new Date(ano, mes - 1, dia, hora24, minuto);
      
      // Formato: DD/MM/YYYY às HH:MM
      return format(dataObj, "dd/MM/yyyy 'às' HH:mm");
    } catch (error) {
      console.error("Erro ao formatar data e hora:", error);
      return `${data} ${hora}`;
    }
  };

  // Transforma os dados da reserva em uma string JSON para o QR code
  const qrCodeData = JSON.stringify({
    id: reservation?.id,
    nome: reservation?.nome,
    telefone: reservation?.telefone,
    veiculo: reservation?.veiculos[0],
    entrada: formatarDataHora(reservation?.data_entrada, reservation?.hora_entrada),
    saida: formatarDataHora(reservation?.data_saida, reservation?.hora_saida),
    tipo_vaga: reservation?.tipo_vaga,
    status_veiculo: reservation?.status_veiculo,
  });

  const handleDownloadQRCode = () => {
    if (!qrCodeRef.current) return;
    
    setIsDownloading(true);
    
    try {
      const svg = qrCodeRef.current.querySelector("svg");
      if (!svg) return;
      
      const svgData = new XMLSerializer().serializeToString(svg);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      
      const img = new Image();
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx?.drawImage(img, 0, 0);
        
        const pngFile = canvas.toDataURL("image/png");
        
        // Cria link para download
        const downloadLink = document.createElement("a");
        downloadLink.download = `reserva-${reservation.id.substring(0, 6)}.png`;
        downloadLink.href = pngFile;
        downloadLink.click();
        
        setIsDownloading(false);
        toast.success("QR Code baixado com sucesso");
      };
      
      img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
    } catch (error) {
      console.error("Erro ao baixar QR code:", error);
      toast.error("Erro ao baixar o QR Code");
      setIsDownloading(false);
    }
  };

  const handleShareQRCode = async () => {
    if (!navigator.share) {
      toast.error("Compartilhamento não suportado neste navegador");
      return;
    }

    try {
      if (!qrCodeRef.current) return;
      
      const svg = qrCodeRef.current.querySelector("svg");
      if (!svg) return;
      
      const svgData = new XMLSerializer().serializeToString(svg);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      
      const img = new Image();
      img.onload = async () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx?.drawImage(img, 0, 0);
        
        canvas.toBlob(async (blob) => {
          if (!blob) {
            toast.error("Erro ao gerar imagem para compartilhamento");
            return;
          }
          
          const file = new File([blob], `reserva-${reservation.id.substring(0, 6)}.png`, { type: 'image/png' });
          
          try {
            await navigator.share({
              title: 'Reserva AeroPark',
              text: `Reserva #${reservation.id.substring(0, 6)}`,
              files: [file]
            });
            toast.success("QR Code compartilhado com sucesso");
          } catch (error) {
            console.error("Erro ao compartilhar:", error);
            if (error instanceof Error && error.name === "NotAllowedError") {
              // Tenta compartilhar sem o arquivo (compatibilidade)
              try {
                await navigator.share({
                  title: 'Reserva AeroPark',
                  text: `Reserva #${reservation.id.substring(0, 6)}`,
                  url: window.location.href
                });
                toast.success("Link da reserva compartilhado com sucesso");
              } catch (fallbackError) {
                console.error("Erro no compartilhamento alternativo:", fallbackError);
                toast.error("Erro ao compartilhar QR Code");
              }
            } else {
              toast.error("Erro ao compartilhar QR Code");
            }
          }
        }, 'image/png');
      };
      
      img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
    } catch (error) {
      console.error("Erro ao compartilhar QR code:", error);
      toast.error("Erro ao compartilhar QR Code");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>QR Code da Reserva</DialogTitle>
          <DialogDescription>
            Escaneie este QR code para acessar os detalhes da sua reserva
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col items-center justify-center p-4">
          <div 
            ref={qrCodeRef} 
            className="bg-white p-4 rounded-lg shadow-sm"
          >
            <QRCodeSVG
              value={qrCodeData}
              size={200}
              level="H"
              includeMargin={true}
              imageSettings={{
                src: "/logo.png",
                excavate: true,
                height: 24,
                width: 24,
              }}
            />
          </div>
          
          <div className="text-center mt-3 mb-2">
            <p className="text-sm font-medium">Reserva #{reservation?.id.substring(0, 6)}</p>
            <p className="text-xs text-gray-500">{reservation?.nome}</p>
            <div className="text-xs text-gray-600 mt-1">
              <p>Entrada: {formatarDataHora(reservation?.data_entrada, reservation?.hora_entrada)}</p>
              <p>Saída: {formatarDataHora(reservation?.data_saida, reservation?.hora_saida)}</p>
            </div>
          </div>
          
          <div className="flex gap-3 mt-4 w-full">
            <Button 
              onClick={handleDownloadQRCode} 
              className="flex-1"
              disabled={isDownloading}
              id={BTN_DOWNLOAD_ID}
            >
              <Download className="h-4 w-4 mr-2" />
              Baixar
            </Button>
            <Button 
              onClick={handleShareQRCode} 
              variant="outline" 
              className="flex-1"
              id={BTN_SHARE_ID}
            >
              <Share className="h-4 w-4 mr-2" />
              Compartilhar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ReservationQRCodeModal;
