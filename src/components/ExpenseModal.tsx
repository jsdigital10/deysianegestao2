import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, Clock, CreditCard, FileText, Tag, X } from 'lucide-react';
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
  const [time, setTime] = useState(getLocalTimeString());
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
      setTime(editingExpense.time);
      setCategory(editingExpense.category);
      setDescription(editingExpense.description);
      setPaymentMethod(editingExpense.paymentMethod || '');
    } else {
      setAmountStr('');
      setDate(getLocalDateString());
      setTime(getLocalTimeString());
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
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingExpense ? 'Editar despesa' : 'Adicionar gasto'}
        >
          <motion.div
            initial={{ opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 36 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-white/15 bg-[#121218] p-6 pb-safe shadow-2xl"
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  {editingExpense ? 'Editar despesa' : 'Novo gasto'}
                </h2>
                <p className="text-xs text-white/60 mt-0.5">
                  Abate automaticamente no lucro líquido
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
                <label htmlFor="expense-amount" className="block text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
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
                    className="w-full min-h-[52px] rounded-2xl bg-[#08080B] border border-white/20 pl-12 pr-4 font-mono-num text-xl font-bold text-white placeholder:text-white/25 focus:outline-none focus:border-[#FF0080] focus:ring-2 focus:ring-[#FF0080]/25 transition"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="expense-category" className="flex items-center gap-1.5 text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#FF2D87]" />
                  Categoria
                </label>
                <select
                  id="expense-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="w-full min-h-[46px] rounded-xl bg-[#08080B] border border-white/15 px-3.5 text-sm text-white focus:outline-none focus:border-[#FF0080] transition"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#121218] text-white">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="expense-desc" className="flex items-center gap-1.5 text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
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
                  className="w-full min-h-[44px] rounded-xl bg-[#08080B] border border-white/15 px-3.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#FF0080] transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="expense-date" className="flex items-center gap-1.5 text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#FF2D87]" />
                    Data
                  </label>
                  <input
                    id="expense-date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl bg-[#08080B] border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-[#FF0080] transition"
                  />
                </div>
                <div>
                  <label htmlFor="expense-time" className="flex items-center gap-1.5 text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#FF2D87]" />
                    Horário
                  </label>
                  <input
                    id="expense-time"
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
                  <CreditCard className="w-3.5 h-3.5 text-[#FF2D87]" />
                  Forma de pagamento (opcional)
                </span>
                <div className="flex flex-wrap gap-2">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(paymentMethod === method ? '' : method)}
                      className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition whitespace-nowrap cursor-pointer ${
                        paymentMethod === method
                          ? 'border-[#FF0080] bg-[#FF0080]/20 text-white'
                          : 'border-white/10 bg-[#08080B] text-white/65 hover:text-white'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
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
                  className="flex-1 min-h-[46px] rounded-xl bg-white text-[#08080B] text-sm font-bold hover:bg-[#FFE4F0] disabled:opacity-60 transition cursor-pointer"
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
