import { useState, useEffect, useMemo } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  CalendarIcon, Check, Clock, MapPin, Plus, Trash2,
  ChevronRight, ArrowLeft, Sparkles, Building2, Umbrella, CloudSun,
  Droplets, Star, User, Mail, Phone, CreditCard
} from "lucide-react";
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
import { combineDateAndTime } from "@/utils/timezone";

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
  subtitle: string;
  price: number;
  icon: React.ElementType;
  badge?: string;
}

// ── Section heading ────────────────────────────────────────────────────────
const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-3 mb-5">
    <div
      className="w-1 h-5 rounded-full flex-shrink-0"
      style={{ background: 'linear-gradient(180deg, #EC692F 0%, rgba(236,105,47,0.3) 100%)' }}
    />
    <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
      {children}
    </h2>
  </div>
);

// ── Field label ────────────────────────────────────────────────────────────
const FieldLabel = ({ children }: { children: React.ReactNode }) => (
  <label
    className="block text-xs font-medium mb-1.5 uppercase tracking-wider"
    style={{ color: 'var(--text-muted)' }}
  >
    {children}
  </label>
);

// ── Styled text input ──────────────────────────────────────────────────────
const inputStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-input)',
  border: '1px solid var(--border-default)',
  color: 'var(--text-primary)',
};

const inputFocus = (e: React.FocusEvent<HTMLInputElement>) => {
  e.currentTarget.style.borderColor = 'rgba(236,105,47,0.5)';
  e.currentTarget.style.boxShadow = 'var(--glow-accent)';
};
const inputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
  e.currentTarget.style.borderColor = 'var(--border-default)';
  e.currentTarget.style.boxShadow = 'none';
};

// ── Card style (shared) ────────────────────────────────────────────────────
const cardStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-card)',
  border: '1px solid var(--border-default)',
  borderRadius: '1.25rem',
  boxShadow: 'var(--shadow-card)',
};

