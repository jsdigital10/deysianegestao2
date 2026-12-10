import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, Clock, CreditCard, FileText, Car, X } from 'lucide-react';
import {
  PAYMENT_METHODS,
  PaymentMethod,
  PLATFORMS,
  Ride,
  RidePlatform,
} from '../types/finance';
import {
  centsToInputString,
  formatBRL,
  getLocalDateString,
  getLocalTimeString,
  parseBRLInputToCents,
} from '../utils/formatters';
import { RideInput } from '../hooks/useFinanceData';

interface RideModalProps {
  open: boolean;
  editingRide?: Ride | null;
  defaultPlatform?: RidePlatform;
  defaultPaymentMethod?: PaymentMethod;
  onClose: () => void;
  onSave: (data: RideInput, editingId?: string) => Promise<void>;
}

export const RideModal: React.FC<RideModalProps> = ({
  open,
  editingRide,
  defaultPlatform = 'Uber',
  defaultPaymentMethod = 'Pix',
  onClose,
  onSave,
}) => {
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(getLocalDateString());
  const [time, setTime] = useState(getLocalTimeString());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(defaultPaymentMethod);
  const [platform, setPlatform] = useState<RidePlatform>(defaultPlatform);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingRide) {
      setAmountStr(centsToInputString(editingRide.amountCents));
      setDate(editingRide.date);
      setTime(editingRide.time);
      setPaymentMethod(editingRide.paymentMethod);
      setPlatform(editingRide.platform);
      setNotes(editingRide.notes || '');
    } else {
      setAmountStr('');
      setDate(getLocalDateString());
      setTime(getLocalTimeString());
      setPaymentMethod(defaultPaymentMethod);
      setPlatform(defaultPlatform);
      setNotes('');
    }
  }, [open, editingRide, defaultPaymentMethod, defaultPlatform]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError('');

    const amountCents = parseBRLInputToCents(amountStr);
    if (amountCents <= 0) {
      setError('Informe um valor válido maior que R$ 0,00.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Selecione uma data válida.');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(time)) {
      setError('Selecione um horário válido.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          amountCents,
          date,
          time,
          paymentMethod,
          platform,
          notes,
        },
        editingRide?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar a corrida.');
    } finally {
      setSaving(false);
    }
  };

  const quickAmounts = [1500, 2500, 3500, 5000];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingRide ? 'Editar corrida' : 'Adicionar corrida'}
        >
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 36 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[#FF0080]/35 bg-[#121218] p-6 pb-safe pink-glow-shadow"
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  {editingRide ? 'Editar corrida' : 'Nova corrida'}
                </h2>
                <p className="text-xs text-[#FFE4F0]/65 mt-0.5">
                  Registro salvo automaticamente na sua conta
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar janela"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="ride-amount" className="block text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
                  Valor da corrida (R$)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono-num text-base font-bold text-[#FF2D87]">
                    R$
                  </span>
                  <input
                    id="ride-amount"
                    type="text"
                    inputMode="decimal"
                    autoFocus
                    required
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    placeholder="0,00"
                    className="w-full min-h-[52px] rounded-2xl bg-[#08080B] border border-[#FF0080]/35 pl-12 pr-4 font-mono-num text-xl font-bold text-white placeholder:text-white/25 focus:outline-none focus:border-[#FF0080] focus:ring-2 focus:ring-[#FF0080]/25 transition"
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {quickAmounts.map((cents) => (
                    <button
                      key={cents}
                      type="button"
                      onClick={() => setAmountStr(centsToInputString(cents))}
                      className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-mono-num text-white/80 hover:border-[#FF2D87]/60 hover:text-white transition cursor-pointer"
                    >
                      + {formatBRL(cents)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ride-date" className="flex items-center gap-1.5 text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#FF2D87]" />
                    Data
                  </label>
                  <input
                    id="ride-date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl bg-[#08080B] border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-[#FF0080] transition"
                  />
                </div>
                <div>
                  <label htmlFor="ride-time" className="flex items-center gap-1.5 text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#FF2D87]" />
                    Horário
                  </label>
                  <input
                    id="ride-time"
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl bg-[#08080B] border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-[#FF0080] transition"
                  />
                </div>
              </div>

              <div>
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
                  <Car className="w-3.5 h-3.5 text-[#FF2D87]" />
                  Plataforma
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {PLATFORMS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPlatform(item)}
                      className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold border transition whitespace-nowrap cursor-pointer ${
                        platform === item
                          ? 'border-[#FF0080] bg-[#FF0080]/20 text-white shadow-sm shadow-[#FF0080]/30'
                          : 'border-white/10 bg-[#08080B] text-white/65 hover:text-white hover:border-white/25'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#FF2D87]" />
                  Forma de pagamento
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border transition whitespace-nowrap cursor-pointer ${
                        paymentMethod === method
                          ? 'border-[#FF0080] bg-[#FF0080]/20 text-white shadow-sm shadow-[#FF0080]/30'
                          : 'border-white/10 bg-[#08080B] text-white/65 hover:text-white hover:border-white/25'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="ride-notes" className="flex items-center gap-1.5 text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#FF2D87]" />
                  Observações (opcional)
                </label>
                <textarea
                  id="ride-notes"
                  rows={2}
                  maxLength={400}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Corrida aeroporto, gorjeta incluída..."
                  className="w-full rounded-xl bg-[#08080B] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#FF0080] transition resize-none"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-300 bg-red-500/10 border border-red-500/35 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="min-h-[46px] px-5 rounded-xl border border-white/15 bg-white/5 text-sm font-medium text-white hover:bg-white/10 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-3d-pink flex-1 min-h-[46px] rounded-xl text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Salvando...' : editingRide ? 'Salvar alterações' : 'Salvar corrida'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
