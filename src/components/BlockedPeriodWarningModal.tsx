import { memo } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { pt } from "date-fns/locale";

interface BlockedPeriod {
  id: string;
  startDate: Date;
  endDate: Date;
  startTime: string;
  endTime: string;
  reason: string;
}

interface BlockedPeriodWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  blockedPeriod: BlockedPeriod;
}

// Memoizar o componente para evitar re-renderizações desnecessárias
const BlockedPeriodWarningModal = memo(({ 
  isOpen, 
  onClose, 
  blockedPeriod 
}: BlockedPeriodWarningModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Período Bloqueado
          </DialogTitle>
          <DialogDescription>
            O período selecionado não está disponível para reservas.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-4 border border-destructive/20 bg-destructive/10 rounded-md">
            <h3 className="font-medium mb-2">Detalhes do Bloqueio:</h3>
            <p><strong>Motivo:</strong> {blockedPeriod.reason}</p>
            <p>
              <strong>Período:</strong> {format(blockedPeriod.startDate, "dd/MM/yyyy", { locale: pt })} {blockedPeriod.startTime} - {" "}
              {format(blockedPeriod.endDate, "dd/MM/yyyy", { locale: pt })} {blockedPeriod.endTime}
            </p>
          </div>
          
          <p className="text-sm text-muted-foreground">
            Por favor, selecione um período diferente para sua reserva ou entre em contato com nosso atendimento para mais informações.
          </p>
        </div>

        <DialogFooter>
          <Button onClick={onClose}>
            Entendi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

BlockedPeriodWarningModal.displayName = "BlockedPeriodWarningModal";

export default BlockedPeriodWarningModal;
