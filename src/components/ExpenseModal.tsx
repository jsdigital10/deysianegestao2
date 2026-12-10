import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, CreditCard, FileText, Tag, X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  PAYMENT_METHODS,
  PaymentMethod,
} from '../types/finance';
import {
  centsToInputString,
  getLocalDateString,
  getLocalTimeString,
  parseBRLInputToCents,
} from '../utils/formatters';
import { ExpenseInput } from '../hooks/useFinanceData';
import { Icon3DExpense } from './Icons3D';

interface ExpenseModalProps {
  open: boolean;
  editingExpense?: Expense | null;
  onClose: () => void;
  onSave: (data: ExpenseInput, editingId?: string) => Promise<void>;
}

export const ExpenseModal: React.FC<ExpenseModalProps> = ({
  open,
  editingExpense,
  onClose,
  onSave,
}) => {
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(getLocalDateString());
  const [category, setCategory] = useState<ExpenseCategory>('Gasolina e combustível');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('Pix');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingExpense) {
      setAmountStr(centsToInputString(editingExpense.amountCents));
      setDate(editingExpense.date);
      setCategory(editingExpense.category);
      setDescription(editingExpense.description);
      setPaymentMethod(editingExpense.paymentMethod || '');
    } else {
      setAmountStr('');
      setDate(getLocalDateString());
      setCategory('Gasolina e combustível');
      setDescription('');
      setPaymentMethod('Pix');
    }
  }, [open, editingExpense]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError('');

    const amountCents = parseBRLInputToCents(amountStr);
    if (amountCents <= 0) {
      setError('Informe um valor válido maior que R$ 0,00.');
      return;
    }
    const cleanDesc = description.trim() || category;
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
          time: editingExpense ? editingExpense.time : getLocalTimeString(),
          category,
          description: cleanDesc,
          paymentMethod,
        },
        editingExpense?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar a despesa.');
    } finally {
      setSaving(false);
    }
  };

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
          aria-label={editingExpense ? 'Editar despesa' : 'Adicionar gasto'}
        >
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="card-3d-modal w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[#FF0080]/40 p-6 pb-safe"
          >
            <div className="w-12 h-1.5 rounded-full bg-[#FF0080]/40 mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <Icon3DExpense className="w-11 h-11 shrink-0 drop-shadow-[0_6px_14px_rgba(255,0,128,0.4)]" />
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-extrabold text-white tracking-tight">
                    {editingExpense ? 'Editar despesa' : 'Novo gasto 3D'}
                  </h2>
                  <p className="text-xs text-[#FFE4F0]/65 mt-0.5 truncate">
                    Abate automaticamente no lucro líquido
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
                <label htmlFor="expense-amount" className="block text-xs font-semibold text-[#FFE4F0]/85 mb-1.5">
                  Valor da despesa (R$)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono-num text-base font-bold text-[#FF2D87]">
                    R$
                  </span>
                  <input
                    id="expense-amount"
                    type="text"
                    inputMode="decimal"
                    autoFocus
                    required
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    placeholder="0,00"
                    className="input-3d-well w-full min-h-[54px] rounded-2xl border border-[#FF0080]/40 pl-12 pr-4 font-mono-num text-xl font-bold text-white placeholder:text-white/25 focus:outline-none focus:border-[#FF0080] focus:ring-2 focus:ring-[#FF0080]/30 transition"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="expense-category" className="flex items-center gap-1.5 text-xs font-semibold text-[#FFE4F0]/85 mb-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#FF2D87]" />
                  Categoria
                </label>
                <select
                  id="expense-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="input-3d-well w-full min-h-[46px] rounded-xl border border-white/15 px-3.5 text-base text-white focus:outline-none focus:border-[#FF0080] transition"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#121218] text-white">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="expense-date" className="flex items-center gap-1.5 text-xs font-semibold text-[#FFE4F0]/85 mb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#FF2D87]" />
                  Data do gasto
                </label>
                <input
                  id="expense-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-3d-well w-full min-h-[46px] rounded-xl border border-white/15 px-3.5 text-base text-white focus:outline-none focus:border-[#FF0080] transition"
                />
              </div>

              <div>
                <label htmlFor="expense-desc" className="flex items-center gap-1.5 text-xs font-semibold text-[#FFE4F0]/85 mb-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#FF2D87]" />
                  Descrição
                </label>
                <input
                  id="expense-desc"
                  type="text"
                  maxLength={240}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex: Abastecimento Posto Shell, Almoço..."
                  className="input-3d-well w-full min-h-[46px] rounded-xl border border-white/15 px-3.5 text-base text-white placeholder:text-white/30 focus:outline-none focus:border-[#FF0080] transition"
                />
              </div>

              <div>
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#FFE4F0]/85 mb-2">
                  <CreditCard className="w-3.5 h-3.5 text-[#FF2D87]" />
                  Forma de pagamento (opcional)
                </span>
                <div className="flex flex-wrap gap-2">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(paymentMethod === method ? '' : method)}
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold border transition whitespace-nowrap cursor-pointer ${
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
                  {saving ? 'Salvando...' : editingExpense ? 'Salvar alterações' : 'Registrar gasto'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
