import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, Car, CreditCard, FileText, X } from 'lucide-react';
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
import { Icon3DRidePlus } from './Icons3D';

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
      setPaymentMethod(editingRide.paymentMethod);
      setPlatform(editingRide.platform);
      setNotes(editingRide.notes || '');
    } else {
      setAmountStr('');
      setDate(getLocalDateString());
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

    setSaving(true);
    try {
      await onSave(
        {
          amountCents,
          date,
          time: editingRide ? editingRide.time : getLocalTimeString(),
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
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm sm:p-4 perspective-1000"
          role="dialog"
          aria-modal="true"
          aria-label={editingRide ? 'Editar corrida' : 'Adicionar corrida'}
        >
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="card-3d-modal w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[#FF0080]/45 p-6 pb-safe"
          >
            <div className="w-12 h-1.5 rounded-full bg-[#FF0080]/40 mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <Icon3DRidePlus className="w-11 h-11 shrink-0 drop-shadow-[0_6px_14px_rgba(255,0,128,0.45)]" />
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-extrabold text-white tracking-tight">
                    {editingRide ? 'Editar corrida' : 'Nova corrida 3D'}
                  </h2>
                  <p className="text-xs text-[#FFE4F0]/70 mt-0.5 truncate">
                    Salvo automaticamente na sua conta
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar janela"
                className="btn-3d-dark min-w-[40px] min-h-[40px] rounded-xl border border-white/15 flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="ride-amount" className="block text-xs font-semibold text-[#FFE4F0]/85 mb-1.5">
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
                    className="input-3d-well w-full min-h-[54px] rounded-2xl border border-[#FF0080]/45 pl-12 pr-4 font-mono-num text-xl font-bold text-white placeholder:text-white/25 focus:outline-none focus:border-[#FF0080] focus:ring-2 focus:ring-[#FF0080]/30 transition"
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {quickAmounts.map((cents) => (
                    <button
                      key={cents}
                      type="button"
                      onClick={() => setAmountStr(centsToInputString(cents))}
                      className="chip-3d-idle px-3 py-1.5 rounded-xl border border-white/12 text-xs font-mono-num font-semibold text-[#FFE4F0] hover:border-[#FF2D87]/65 hover:text-white cursor-pointer"
                    >
                      + {formatBRL(cents)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="ride-date" className="flex items-center gap-1.5 text-xs font-semibold text-[#FFE4F0]/85 mb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#FF2D87]" />
                  Data da corrida
                </label>
                <input
                  id="ride-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-3d-well w-full min-h-[46px] rounded-xl border border-white/15 px-3.5 text-base text-white focus:outline-none focus:border-[#FF0080] transition"
                />
              </div>

              <div>
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#FFE4F0]/85 mb-2">
                  <Car className="w-3.5 h-3.5 text-[#FF2D87]" />
                  Plataforma
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {PLATFORMS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPlatform(item)}
                      className={`min-h-[42px] px-2 rounded-xl text-xs font-bold border transition whitespace-nowrap cursor-pointer ${
                        platform === item
                          ? 'chip-3d-active border-[#FFE4F0]/50 text-white'
                          : 'chip-3d-idle border-white/12 text-white/70 hover:text-white'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#FFE4F0]/85 mb-2">
                  <CreditCard className="w-3.5 h-3.5 text-[#FF2D87]" />
                  Forma de pagamento
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`min-h-[42px] px-3 rounded-xl text-xs font-bold border transition whitespace-nowrap cursor-pointer ${
                        paymentMethod === method
                          ? 'chip-3d-active border-[#FFE4F0]/50 text-white'
                          : 'chip-3d-idle border-white/12 text-white/70 hover:text-white'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="ride-notes" className="flex items-center gap-1.5 text-xs font-semibold text-[#FFE4F0]/85 mb-1.5">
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
                  className="input-3d-well w-full rounded-xl border border-white/15 px-3.5 py-2.5 text-base text-white placeholder:text-white/30 focus:outline-none focus:border-[#FF0080] transition resize-none"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-300 bg-red-500/15 border border-red-500/40 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="btn-3d-dark min-h-[48px] px-5 rounded-xl border border-white/15 text-sm font-semibold text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-3d-pink flex-1 min-h-[48px] rounded-xl text-sm font-extrabold text-white disabled:opacity-60 cursor-pointer"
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