// ─── Main component ────────────────────────────────────────────────────────
const ReservationForm = () => {
  const BTN_CONTINUE_ID = "btn_continue_reservation";
  const BTN_BACK_ID = "btn_back_reservation";
  const BTN_FINALIZE_ID = "btn_finalize_reservation";
  const BTN_ADD_VEHICLE_ID = "btn_add_vehicle";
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
    { id: 'galpao',     title: 'Galpão',     subtitle: 'Coberto e fechado',  price: 35,    icon: Building2, badge: 'Premium' },
    { id: 'coberta',    title: 'Coberta',    subtitle: 'Área coberta',       price: 26.90, icon: Umbrella },
    { id: 'descoberta', title: 'Descoberta', subtitle: 'Área ao ar livre',   price: 20,    icon: CloudSun },
  ]);

  useEffect(() => {
    const loadPrices = async () => {
      try {
        await fetchPrices();
        const p = getCurrentPrices();
        setSpotOptions([
          { id: 'galpao',     title: 'Galpão',     subtitle: 'Coberto e fechado',  price: p.galpao.daily,     icon: Building2, badge: 'Premium' },
          { id: 'coberta',    title: 'Coberta',    subtitle: 'Área coberta',       price: p.coberta.daily,    icon: Umbrella },
          { id: 'descoberta', title: 'Descoberta', subtitle: 'Área ao ar livre',   price: p.descoberta.daily, icon: CloudSun },
        ]);
      } catch { /* manter preços padrão */ }
    };
    loadPrices();
  }, []);

  useEffect(() => {
    const preload = async () => {
      if (!isLoadingPeriods) {
        setIsLoadingPeriods(true);
        try { await getBlockedPeriods(); }
        catch { /* silencioso */ }
        finally { setIsLoadingPeriods(false); }
      }
    };
    preload();
  }, []);

  const price = useMemo(() => {
    if (!startDate || !endDate || !selectedSpot || !endTime) return null;
    try {
      const s = combineDateAndTime(startDate, startTime);
      const e = combineDateAndTime(endDate, endTime);
      if (e <= s) return null;
      return calculateParkingPrice(s, e, selectedSpot, selectedWash === 'none' ? undefined : selectedWash);
    } catch { return null; }
  }, [startDate, endDate, startTime, endTime, selectedSpot, selectedWash]);

  const addVehicle = () =>
    setVehicles(v => [...v, { id: Date.now().toString(), plate: '', brand: '', model: '', color: '' }]);

  const removeVehicle = (id: string) =>
    setVehicles(v => v.length > 1 ? v.filter(x => x.id !== id) : v);

  const updateVehicle = (id: string, field: keyof Omit<Vehicle, 'id'>, value: string) =>
    setVehicles(v => v.map(x => x.id === id ? { ...x, [field]: value } : x));

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const n = e.target.value.replace(/\D/g, '');
    if (n.length <= 11) setPhone(n);
  };

  const formatPhone = (p: string) => {
    if (!p) return '';
    if (p.length === 11) return `(${p.slice(0,2)}) ${p.slice(2,7)}-${p.slice(7)}`;
    if (p.length === 10) return `(${p.slice(0,2)}) ${p.slice(2,6)}-${p.slice(6)}`;
    return p;
  };

  const validateForm = () => {
    if (!userName) { toast.error("Por favor, informe seu nome"); return false; }
    if (!email)    { toast.error("Por favor, informe seu email"); return false; }
    if (!phone)    { toast.error("Por favor, informe seu telefone"); return false; }
    if (!/^\d+$/.test(phone)) { toast.error("O telefone deve conter apenas números"); return false; }
    if (phone.length < 10 || phone.length > 11) { toast.error("O telefone deve ter 10 ou 11 números (incluindo DDD)"); return false; }
    if (!vehicles.some(v => v.plate && v.brand && v.model && v.color)) {
      toast.error("Por favor, preencha os dados de pelo menos um veículo"); return false;
    }
    return true;
  };

  const checkDateBlocked = async (date: Date | undefined, time: string): Promise<boolean> => {
    if (!date || isNaN(date.getTime())) return false;
    try {
      const t = (!time || !time.includes(':')) ? '00:00' : time;
      const blocked = await isDateBlocked(date, t);
      if (blocked) { setBlockedPeriodDetails(blocked); setShowBlockedPeriodWarning(true); return true; }
      return false;
    } catch { return false; }
  };

  const handleStartDateChange  = async (d?: Date) => { if (d && !await checkDateBlocked(d, startTime)) setStartDate(d); };
  const handleEndDateChange    = async (d?: Date) => { if (d) setEndDate(d); };
  const handleStartTimeChange  = async (e: React.ChangeEvent<HTMLInputElement>) => { const val = e.target.value; if (!await checkDateBlocked(startDate, val)) setStartTime(val); };
  const handleEndTimeChange    = (e: React.ChangeEvent<HTMLInputElement>) => setEndTime(e.target.value);

  const handleFinishReservation = () => {
    if (!validateForm() || !price) return;
    setShowConfirmationModal(true);
  };

  // ── Date picker trigger ──────────────────────────────────────────────────
  const DateTrigger = ({ date, placeholder }: { date?: Date; placeholder: string }) => (
    <div
      className="flex-1 flex items-center h-12 rounded-xl px-4 text-sm cursor-pointer transition-all duration-200"
      style={{ ...inputStyle, color: date ? 'var(--text-primary)' : 'var(--text-placeholder)' }}
    >
      <CalendarIcon className="mr-2.5 h-4 w-4 flex-shrink-0" style={{ color: '#EC692F' }} />
      {date ? format(date, "dd 'de' MMMM", { locale: pt }) : <span>{placeholder}</span>}
    </div>
  );

  const isStep1Disabled = !startDate || !endDate || !selectedSpot || !startTime || !endTime;

  return (
    <div className="space-y-5">

      {/* Step progress ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-center gap-2 py-1 animate-float-up">
        {[
          { n: 1, label: 'Datas & Vaga' },
          { n: 2, label: 'Dados & Confirmação' },
        ].map(({ n, label }, i) => (
          <div key={n} className="flex items-center gap-2">
            {i > 0 && (
              <div
                className="w-10 h-px transition-all duration-500"
                style={{ backgroundColor: step > 1 ? 'rgba(236,105,47,0.4)' : 'var(--border-default)' }}
              />
            )}
            <div className="flex items-center gap-2">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300"
                style={
                  step === n
                    ? { background: 'linear-gradient(135deg,#EC692F,#ff8c5a)', color:'#fff', boxShadow:'0 0 14px rgba(236,105,47,0.4)' }
                    : step > n
                    ? { backgroundColor:'var(--accent-bg)', color:'#EC692F', border:'1px solid var(--accent-border)' }
                    : { backgroundColor:'var(--bg-muted)', color:'var(--text-muted)', border:'1px solid var(--border-default)' }
                }
              >
                {step > n ? <Check className="h-3.5 w-3.5" /> : n}
              </div>
              <span
                className="text-xs font-medium hidden sm:block"
                style={{ color: step === n ? 'var(--text-primary)' : 'var(--text-muted)' }}
              >
                {label}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* ── STEP 1 ───────────────────────────────────────────────────────── */}
      {step === 1 && (
        <div className="space-y-4 animate-float-up">

          {/* Datas */}
          <div style={cardStyle} className="p-5 sm:p-6">
            <SectionLabel>Quando é a sua viagem?</SectionLabel>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Entrada */}
              <div className="space-y-2">
                <FieldLabel>Data de entrada</FieldLabel>
                <div className="flex gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <div className="flex-1 cursor-pointer">
                        <DateTrigger date={startDate} placeholder="Selecione a data" />
                      </div>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-auto p-0"
                      style={{ backgroundColor:'var(--bg-card)', border:'1px solid var(--border-default)', borderRadius:'1rem', boxShadow:'var(--shadow-card-hover)' }}
                    >
                      <Calendar mode="single" selected={startDate} onSelect={handleStartDateChange} initialFocus locale={pt} className="pointer-events-auto" />
                    </PopoverContent>
                  </Popover>
                  <div style={{ width: '118px' }}>
                    <TimeInput
                      value={startTime}
                      onChange={handleStartTimeChange}
                    />
                  </div>
                </div>
                {startDate && startTime && (
                  <p className="text-xs flex items-center gap-1.5" style={{ color: '#16a34a' }}>
                    <Check className="h-3 w-3" />
                    {format(startDate, "EEEE, dd/MM/yyyy", { locale: pt })} às {startTime}
                  </p>
                )}
              </div>

              {/* Saída */}
              <div className="space-y-2">
                <FieldLabel>Data de saída</FieldLabel>
                <div className="flex gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <div className="flex-1 cursor-pointer">
                        <DateTrigger date={endDate} placeholder="Selecione a data" />
                      </div>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-auto p-0"
                      style={{ backgroundColor:'var(--bg-card)', border:'1px solid var(--border-default)', borderRadius:'1rem', boxShadow:'var(--shadow-card-hover)' }}
                    >
                      <Calendar mode="single" selected={endDate} onSelect={handleEndDateChange} initialFocus locale={pt} className="pointer-events-auto" />
                    </PopoverContent>
                  </Popover>
                  <div style={{ width: '118px' }}>
                    <TimeInput
                      value={endTime}
                      onChange={handleEndTimeChange}
                      required
                    />
                  </div>
                </div>
                {endDate && endTime && (
                  <p className="text-xs flex items-center gap-1.5" style={{ color: '#16a34a' }}>
                    <Check className="h-3 w-3" />
                    {format(endDate, "EEEE, dd/MM/yyyy", { locale: pt })} às {endTime}
                  </p>
                )}
              </div>
            </div>

            {/* Duração */}
            {price && (
              <div
                className="mt-4 px-4 py-3 rounded-xl flex items-center justify-between animate-scale-in"
                style={{ backgroundColor:'var(--accent-bg)', border:'1px solid var(--accent-border)' }}
              >
                <span className="flex items-center gap-2 text-sm" style={{ color:'var(--text-secondary)' }}>
                  <Clock className="h-4 w-4" style={{ color:'#EC692F' }} />
                  Duração da estadia
                </span>
                <span className="text-sm font-semibold" style={{ color:'#EC692F' }}>
                  {price.days} dias{Math.round(price.extraHours) > 0 ? ` + ${Math.round(price.extraHours)}h` : ''}
                </span>
              </div>
            )}
          </div>

          {/* Tipo de vaga */}
          <div style={cardStyle} className="p-5 sm:p-6">
            <SectionLabel>Tipo de vaga</SectionLabel>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {spotOptions.map(spot => {
                const Icon = spot.icon;
                const sel = selectedSpot === spot.id;
                return (
                  <div
                    key={spot.id}
                    id={`${BTN_SPOT_PREFIX}${spot.id}`}
                    onClick={() => setSelectedSpot(spot.id)}
                    className="relative cursor-pointer rounded-2xl p-5 transition-all duration-250"
                    style={{
                      backgroundColor: sel ? 'var(--accent-bg)' : 'var(--bg-muted)',
                      border: sel ? '1.5px solid rgba(236,105,47,0.5)' : '1.5px solid transparent',
                      boxShadow: sel ? '0 0 0 1px rgba(236,105,47,0.15), 0 4px 20px rgba(236,105,47,0.1)' : 'none',
                      transform: sel ? 'translateY(-2px)' : 'translateY(0)',
                    }}
                  >
                    {spot.badge && (
                      <div
                        className="absolute top-3 right-3 text-xs font-bold px-2 py-0.5 rounded-full"
                        style={{ backgroundColor:'var(--accent-bg)', color:'#EC692F', border:'1px solid var(--accent-border)' }}
                      >
                        {spot.badge}
                      </div>
                    )}

                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                      style={{ backgroundColor: sel ? 'rgba(236,105,47,0.15)' : 'var(--bg-card)' }}
                    >
                      <Icon className="h-5 w-5" style={{ color: sel ? '#EC692F' : 'var(--text-muted)' }} />
                    </div>

                    <div className="flex items-center gap-1.5 mb-0.5">
                      <h3 className="font-semibold text-sm" style={{ color:'var(--text-primary)' }}>{spot.title}</h3>
                      {sel && <Check className="h-3.5 w-3.5" style={{ color:'#EC692F' }} />}
                    </div>
                    <p className="text-xs mb-3" style={{ color:'var(--text-muted)' }}>{spot.subtitle}</p>

                    <div>
                      <span
                        className="text-xl font-bold"
                        style={sel ? {
                          background: 'linear-gradient(135deg,#EC692F,#ff8c5a)',
                          WebkitBackgroundClip:'text',
                          WebkitTextFillColor:'transparent',
                          backgroundClip:'text',
                        } : { color:'var(--text-primary)' }}
                      >
                        R$ {spot.price.toFixed(2).replace('.', ',')}
                      </span>
                      <span className="text-xs ml-1" style={{ color:'var(--text-muted)' }}>/dia</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Botão continuar */}
          <button
            id={BTN_CONTINUE_ID}
            onClick={() => {
              if (!endTime) { toast.error("Por favor, informe a hora de saída para continuar"); return; }
              setStep(2);
            }}
            disabled={isStep1Disabled}
            className="w-full py-4 rounded-2xl font-semibold text-base flex items-center justify-center gap-2 transition-all duration-300 btn-shimmer"
            style={{
              background: isStep1Disabled ? 'var(--bg-muted)' : 'linear-gradient(135deg,#EC692F 0%,#ff8c5a 100%)',
              color: isStep1Disabled ? 'var(--text-muted)' : '#fff',
              border: isStep1Disabled ? '1px solid var(--border-default)' : 'none',
              boxShadow: isStep1Disabled ? 'none' : '0 6px 24px rgba(236,105,47,0.3)',
              cursor: isStep1Disabled ? 'not-allowed' : 'pointer',
              letterSpacing: '0.01em',
            }}
          >
            Continuar
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* ── STEP 2 ───────────────────────────────────────────────────────── */}
      {step === 2 && price && (
        <div className="space-y-4 animate-float-up">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

            {/* Esquerda: Dados pessoais + veículos */}
            <div className="lg:col-span-3 space-y-4">

              {/* Dados pessoais */}
              <div style={cardStyle} className="p-5 sm:p-6">
                <SectionLabel>Dados pessoais</SectionLabel>
                <div className="space-y-4">

                  {/* Nome */}
                  <div>
                    <FieldLabel>Nome completo</FieldLabel>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none" style={{ color:'var(--text-muted)' }} />
                      <input
                        className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none transition-all duration-200"
                        placeholder="Digite seu nome completo"
                        value={userName}
                        onChange={e => setUserName(e.target.value)}
                        style={inputStyle}
                        onFocus={inputFocus}
                        onBlur={inputBlur}
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <FieldLabel>Email</FieldLabel>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none" style={{ color:'var(--text-muted)' }} />
                      <input
                        className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none transition-all duration-200"
                        type="email"
                        placeholder="Digite seu email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        style={inputStyle}
                        onFocus={inputFocus}
                        onBlur={inputBlur}
                      />
                    </div>
                  </div>

                  {/* Telefone */}
                  <div>
                    <FieldLabel>Telefone</FieldLabel>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none" style={{ color:'var(--text-muted)' }} />
                      <input
                        className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none transition-all duration-200"
                        placeholder="DDD + número (apenas números)"
                        value={phone}
                        onChange={handlePhoneChange}
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={11}
                        style={inputStyle}
                        onFocus={inputFocus}
                        onBlur={inputBlur}
                      />
                    </div>
                    {phone && (
                      <p className="text-xs mt-1.5" style={{ color:'var(--text-muted)' }}>{formatPhone(phone)}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Dados do veículo */}
              <div style={cardStyle} className="p-5 sm:p-6">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-1 h-5 rounded-full" style={{ background:'linear-gradient(180deg,#EC692F 0%,rgba(236,105,47,0.3) 100%)' }} />
                    <h2 className="text-base font-semibold" style={{ color:'var(--text-primary)' }}>Dados do veículo</h2>
                  </div>
                  {vehicles.length < 3 && (
                    <button
                      id={BTN_ADD_VEHICLE_ID}
                      onClick={addVehicle}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200"
                      style={{ backgroundColor:'var(--accent-bg)', color:'#EC692F', border:'1px solid var(--accent-border)' }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Adicionar
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                  {vehicles.map((vehicle, index) => (
                    <div
                      key={vehicle.id}
                      className="rounded-xl p-4 space-y-3"
                      style={{ backgroundColor:'var(--bg-card-2)', border:'1px solid var(--border-default)' }}
                    >
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold"
                            style={{ backgroundColor:'var(--accent-bg)', color:'#EC692F' }}
                          >
                            {index + 1}
                          </div>
                          <span className="text-sm font-medium" style={{ color:'var(--text-secondary)' }}>
                            Veículo {index + 1}
                          </span>
                        </div>
                        {vehicles.length > 1 && (
                          <button
                            onClick={() => removeVehicle(vehicle.id)}
                            className="p-1.5 rounded-lg transition-all duration-200"
                            style={{ color:'var(--text-muted)' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#ef4444'; (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(239,68,68,0.08)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div>
                        <FieldLabel>Placa</FieldLabel>
                        <input
                          className="w-full px-4 py-2.5 rounded-xl text-sm outline-none uppercase transition-all duration-200"
                          placeholder="ABC-1234"
                          value={vehicle.plate}
                          onChange={e => updateVehicle(vehicle.id, 'plate', e.target.value.toUpperCase())}
                          style={inputStyle}
                          onFocus={inputFocus}
                          onBlur={inputBlur}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <FieldLabel>Marca</FieldLabel>
                          <input
                            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all duration-200"
                            placeholder="Ex: Toyota"
                            value={vehicle.brand}
                            onChange={e => updateVehicle(vehicle.id, 'brand', e.target.value)}
                            style={inputStyle}
                            onFocus={inputFocus}
                            onBlur={inputBlur}
                          />
                        </div>
                        <div>
                          <FieldLabel>Modelo</FieldLabel>
                          <input
                            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all duration-200"
                            placeholder="Ex: Corolla"
                            value={vehicle.model}
                            onChange={e => updateVehicle(vehicle.id, 'model', e.target.value)}
                            style={inputStyle}
                            onFocus={inputFocus}
                            onBlur={inputBlur}
                          />
                        </div>
                      </div>

                      <div>
                        <FieldLabel>Cor</FieldLabel>
                        <input
                          className="w-full px-4 py-2.5 rounded-xl text-sm outline-none transition-all duration-200"
                          placeholder="Ex: Prata"
                          value={vehicle.color}
                          onChange={e => updateVehicle(vehicle.id, 'color', e.target.value)}
                          style={inputStyle}
                          onFocus={inputFocus}
                          onBlur={inputBlur}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Direita: Resumo + Lavagem */}
            <div className="lg:col-span-2 space-y-4">

              {/* Resumo */}
              <div
                className="p-5 rounded-2xl relative overflow-hidden"
                style={{
                  backgroundColor:'var(--bg-card)',
                  border:'1.5px solid var(--accent-border)',
                  boxShadow:'var(--shadow-card)',
                }}
              >
                <div
                  className="absolute top-0 left-0 right-0 h-0.5"
                  style={{ background:'linear-gradient(90deg,#EC692F,rgba(236,105,47,0.2),transparent)' }}
                />

                <h2 className="text-sm font-semibold mb-4 flex items-center gap-2" style={{ color:'var(--text-primary)' }}>
                  <CreditCard className="h-4 w-4" style={{ color:'#EC692F' }} />
                  Resumo da reserva
                </h2>

                <div className="space-y-2 text-sm">
                  {[
                    { label:'Período',  value:`${price.days}d${Math.round(price.extraHours) > 0 ? ` + ${Math.round(price.extraHours)}h` : ''}` },
                    { label:'Entrada',  value:`${startDate ? format(startDate,'dd/MM/yy',{locale:pt}):''} ${startTime}` },
                    { label:'Saída',    value:`${endDate ? format(endDate,'dd/MM/yy',{locale:pt}):''} ${endTime}` },
                    { label:'Vaga',     value:`${spotOptions.find(s=>s.id===selectedSpot)?.title} — R$ ${price.basePrice.toFixed(2).replace('.',',')}` },
                    ...(selectedWash && selectedWash !== 'none'
                      ? [{ label:'Lavagem', value:`${selectedWash === 'complete' ? 'Completa' : 'Externa'} — R$ ${price.washPrice.toFixed(2).replace('.',',')}` }]
                      : []),
                    ...(userName ? [{ label:'Cliente', value: userName }] : []),
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between py-1 px-2 rounded-lg"
                      style={{ backgroundColor:'var(--bg-muted)' }}>
                      <span style={{ color:'var(--text-muted)' }}>{label}</span>
                      <span className="font-medium text-right ml-2 truncate max-w-[55%]" style={{ color:'var(--text-primary)' }}>{value}</span>
                    </div>
                  ))}

                  <div className="h-px my-2" style={{ backgroundColor:'var(--border-default)' }} />

                  <div
                    className="flex justify-between items-center py-2.5 px-3 rounded-xl"
                    style={{ backgroundColor:'var(--accent-bg)', border:'1px solid var(--accent-border)' }}
                  >
                    <span className="font-semibold" style={{ color:'var(--text-primary)' }}>Total</span>
                    <span
                      className="text-xl font-bold"
                      style={{
                        background:'linear-gradient(135deg,#EC692F,#ff8c5a)',
                        WebkitBackgroundClip:'text',
                        WebkitTextFillColor:'transparent',
                        backgroundClip:'text',
                      }}
                    >
                      R$ {price.totalPrice.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Serviços adicionais */}
              <div style={cardStyle} className="p-5">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color:'var(--text-secondary)' }}>
                  <Sparkles className="h-4 w-4" style={{ color:'#EC692F' }} />
                  Serviços adicionais
                </h3>

                <div className="space-y-2">
                  {[
                    { id:'complete' as WashType, label:'Lavagem Completa', sub:'Interior e exterior', price:'R$ 80', icon:Star },
                    { id:'external' as WashType, label:'Lavagem Externa',  sub:'Apenas exterior',    price:'R$ 40', icon:Droplets },
                  ].map(({ id, label, sub, price: p, icon: Icon }) => {
                    const sel = selectedWash === id;
                    return (
                      <div
                        key={id}
                        id={`${BTN_WASH_PREFIX}${id}`}
                        onClick={() => setSelectedWash(sel ? undefined : id)}
                        className="flex items-center justify-between px-3.5 py-3 rounded-xl cursor-pointer transition-all duration-200"
                        style={{
                          backgroundColor: sel ? 'var(--accent-bg)' : 'var(--bg-muted)',
                          border: sel ? '1px solid var(--accent-border)' : '1px solid transparent',
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-7 h-7 rounded-lg flex items-center justify-center"
                            style={{ backgroundColor: sel ? 'rgba(236,105,47,0.15)' : 'var(--bg-card)' }}
                          >
                            <Icon className="h-3.5 w-3.5" style={{ color: sel ? '#EC692F' : 'var(--text-muted)' }} />
                          </div>
                          <div>
                            <p className="text-sm font-medium" style={{ color:'var(--text-primary)' }}>{label}</p>
                            <p className="text-xs" style={{ color:'var(--text-muted)' }}>{sub}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold" style={{ color: sel ? '#EC692F' : 'var(--text-secondary)' }}>{p}</span>
                          {sel && <Check className="h-3.5 w-3.5" style={{ color:'#EC692F' }} />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Botões de ação */}
          <div className="flex gap-3">
            <button
              id={BTN_BACK_ID}
              onClick={() => setStep(1)}
              className="flex items-center gap-2 px-5 py-4 rounded-2xl font-medium text-sm transition-all duration-200"
              style={{ backgroundColor:'var(--bg-muted)', color:'var(--text-secondary)', border:'1px solid var(--border-default)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-hover)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-muted)'; }}
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </button>

            <button
              id={BTN_FINALIZE_ID}
              onClick={handleFinishReservation}
              className="flex-1 py-4 rounded-2xl font-semibold text-base flex items-center justify-center gap-2 transition-all duration-300 btn-shimmer"
              style={{
                background:'linear-gradient(135deg,#EC692F 0%,#ff8c5a 100%)',
                color:'#fff',
                border:'none',
                boxShadow:'0 6px 24px rgba(236,105,47,0.3)',
                letterSpacing:'0.01em',
                cursor:'pointer',
              }}
            >
              Finalizar Reserva
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {/* Modais */}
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
              id: v.id, placa: v.plate, marca: v.brand, modelo: v.model, cor: v.color
            })),
            valor_total: price.totalPrice
          }}
        />
      )}
    </div>
  );
};

export default ReservationForm;
