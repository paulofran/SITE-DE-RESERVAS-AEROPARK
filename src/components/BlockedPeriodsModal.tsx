import { useState, useEffect } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CalendarIcon, Clock, AlertTriangle, Info, Trash2, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { getBlockedPeriods, addBlockedPeriod, removeBlockedPeriod, BlockedPeriod } from "@/utils/blockedPeriodsService";
import { TimeInput } from "@/components/ui/TimeInput";

interface BlockedPeriodsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const BlockedPeriodsModal = ({ isOpen, onClose }: BlockedPeriodsModalProps) => {
  const [blockedPeriods, setBlockedPeriods] = useState<BlockedPeriod[]>([]);
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingPeriods, setIsLoadingPeriods] = useState(false);

  // Pré-carregar períodos bloqueados quando o componente montar
  useEffect(() => {
    fetchBlockedPeriods();
  }, []);

  // Atualizar períodos quando o modal abrir
  useEffect(() => {
    if (isOpen) {
      fetchBlockedPeriods();
    }
  }, [isOpen]);

  const fetchBlockedPeriods = async () => {
    if (!isLoadingPeriods) {
      setIsLoadingPeriods(true);
      try {
        const periods = await getBlockedPeriods();
        console.log('Períodos bloqueados carregados:', periods.map(p => ({
          ...p,
          startDate: p.startDate.toISOString(),
          endDate: p.endDate.toISOString()
        })));
        setBlockedPeriods(periods);
      } catch (error) {
        console.error("Error fetching blocked periods:", error);
        toast.error("Erro ao carregar períodos bloqueados");
      } finally {
        setIsLoadingPeriods(false);
      }
    }
  };

  const handleAddBlockedPeriod = async () => {
    if (!startDate || !endDate) {
      toast.error("Por favor, selecione as datas de início e fim");
      return;
    }

    if (startDate > endDate) {
      toast.error("A data de início deve ser anterior à data de fim");
      return;
    }

    console.log('Tentando adicionar período bloqueado:');
    console.log('Data de início:', startDate);
    console.log('Data de fim:', endDate);
    console.log('Hora de início:', startTime);
    console.log('Hora de fim:', endTime);

    setIsLoading(true);
    try {
      const newBlockedPeriod = await addBlockedPeriod({
        startDate,
        endDate,
        startTime,
        endTime,
        reason,
      });
      
      if (newBlockedPeriod) {
        console.log('Período bloqueado adicionado com sucesso:', {
          ...newBlockedPeriod,
          startDate: newBlockedPeriod.startDate.toISOString(),
          endDate: newBlockedPeriod.endDate.toISOString()
        });
        
        setBlockedPeriods([...blockedPeriods, newBlockedPeriod]);
        toast.success("Período bloqueado com sucesso");
        
        // Reset form
        setStartDate(undefined);
        setEndDate(undefined);
        setStartTime("");
        setEndTime("");
        setReason("");
      }
    } catch (error) {
      console.error("Error adding blocked period:", error);
      toast.error("Erro ao bloquear período");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveBlockedPeriod = async (id: string) => {
    setIsLoading(true);
    try {
      const success = await removeBlockedPeriod(id);
      
      if (success) {
        setBlockedPeriods(blockedPeriods.filter((period) => period.id !== id));
        toast.success("Período desbloqueado com sucesso");
      }
    } catch (error) {
      console.error("Error removing blocked period:", error);
      toast.error("Erro ao desbloquear período");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader className="mb-4">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Gerenciar Períodos Bloqueados
          </DialogTitle>
          <DialogDescription className="text-sm sm:text-base">
            Bloqueie períodos em que não é possível realizar reservas.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3 border rounded-md p-4">
              <h3 className="font-medium text-base sm:text-lg flex items-center gap-2">
                <CalendarIcon className="h-4 w-4" />
                Data Inicial
              </h3>
              <Calendar
                mode="single"
                selected={startDate}
                onSelect={setStartDate}
                locale={pt}
                className="w-full border rounded-md"
              />
              <div className="flex items-center gap-2 mt-2">
                <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <TimeInput
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full min-h-9 text-base"
                />
              </div>
            </div>
            
            <div className="space-y-3 border rounded-md p-4">
              <h3 className="font-medium text-base sm:text-lg flex items-center gap-2">
                <CalendarIcon className="h-4 w-4" />
                Data Final
              </h3>
              <Calendar
                mode="single"
                selected={endDate}
                onSelect={setEndDate}
                locale={pt}
                className="w-full border rounded-md"
              />
              <div className="flex items-center gap-2 mt-2">
                <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <TimeInput
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full min-h-9 text-base"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-base">Motivo do Bloqueio</Label>
            <Input
              placeholder="Ex: Manutenção programada"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="min-h-10 text-base"
            />
          </div>

          <Button 
            onClick={handleAddBlockedPeriod}
            className="w-full py-6 text-base font-medium"
            disabled={!startDate || !endDate || !reason || isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                Processando...
              </>
            ) : (
              "Adicionar Período Bloqueado"
            )}
          </Button>

          {isLoadingPeriods ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : blockedPeriods.length > 0 ? (
            <div className="space-y-4">
              <h3 className="text-lg font-medium border-b pb-2">Períodos Bloqueados</h3>
              <div className="space-y-3">
                {blockedPeriods.map((period) => (
                  <div
                    key={period.id}
                    className="flex justify-between items-center border rounded-md p-4 hover:bg-muted/30 transition-colors"
                  >
                    <div>
                      <p className="font-medium text-base">{period.reason}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(period.startDate), "dd/MM/yyyy", { locale: pt })} {period.startTime} - {" "}
                        {format(new Date(period.endDate), "dd/MM/yyyy", { locale: pt })} {period.endTime}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveBlockedPeriod(period.id)}
                      disabled={isLoading}
                      className="hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-5 w-5 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground bg-muted/30 rounded-md">
              Nenhum período bloqueado encontrado
            </div>
          )}

          <div className="bg-muted p-4 rounded-md flex items-start gap-3">
            <Info className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
            <p className="text-sm sm:text-base text-muted-foreground">
              Os períodos bloqueados impedirão que os usuários façam reservas durante esses horários. Um aviso será exibido quando tentarem selecionar datas bloqueadas.
            </p>
          </div>
        </div>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={onClose} className="w-full sm:w-auto py-6 text-base">
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default BlockedPeriodsModal;
