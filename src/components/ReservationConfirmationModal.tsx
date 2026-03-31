import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Loader2, CheckCircle, XCircle, Download, Mail, Car, Calendar, Clock, CreditCard, Phone, User } from "lucide-react";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";
import { QRCodeSVG } from "qrcode.react";
import { sendReservationEmail } from "@/utils/emailService";
import { saveReservationToSupabase } from "@/utils/reservationService";

const formatPhoneForDisplay = (phone: string) => {
  if (!phone) return '';
  const n = phone.replace(/\D/g, '');
  if (n.length === 11) return `(${n.slice(0,2)}) ${n.slice(2,7)}-${n.slice(7)}`;
  if (n.length === 10) return `(${n.slice(0,2)}) ${n.slice(2,6)}-${n.slice(6)}`;
  return n;
};

interface DadosReserva {
  id?: string;
  nome: string;
  email: string;
  password?: string;
  telefone: string;
  data_entrada: Date;
  hora_entrada: string;
  data_saida: Date;
  hora_saida: string;
  tipo_vaga: string;
  servicos_opcionais?: string;
  veiculos: { id: string; placa: string; marca: string; modelo: string; cor: string; }[];
  valor_total: number;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  reservationData: DadosReserva;
}

export function ReservationConfirmationModal({ isOpen, onClose, reservationData }: Props) {
  const BTN_CONFIRM_ID = "btn_confirm_reservation";

  const [status, setStatus]           = useState<"loading"|"success"|"error">("loading");
  const [errorMessage, setErrorMessage] = useState("");

  const isProcessingRef   = useRef(false);
  const processedRef      = useRef(false);
  const reservationIdRef  = useRef<string|null>(null);
  const codigoReservaRef  = useRef<string|null>(null);

  useEffect(() => {
    if (!isOpen) {
      isProcessingRef.current  = false;
      processedRef.current     = false;
      reservationIdRef.current = null;
      setStatus("loading");
      setErrorMessage("");
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || processedRef.current || isProcessingRef.current) return;

    const save = async () => {
      if (isProcessingRef.current) return;
      isProcessingRef.current = true;
      try {
        const id = reservationData.id || uuidv4();
        reservationIdRef.current = id;
        const reservation = { ...reservationData, id, status_veiculo:"reserva", createdAt:new Date().toISOString() };

        const existing = JSON.parse(localStorage.getItem("aeropark_reservations") || "[]");
        if (!existing.find((r: any) => r.id === id)) {
          existing.push(reservation);
          localStorage.setItem("aeropark_reservations", JSON.stringify(existing));
        }

        const result = await saveReservationToSupabase(reservation);
        if (!result.success) {
          if ((result as any).isDuplicateReservation) {
            setErrorMessage("Este veículo já possui uma reserva para o período selecionado. Por favor, escolha outro período.");
            throw new Error("Reserva duplicada");
          }
          throw new Error(result.error || "Erro desconhecido ao salvar reserva");
        }

        codigoReservaRef.current = result.data?.codigo_reserva || result.codigoReserva || null;

        const emailResult = await sendReservationEmail({ ...reservation, codigo_reserva: codigoReservaRef.current });
        if (!emailResult.success) {
          setErrorMessage(typeof emailResult.error === 'string' ? emailResult.error : "Falha ao enviar e-mail de confirmação.");
          throw new Error("Falha ao enviar e-mail");
        }

        if (typeof window !== 'undefined' && (window as any).gtag) {
          (window as any).gtag('event','conversion',{'send_to':'AW-16663658742/FE5vCPCsmakaEPaB7Yk-'});
        }

        processedRef.current = true;
        setStatus("success");
      } catch {
        setStatus("error");
      } finally {
        isProcessingRef.current = false;
      }
    };

    const t = setTimeout(save, 1000);
    return () => clearTimeout(t);
  }, [isOpen]);

  const downloadQRCode = () => {
    const svg = document.getElementById('qr-code-svg');
    if (!svg) return;
    const data = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 300;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      ctx?.fillRect(0, 0, 300, 300);
      ctx?.drawImage(img, 0, 0, 300, 300);
      canvas.toBlob(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `qrcode-${codigoReservaRef.current}.png`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast.success('QR Code baixado com sucesso!');
      });
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(data)));
  };

  const handleComplete = () => {
    if (status === "success") {
      toast.success("Reserva confirmada com sucesso!");
      onClose();
      setTimeout(() => window.location.reload(), 300);
    } else {
      toast.error("Falha ao confirmar reserva. Tente novamente.");
      onClose();
    }
  };

  const formatDate = (d: Date) => new Date(d).toLocaleDateString('pt-BR');

  // ── Detail row helper ──────────────────────────────────────────────────
  const DetailRow = ({
    icon: Icon, label, value, accent
  }: {
    icon: React.ElementType; label: string; value: React.ReactNode; accent?: boolean;
  }) => (
    <div
      className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl"
      style={{
        backgroundColor: accent ? 'var(--accent-bg)' : 'var(--bg-muted)',
        border: accent ? '1px solid var(--accent-border)' : '1px solid transparent',
      }}
    >
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: accent ? 'rgba(236,105,47,0.15)' : 'var(--bg-card)' }}
      >
        <Icon className="h-4 w-4" style={{ color: accent ? '#EC692F' : 'var(--text-muted)' }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs mb-0.5" style={{ color:'var(--text-muted)' }}>{label}</p>
        <div className="text-sm font-medium truncate" style={{ color:'var(--text-primary)' }}>{value}</div>
      </div>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="sm:max-w-md max-h-[90vh] overflow-hidden flex flex-col p-0"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: '1.25rem',
          color: 'var(--text-primary)',
        }}
      >
        {/* Header */}
        <div
          className="p-6 pb-4 border-b text-center relative overflow-hidden"
          style={{ borderColor:'var(--border-default)' }}
        >
          {status === "success" && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background:'radial-gradient(ellipse at 50% 0%,rgba(236,105,47,0.07) 0%,transparent 70%)' }}
            />
          )}

          <div className="relative flex justify-center mb-4">
            {status === "loading" && (
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ backgroundColor:'var(--accent-bg)', border:'1px solid var(--accent-border)' }}
              >
                <Loader2 className="h-7 w-7 animate-spin" style={{ color:'#EC692F' }} />
              </div>
            )}
            {status === "success" && (
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{
                  backgroundColor:'var(--accent-bg)',
                  border:'1.5px solid var(--accent-border)',
                  boxShadow:'0 0 24px rgba(236,105,47,0.2)',
                }}
              >
                <CheckCircle className="h-7 w-7" style={{ color:'#EC692F' }} />
              </div>
            )}
            {status === "error" && (
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ backgroundColor:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)' }}
              >
                <XCircle className="h-7 w-7" style={{ color:'#ef4444' }} />
              </div>
            )}
          </div>

          <DialogTitle className="text-lg font-bold mb-1" style={{ color:'var(--text-primary)' }}>
            {status === "loading" && "Processando reserva..."}
            {status === "success" && "Reserva Confirmada!"}
            {status === "error"   && "Erro na Reserva"}
          </DialogTitle>
          <DialogDescription className="text-sm" style={{ color:'var(--text-secondary)' }}>
            {status === "loading" && "Aguarde enquanto salvamos seus dados"}
            {status === "success" && "Sua vaga está garantida. Guarde o QR Code abaixo."}
            {status === "error"   && (errorMessage || "Algo deu errado. Tente novamente.")}
          </DialogDescription>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {status === "success" && (
            <>
              {/* QR Code */}
              {codigoReservaRef.current && (
                <div
                  className="rounded-2xl p-5 text-center"
                  style={{
                    backgroundColor:'var(--accent-bg)',
                    border:'1px solid var(--accent-border)',
                  }}
                >
                  <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color:'#EC692F' }}>
                    QR Code de Acesso
                  </p>

                  <div
                    className="inline-block p-3 rounded-xl mb-4"
                    style={{ backgroundColor:'#fff', boxShadow:'0 4px 20px rgba(0,0,0,0.12)' }}
                  >
                    <QRCodeSVG
                      id="qr-code-svg"
                      value={codigoReservaRef.current}
                      size={156}
                      level="H"
                      includeMargin={false}
                    />
                  </div>

                  <div
                    className="rounded-xl px-4 py-2.5 mb-4 inline-block"
                    style={{ backgroundColor:'var(--bg-card)', border:'1px solid var(--border-default)' }}
                  >
                    <p className="text-xs mb-0.5" style={{ color:'var(--text-muted)' }}>Código da Reserva</p>
                    <p
                      className="text-base font-bold font-mono tracking-wider"
                      style={{
                        background:'linear-gradient(135deg,#EC692F,#ff8c5a)',
                        WebkitBackgroundClip:'text',
                        WebkitTextFillColor:'transparent',
                        backgroundClip:'text',
                      }}
                    >
                      {codigoReservaRef.current}
                    </p>
                  </div>

                  <button
                    onClick={downloadQRCode}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all duration-200"
                    style={{ backgroundColor:'var(--bg-card)', color:'#EC692F', border:'1px solid var(--accent-border)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-hover)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-card)'; }}
                  >
                    <Download className="h-4 w-4" />
                    Baixar QR Code
                  </button>
                </div>
              )}

              {/* Detalhes */}
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color:'var(--text-muted)' }}>
                  Detalhes da reserva
                </p>

                <DetailRow icon={User} label="Cliente" value={reservationData.nome} />
                <DetailRow
                  icon={Car} label="Veículo"
                  value={`${reservationData.veiculos[0].marca} ${reservationData.veiculos[0].modelo} · ${reservationData.veiculos[0].placa}`}
                />

                <div className="grid grid-cols-2 gap-2">
                  <DetailRow
                    icon={Calendar} label="Entrada"
                    value={<span>{formatDate(reservationData.data_entrada)} <span style={{color:'var(--text-muted)'}}>{reservationData.hora_entrada}</span></span>}
                  />
                  <DetailRow
                    icon={Clock} label="Saída"
                    value={<span>{formatDate(reservationData.data_saida)} <span style={{color:'var(--text-muted)'}}>{reservationData.hora_saida}</span></span>}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <DetailRow icon={Phone} label="Telefone" value={formatPhoneForDisplay(reservationData.telefone)} />
                  <DetailRow
                    icon={CreditCard} label="Total" accent
                    value={
                      <span style={{
                        background:'linear-gradient(135deg,#EC692F,#ff8c5a)',
                        WebkitBackgroundClip:'text',
                        WebkitTextFillColor:'transparent',
                        backgroundClip:'text',
                        fontWeight:700,
                      }}>
                        R$ {reservationData.valor_total.toFixed(2)}
                      </span>
                    }
                  />
                </div>

                {/* Email */}
                <div
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl mt-1"
                  style={{ backgroundColor:'rgba(59,130,246,0.06)', border:'1px solid rgba(59,130,246,0.15)' }}
                >
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor:'rgba(59,130,246,0.1)' }}>
                    <Mail className="h-4 w-4" style={{ color:'#3b82f6' }} />
                  </div>
                  <p className="text-xs" style={{ color:'var(--text-secondary)' }}>
                    Confirmação enviada para{' '}
                    <span className="font-semibold" style={{ color:'#3b82f6' }}>{reservationData.email}</span>
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t" style={{ borderColor:'var(--border-default)' }}>
          <button
            id={BTN_CONFIRM_ID}
            onClick={handleComplete}
            disabled={status === "loading"}
            className="w-full py-3.5 rounded-xl font-semibold text-sm transition-all duration-300"
            style={{
              background: status === "error"
                ? 'rgba(239,68,68,0.1)'
                : status === "loading"
                ? 'var(--bg-muted)'
                : 'linear-gradient(135deg,#EC692F 0%,#ff8c5a 100%)',
              color: status === "loading"
                ? 'var(--text-muted)'
                : status === "error"
                ? '#ef4444'
                : '#fff',
              border: status === "error" ? '1px solid rgba(239,68,68,0.25)' : 'none',
              boxShadow: status === "success" ? '0 4px 16px rgba(236,105,47,0.25)' : 'none',
              cursor: status === "loading" ? 'not-allowed' : 'pointer',
              letterSpacing: '0.01em',
            }}
          >
            {status === "loading" && "Processando..."}
            {status === "success" && "Fechar"}
            {status === "error"   && "Tentar Novamente"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
