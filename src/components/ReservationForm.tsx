import { useState, useEffect, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Car, Check, Clock, MapPin, DollarSign, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { calculateParkingPrice, getCurrentPrices, fetchPrices, SpotType, WashType } from "@/utils/parkingCalculator";
import { ReservationConfirmationModal } from "./ReservationConfirmationModal";
import BlockedPeriodWarningModal from "./BlockedPeriodWarningModal";
import { isDateBlocked, BlockedPeriod, getBlockedPeriods } from "@/utils/blockedPeriodsService";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";
import { TimeInput } from "@/components/ui/TimeInput";
import { toBrasiliaTime, combineDateAndTime } from "@/utils/timezone";

interface Vehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  color: string;
}

interface SpotOption {
  id: SpotType;
  title: string;
  price: number;
}

const ReservationForm = () => {
  // IDs para botões de ação
  const BTN_CONTINUE_ID = "btn_continue_reservation";
  const BTN_BACK_ID = "btn_back_reservation";
  const BTN_FINALIZE_ID = "btn_finalize_reservation";
  const BTN_ADD_VEHICLE_ID = "btn_add_vehicle";

  // IDs para botões de seleção
  const BTN_SPOT_PREFIX = "btn_spot_";
  const BTN_WASH_PREFIX = "btn_wash_";

  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");
  const [selectedSpot, setSelectedSpot] = useState<SpotType>();
  const [selectedWash, setSelectedWash] = useState<WashType>('none');
  const [vehicles, setVehicles] = useState<Vehicle[]>([{ id: uuidv4(), plate: '', brand: '', model: '', color: '' }]);
  const [userName, setUserName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [step, setStep] = useState(1);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [showBlockedPeriodWarning, setShowBlockedPeriodWarning] = useState(false);
  const [blockedPeriodDetails, setBlockedPeriodDetails] = useState<BlockedPeriod | null>(null);
  const [isLoadingPeriods, setIsLoadingPeriods] = useState(false);
  const [spotOptions, setSpotOptions] = useState<SpotOption[]>([
    { id: 'galpao', title: 'Galpão', price: 35 },
    { id: 'coberta', title: 'Coberta', price: 26.90 },
    { id: 'descoberta', title: 'Descoberta', price: 20 }
  ]);

  // Fetch the current prices when component mounts
  useEffect(() => {
    const loadPrices = async () => {
      try {
        console.log('Carregando preços no ReservationForm...');
        await fetchPrices();
        const currentPrices = getCurrentPrices();

        setSpotOptions([
          { id: 'galpao', title: 'Galpão', price: currentPrices.galpao.daily },
          { id: 'coberta', title: 'Coberta', price: currentPrices.coberta.daily },
          { id: 'descoberta', title: 'Descoberta', price: currentPrices.descoberta.daily }
        ]);
        console.log('Preços carregados com sucesso:', currentPrices);
      } catch (error) {
        console.error('Erro ao carregar preços:', error);
        // Manter os preços padrão em caso de erro
      }
    };

    loadPrices();
  }, []);

  // Pré-carregar períodos bloqueados quando o componente montar
  useEffect(() => {
    const preloadBlockedPeriods = async () => {
      if (!isLoadingPeriods) {
        setIsLoadingPeriods(true);
        try {
          console.log('Pré-carregando períodos bloqueados...');
          const periods = await getBlockedPeriods();
          console.log(`${periods.length} períodos bloqueados pré-carregados com sucesso`);
        } catch (error) {
          console.error("Erro ao pré-carregar períodos bloqueados:", error);
        } finally {
          setIsLoadingPeriods(false);
        }
      }
    };

    preloadBlockedPeriods();
  }, []);

  // Calcular o preço usando useMemo para evitar recálculos desnecessários
  const price = useMemo(() => {
    if (!startDate || !endDate || !selectedSpot || !endTime) return null;

    try {
      // Usar funções de timezone para garantir horário correto de Brasília
      const startDateTime = combineDateAndTime(startDate, startTime);
      const endDateTime = combineDateAndTime(endDate, endTime);

      if (endDateTime <= startDateTime) {
        console.error('A data final deve ser posterior à data inicial');
        return null;
      }

      const washTypeForCalculation = selectedWash === 'none' ? undefined : selectedWash;
      const calculatedPrice = calculateParkingPrice(startDateTime, endDateTime, selectedSpot, washTypeForCalculation);
      console.log('Preço calculado:', calculatedPrice);
      return calculatedPrice;
    } catch (error) {
      console.error('Erro ao calcular preço:', error);
      return null;
    }
  }, [startDate, endDate, startTime, endTime, selectedSpot, selectedWash]);

  const addVehicle = () => {
    setVehicles([
      ...vehicles,
      { id: Date.now().toString(), plate: '', brand: '', model: '', color: '' }
    ]);
  };

  const removeVehicle = (id: string) => {
    if (vehicles.length > 1) {
      setVehicles(vehicles.filter(vehicle => vehicle.id !== id));
    }
  };

  const updateVehicle = (id: string, field: keyof Omit<Vehicle, 'id'>, value: string) => {
    setVehicles(
      vehicles.map(vehicle =>
        vehicle.id === id ? { ...vehicle, [field]: value } : vehicle
      )
    );
  };

  // Função para formatar apenas números no telefone
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Remove qualquer caractere que não seja número
    const numbersOnly = value.replace(/\D/g, '');

    // Limita o tamanho para não ultrapassar 11 dígitos (considerando DDD)
    if (numbersOnly.length <= 11) {
      setPhone(numbersOnly);
    }
  };

  // Formata o telefone para exibição
  const formatPhoneForDisplay = (phone: string) => {
    if (!phone) return '';

    // Format: (XX) XXXXX-XXXX ou (XX) XXXX-XXXX
    if (phone.length === 11) {
      // Celular: (XX) XXXXX-XXXX
      return `(${phone.substring(0, 2)}) ${phone.substring(2, 7)}-${phone.substring(7)}`;
    } else if (phone.length === 10) {
      // Fixo: (XX) XXXX-XXXX
      return `(${phone.substring(0, 2)}) ${phone.substring(2, 6)}-${phone.substring(6)}`;
    }

    return phone;
  };

  const validateForm = () => {
    if (!userName) {
      toast.error("Por favor, informe seu nome");
      return false;
    }

    if (!email) {
      toast.error("Por favor, informe seu email");
      return false;
    }

    if (!phone) {
      toast.error("Por favor, informe seu telefone");
      return false;
    }

    if (!/^\d+$/.test(phone)) {
      toast.error("O telefone deve conter apenas números");
      return false;
    }

    if (phone.length < 10 || phone.length > 11) {
      toast.error("O telefone deve ter 10 ou 11 números (incluindo DDD)");
      return false;
    }

    const hasValidVehicle = vehicles.some(
      v => v.plate && v.brand && v.model && v.color
    );

    if (!hasValidVehicle) {
      toast.error("Por favor, preencha os dados de pelo menos um veículo");
      return false;
    }

    return true;
  };

  const handleStartDateChange = async (date: Date | undefined) => {
    if (date) {
      const isBlocked = await checkDateBlocked(date, startTime);
      if (!isBlocked) {
        setStartDate(date);
      }
    }
  };

  const handleEndDateChange = async (date: Date | undefined) => {
    if (date) {
      // Não verifica bloqueio para data de saída
      setEndDate(date);
    }
  };

  const handleStartTimeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = e.target.value;
    const isBlocked = await checkDateBlocked(startDate, newTime);
    if (!isBlocked) {
      setStartTime(newTime);
    }
  };

  const handleEndTimeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = e.target.value;
    // Não verifica bloqueio para hora de saída
    setEndTime(newTime);
  };

  // Função para verificar se uma data está bloqueada (somente para data/hora de entrada)
  const checkDateBlocked = async (date: Date | undefined, time: string): Promise<boolean> => {
    if (!date) return false;

    try {
      // Verificar se a data é válida
      if (isNaN(date.getTime())) {
        console.error('Data inválida detectada:', date);
        return false;
      }

      // Verificar formato do time
      if (!time || !time.includes(':')) {
        console.warn('Formato de hora inválido:', time);
        time = '00:00'; // Usar valor padrão
      }

      console.log('Verificando se a data está bloqueada:', {
        data: date.toLocaleDateString('pt-BR'),
        hora: time
      });

      const blockedPeriod = await isDateBlocked(date, time);
      if (blockedPeriod) {
        console.log('Data bloqueada encontrada:', {
          id: blockedPeriod.id,
          motivo: blockedPeriod.reason,
          dataInicio: blockedPeriod.startDate instanceof Date ? blockedPeriod.startDate.toLocaleDateString('pt-BR') : 'Data inválida',
          dataFim: blockedPeriod.endDate instanceof Date ? blockedPeriod.endDate.toLocaleDateString('pt-BR') : 'Data inválida'
        });

        setBlockedPeriodDetails(blockedPeriod);
        setShowBlockedPeriodWarning(true);
        return true;
      }

      console.log('Data não está bloqueada');
      return false;
    } catch (error) {
      console.error('Erro ao verificar bloqueio de data:', error);
      // Em caso de erro, permitimos o uso da data para não bloquear o usuário
      return false;
    }
  };

  const handleFinishReservation = () => {
    if (!validateForm()) return;
    if (!price) return;

    const reservationData = {
      id: uuidv4(),
      nome: userName,
      email,
      telefone: phone,
      data_entrada: startDate!,
      hora_entrada: startTime,
      data_saida: endDate!,
      hora_saida: endTime,
      tipo_vaga: selectedSpot!,
      servicos_opcionais: selectedWash === 'complete' ? 'Completa' : selectedWash === 'external' ? 'Externa' : undefined,
      veiculos: vehicles.filter(v => v.plate && v.brand && v.model && v.color).map(v => ({
        id: v.id,
        placa: v.plate,
        marca: v.brand,
        modelo: v.model,
        cor: v.color
      })),
      valor_total: price.totalPrice
    };

    setShowConfirmationModal(true);
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold text-aeropark-primary mb-2">AeroPark Confins</h1>
        <p className="text-aeropark-text-light">Estacionamento seguro e conveniente</p>
      </div>

      <div className="space-y-8">
        {step === 1 && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-aeropark-text">Para quando é a reserva?</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <div>
                  <Label>Data e Hora de Entrada</Label>
                  <div className="flex gap-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <div
                          className={cn(
                            "flex-1 flex items-center h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background cursor-pointer",
                            !startDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {startDate ? format(startDate, "PPP", { locale: pt }) : <span>Selecione a data</span>}
                        </div>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={startDate}
                          onSelect={handleStartDateChange}
                          initialFocus
                          locale={pt}
                          className="pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                    <TimeInput
                      value={startTime}
                      onChange={handleStartTimeChange}
                      className="w-32"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <Label>Data e Hora de Saída</Label>
                  <div className="flex gap-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <div
                          className={cn(
                            "flex-1 flex items-center h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background cursor-pointer",
                            !endDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {endDate ? format(endDate, "PPP", { locale: pt }) : <span>Selecione a data</span>}
                        </div>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={endDate}
                          onSelect={handleEndDateChange}
                          initialFocus
                          locale={pt}
                          className="pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                    <TimeInput
                      value={endTime}
                      onChange={handleEndTimeChange}
                      className="w-32"
                      required
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-2xl font-semibold text-aeropark-text">Tipo de vaga</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {spotOptions.map((spot) => (
                  <Card
                    key={spot.id}
                    id={`${BTN_SPOT_PREFIX}${spot.id}`}
                    className={cn(
                      "p-6 cursor-pointer transition-all",
                      selectedSpot === spot.id
                        ? "border-aeropark-primary bg-aeropark-primary/5"
                        : "hover:border-aeropark-primary/50"
                    )}
                    onClick={() => setSelectedSpot(spot.id)}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <Car className="h-6 w-6 text-aeropark-primary" />
                      {selectedSpot === spot.id && (
                        <Check className="h-5 w-5 text-aeropark-primary" />
                      )}
                    </div>
                    <h3 className="font-semibold text-lg mb-2">{spot.title}</h3>
                    <p className="text-2xl font-bold text-aeropark-primary">
                      R$ {spot.price.toFixed(2).replace('.', ',')}
                      <span className="text-sm font-normal text-aeropark-text-light">/dia</span>
                    </p>
                  </Card>
                ))}
              </div>
            </div>

            <Button
              className="w-full bg-aeropark-primary hover:bg-aeropark-primary/90"
              size="lg"
              id={BTN_CONTINUE_ID}
              onClick={() => {
                if (!endTime) {
                  toast.error("Por favor, informe a hora de saída para continuar");
                  return;
                }
                setStep(2);
              }}
              disabled={!startDate || !endDate || !selectedSpot || !startTime || !endTime}
            >
              Continuar
            </Button>
          </div>
        )}

        {step === 2 && price && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <h2 className="text-2xl font-semibold text-aeropark-text">Dados pessoais</h2>
                <div className="space-y-4">
                  <div>
                    <Label>Nome Completo</Label>
                    <Input
                      placeholder="Digite seu nome completo"
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label>Email</Label>
                    <Input
                      type="email"
                      placeholder="Digite seu email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label>Telefone</Label>
                    <Input
                      placeholder="Digite apenas números (com DDD)"
                      value={phone}
                      onChange={handlePhoneChange}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      required
                      maxLength={11}
                      minLength={10}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      {phone ? `Telefone formatado: ${formatPhoneForDisplay(phone)}` : 'Formato: DDD + número (apenas números)'}
                    </p>
                  </div>
                </div>

                <h2 className="text-2xl font-semibold text-aeropark-text flex items-center justify-between">
                  <span>Dados do veículo</span>
                  {vehicles.length < 3 && (
                    <Button
                      variant="outline"
                      className="text-aeropark-primary border-aeropark-primary hover:bg-aeropark-primary/10"
                      id={BTN_ADD_VEHICLE_ID}
                      onClick={addVehicle}
                    >
                      <Plus className="mr-2 h-4 w-4" /> Adicionar veículo
                    </Button>
                  )}
                </h2>

                <div className="space-y-6">
                  {vehicles.map((vehicle, index) => (
                    <div key={vehicle.id} className="border p-4 rounded-lg space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="font-medium">Veículo {index + 1}</h3>
                        {vehicles.length > 1 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeVehicle(vehicle.id)}
                            className="text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <div>
                        <Label>Placa</Label>
                        <Input
                          placeholder="Digite a placa do veículo"
                          value={vehicle.plate}
                          onChange={(e) => updateVehicle(vehicle.id, 'plate', e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Marca</Label>
                          <Input
                            placeholder="Digite a marca"
                            value={vehicle.brand}
                            onChange={(e) => updateVehicle(vehicle.id, 'brand', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Modelo</Label>
                          <Input
                            placeholder="Digite o modelo"
                            value={vehicle.model}
                            onChange={(e) => updateVehicle(vehicle.id, 'model', e.target.value)}
                          />
                        </div>
                      </div>
                      <div>
                        <Label>Cor</Label>
                        <Input
                          placeholder="Digite a cor do veículo"
                          value={vehicle.color}
                          onChange={(e) => updateVehicle(vehicle.id, 'color', e.target.value)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Card className="p-6 bg-gradient-to-br from-white to-aeropark-secondary border-aeropark-primary/20">
                  <h2 className="text-xl font-semibold mb-6 text-aeropark-text flex items-center border-b pb-4">
                    <DollarSign className="mr-2 h-5 w-5 text-aeropark-primary" />
                    Resumo da reserva
                  </h2>

                  <div className="space-y-5">
                    <div className="flex items-start gap-3">
                      <CalendarIcon className="h-5 w-5 text-aeropark-primary shrink-0 mt-0.5" />
                      <div className="space-y-1 flex-1">
                        <p className="text-sm text-aeropark-text-light">Período</p>
                        <div className="flex justify-between">
                          <p className="font-medium">{price.days} dias + {Math.round(price.extraHours)} horas</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Clock className="h-5 w-5 text-aeropark-primary shrink-0 mt-0.5" />
                      <div className="space-y-1 flex-1">
                        <p className="text-sm text-aeropark-text-light">Datas</p>
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <p>Entrada:</p>
                            <p className="font-medium">
                              {startDate ? format(startDate, "dd/MM/yyyy", { locale: pt }) : ""} às {startTime}
                            </p>
                          </div>
                          <div className="flex justify-between">
                            <p>Saída:</p>
                            <p className="font-medium">
                              {endDate ? format(endDate, "dd/MM/yyyy", { locale: pt }) : ""} às {endTime}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <MapPin className="h-5 w-5 text-aeropark-primary shrink-0 mt-0.5" />
                      <div className="space-y-1 flex-1">
                        <p className="text-sm text-aeropark-text-light">Tipo de vaga</p>
                        <div className="flex justify-between">
                          <p className="font-medium">
                            {spotOptions.find(spot => spot.id === selectedSpot)?.title}
                          </p>
                          <p className="font-medium">
                            R$ {price.basePrice.toFixed(2).replace('.', ',')}
                          </p>
                        </div>
                      </div>
                    </div>

                    {selectedWash && (
                      <div className="flex items-start gap-3">
                        <Car className="h-5 w-5 text-aeropark-primary shrink-0 mt-0.5" />
                        <div className="space-y-1 flex-1">
                          <p className="text-sm text-aeropark-text-light">Lavagem</p>
                          <div className="flex justify-between">
                            <p className="font-medium">
                              {selectedWash === 'complete' ? 'Completa' : 'Externa'}
                            </p>
                            <p className="font-medium">
                              R$ {price.washPrice.toFixed(2).replace('.', ',')}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-start gap-3">
                      <MapPin className="h-5 w-5 text-aeropark-primary shrink-0 mt-0.5" />
                      <div className="space-y-1 flex-1">
                        <p className="text-sm text-aeropark-text-light">Contato</p>
                        <div className="space-y-1">
                          <div className="flex justify-between">
                            <p>Nome:</p>
                            <p className="font-medium">{userName}</p>
                          </div>
                          <div className="flex justify-between">
                            <p>Telefone:</p>
                            <p className="font-medium">{formatPhoneForDisplay(phone)}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-aeropark-border">
                      <div className="flex justify-between text-lg font-bold">
                        <span>Total</span>
                        <span className="text-aeropark-primary">
                          R$ {price.totalPrice.toFixed(2).replace('.', ',')}
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>

                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-4">Serviços adicionais</h3>
                  <div className="space-y-3">
                    <Card
                      className={cn(
                        "p-4 cursor-pointer transition-all",
                        selectedWash === 'complete'
                          ? "border-aeropark-primary bg-aeropark-primary/5"
                          : "hover:border-aeropark-primary/50"
                      )}
                      id={`${BTN_WASH_PREFIX}complete`}
                      onClick={() => setSelectedWash(selectedWash === 'complete' ? undefined : 'complete')}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <h4 className="font-medium">Lavagem Completa</h4>
                          <p className="text-sm text-aeropark-text-light">Interior e exterior</p>
                        </div>
                        <span className="font-semibold">R$ 60</span>
                      </div>
                    </Card>
                    <Card
                      className={cn(
                        "p-4 cursor-pointer transition-all",
                        selectedWash === 'external'
                          ? "border-aeropark-primary bg-aeropark-primary/5"
                          : "hover:border-aeropark-primary/50"
                      )}
                      id={`${BTN_WASH_PREFIX}external`}
                      onClick={() => setSelectedWash(selectedWash === 'external' ? undefined : 'external')}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <h4 className="font-medium">Lavagem Externa</h4>
                          <p className="text-sm text-aeropark-text-light">Apenas exterior</p>
                        </div>
                        <span className="font-semibold">R$ 30</span>
                      </div>
                    </Card>
                    <Card
                      className={cn(
                        "p-4 cursor-pointer transition-all",
                        selectedWash === 'none'
                          ? "border-aeropark-primary bg-aeropark-primary/5"
                          : "hover:border-aeropark-primary/50"
                      )}
                      id={`${BTN_WASH_PREFIX}none`}
                      onClick={() => setSelectedWash(selectedWash === 'none' ? undefined : 'none')}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <h4 className="font-medium">Sem lavagem</h4>
                          <p className="text-sm text-aeropark-text-light">Apenas estacionamento</p>
                        </div>
                        <span className="font-semibold">R$ 0</span>
                      </div>
                    </Card>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <Button
                variant="outline"
                className="flex-1"
                id={BTN_BACK_ID}
                onClick={() => setStep(1)}
              >
                Voltar
              </Button>
              <Button
                className="flex-1 bg-aeropark-primary hover:bg-aeropark-primary/90"
                size="lg"
                id={BTN_FINALIZE_ID}
                onClick={handleFinishReservation}
              >
                Finalizar Reserva
              </Button>
            </div>
          </div>
        )}
      </div>

      {showBlockedPeriodWarning && blockedPeriodDetails && (
        <BlockedPeriodWarningModal
          isOpen={showBlockedPeriodWarning}
          onClose={() => setShowBlockedPeriodWarning(false)}
          blockedPeriod={blockedPeriodDetails}
        />
      )}

      {showConfirmationModal && price && (
        <ReservationConfirmationModal
          isOpen={showConfirmationModal}
          onClose={() => setShowConfirmationModal(false)}
          reservationData={{
            nome: userName,
            email,
            telefone: phone,
            data_entrada: startDate!,
            hora_entrada: startTime,
            data_saida: endDate!,
            hora_saida: endTime,
            tipo_vaga: selectedSpot!,
            servicos_opcionais: selectedWash === 'complete' ? 'Completa' : selectedWash === 'external' ? 'Externa' : undefined,
            veiculos: vehicles.filter(v => v.plate && v.brand && v.model && v.color).map(v => ({
              id: v.id,
              placa: v.plate,
              marca: v.brand,
              modelo: v.model,
              cor: v.color
            })),
            valor_total: price.totalPrice
          }}
        />
      )}
    </div>
  );
};

export default ReservationForm;
