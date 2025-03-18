import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { toast } from "sonner";
import { Loader2, Trash2, CalendarIcon, Clock, Info } from "lucide-react";
import { 
  getBlockedPeriods, 
  addBlockedPeriod, 
  removeBlockedPeriod, 
  BlockedPeriod 
} from "@/utils/blockedPeriodsService";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TimeInput } from "@/components/ui/TimeInput";

const AdminBlockedPeriods = () => {
  const [blockedPeriods, setBlockedPeriods] = useState<BlockedPeriod[]>([]);
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingPeriods, setIsLoadingPeriods] = useState(false);
  const [debug, setDebug] = useState<any>({});

  // Carregar períodos bloqueados quando o componente montar
  useEffect(() => {
    fetchBlockedPeriods();
  }, []);

  const fetchBlockedPeriods = async () => {
    if (!isLoadingPeriods) {
      setIsLoadingPeriods(true);
      try {
        const periods = await getBlockedPeriods();
        
        // Informações de debug
        const debugInfo = periods.map(p => ({
          id: p.id,
          startDate: p.startDate.toISOString(),
          endDate: p.endDate.toISOString(),
          startTime: p.startTime,
          endTime: p.endTime,
          reason: p.reason
        }));
        
        setDebug({ periods: debugInfo });
        setBlockedPeriods(periods);
        toast.success(`${periods.length} períodos bloqueados carregados`);
      } catch (error) {
        console.error("Erro ao carregar períodos bloqueados:", error);
        toast.error("Erro ao carregar períodos bloqueados");
        setDebug({ error });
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

    setIsLoading(true);
    try {
      // Informações de debug
      const debugInfo = {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        startTime,
        endTime,
        reason
      };
      setDebug({ addingPeriod: debugInfo });
      
      const newBlockedPeriod = await addBlockedPeriod({
        startDate,
        endDate,
        startTime,
        endTime,
        reason,
      });
      
      if (newBlockedPeriod) {
        // Mais informações de debug
        setDebug(prev => ({ 
          ...prev, 
          addedPeriod: {
            id: newBlockedPeriod.id,
            startDate: newBlockedPeriod.startDate.toISOString(),
            endDate: newBlockedPeriod.endDate.toISOString(),
            startTime: newBlockedPeriod.startTime,
            endTime: newBlockedPeriod.endTime,
            reason: newBlockedPeriod.reason
          }
        }));
        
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
      console.error("Erro ao adicionar período bloqueado:", error);
      toast.error("Erro ao bloquear período");
      setDebug(prev => ({ ...prev, error }));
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
      console.error("Erro ao remover período bloqueado:", error);
      toast.error("Erro ao desbloquear período");
      setDebug(prev => ({ ...prev, removeError: error }));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Administração de Períodos Bloqueados</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <h2 className="text-xl font-semibold">Adicionar Novo Período Bloqueado</h2>
          
          <div className="space-y-4">
            <div>
              <Label>Data de Início</Label>
              <div className="flex gap-2 items-center">
                <div className="flex-1">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={setStartDate}
                    locale={pt}
                    className="border rounded-md"
                  />
                </div>
                <div className="w-32">
                  <Label>Hora</Label>
                  <TimeInput
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>
              </div>
            </div>
            
            <div>
              <Label>Data de Fim</Label>
              <div className="flex gap-2 items-center">
                <div className="flex-1">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={setEndDate}
                    locale={pt}
                    className="border rounded-md"
                  />
                </div>
                <div className="w-32">
                  <Label>Hora</Label>
                  <TimeInput
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </div>
              </div>
            </div>
            
            <div>
              <Label>Motivo do Bloqueio</Label>
              <Input
                placeholder="Ex: Manutenção programada"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
            
            <Button 
              onClick={handleAddBlockedPeriod}
              className="w-full"
              disabled={!startDate || !endDate || !reason || isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Processando...
                </>
              ) : (
                "Adicionar Período Bloqueado"
              )}
            </Button>
          </div>
        </div>
        
        <div className="space-y-6">
          <h2 className="text-xl font-semibold">Períodos Bloqueados Atuais</h2>
          
          {isLoadingPeriods ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : blockedPeriods.length > 0 ? (
            <div className="space-y-4">
              {blockedPeriods.map((period) => (
                <div
                  key={period.id}
                  className="border rounded-md p-4 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex justify-between">
                    <div>
                      <h3 className="font-medium">{period.reason}</h3>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <div className="flex items-center gap-1">
                          <CalendarIcon className="h-3 w-3" />
                          <span>Início: {format(new Date(period.startDate), "dd/MM/yyyy", { locale: pt })} às {period.startTime}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <CalendarIcon className="h-3 w-3" />
                          <span>Fim: {format(new Date(period.endDate), "dd/MM/yyyy", { locale: pt })} às {period.endTime}</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          ID: {period.id}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleRemoveBlockedPeriod(period.id)}
                      disabled={isLoading}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-muted/30 rounded-md">
              <p className="text-muted-foreground">Nenhum período bloqueado encontrado</p>
            </div>
          )}
        </div>
      </div>
      
      <div className="mt-8 p-4 border rounded-md bg-muted/10">
        <h3 className="font-medium mb-2 flex items-center gap-2">
          <Info className="h-4 w-4" />
          Informações de Debug
        </h3>
        <pre className="text-xs overflow-auto p-2 bg-muted rounded-md max-h-60">
          {JSON.stringify(debug, null, 2)}
        </pre>
      </div>
    </div>
  );
};

export default AdminBlockedPeriods; 