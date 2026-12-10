import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownRight,
  ArrowUpDown,
  ArrowUpRight,
  Calendar,
  Car,
  CreditCard,
  Edit3,
  Fuel,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Expense,
  PAYMENT_METHODS,
  PaymentMethod,
  Ride,
} from '../types/finance';
import { formatBRL, formatDateBR } from '../utils/formatters';
import { Tilt3DCard } from './Tilt3DCard';

type HistoryMode = 'all' | 'rides' | 'expenses';
type SortOrder = 'newest' | 'oldest' | 'highest' | 'lowest';

interface HistoryViewProps {
  initialFilter: HistoryMode;
  rides: Ride[];
  expenses: Expense[];
  onOpenAddRide: () => void;
  onOpenAddExpense: () => void;
  onEditRide: (ride: Ride) => void;
  onDeleteRide: (ride: Ride) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  initialFilter,
  rides,
  expenses,
  onOpenAddRide,
  onOpenAddExpense,
  onEditRide,
  onDeleteRide,
  onEditExpense,
  onDeleteExpense,
}) => {
  const [typeFilter, setTypeFilter] = useState<HistoryMode>(initialFilter);
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | 'all'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  React.useEffect(() => {
    setTypeFilter(initialFilter);
  }, [initialFilter]);

  const combined = useMemo(() => {
    const rows: Array<
      | {
          kind: 'ride';
          id: string;
          amountCents: number;
          date: string;
          time: string;
          occurredAtMs: number;
          paymentMethod: string;
          title: string;
          subtitle: string;
          raw: Ride;
        }
      | {
          kind: 'expense';
          id: string;
          amountCents: number;
          date: string;
          time: string;
          occurredAtMs: number;
          paymentMethod: string;
          title: string;
          subtitle: string;
          raw: Expense;
        }
    > = [];

    if (typeFilter === 'all' || typeFilter === 'rides') {
      for (const r of rides) {
        rows.push({
          kind: 'ride',
          id: `ride_${r.id}`,
          amountCents: r.amountCents,
          date: r.date,
          time: r.time,
          occurredAtMs: r.occurredAtMs,
          paymentMethod: r.paymentMethod,
          title: `Corrida · ${r.platform}`,
          subtitle: r.notes || 'Corrida registrada',
          raw: r,
        });
      }
    }

    if (typeFilter === 'all' || typeFilter === 'expenses') {
      for (const e of expenses) {
        rows.push({
          kind: 'expense',
          id: `exp_${e.id}`,
          amountCents: e.amountCents,
          date: e.date,
          time: e.time,
          occurredAtMs: e.occurredAtMs,
          paymentMethod: e.paymentMethod || 'Não informado',
          title: e.category,
          subtitle: e.description || e.category,
          raw: e,
        });
      }
    }

    const q = searchTerm.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (paymentFilter !== 'all' && row.paymentMethod !== paymentFilter) return false;
      if (startDate && row.date < startDate) return false;
      if (endDate && row.date > endDate) return false;
      if (q) {
        const hay = `${row.title} ${row.subtitle} ${row.paymentMethod} ${row.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      switch (sortOrder) {
        case 'oldest':
          return a.occurredAtMs - b.occurredAtMs;
        case 'highest':
          return b.amountCents - a.amountCents;
        case 'lowest':
          return a.amountCents - b.amountCents;
        case 'newest':
        default:
          return b.occurredAtMs - a.occurredAtMs;
      }
    });

    return filtered;
  }, [rides, expenses, typeFilter, searchTerm, paymentFilter, startDate, endDate, sortOrder]);

  const totals = useMemo(() => {
    let rev = 0;
    let exp = 0;
    for (const r of combined) {
      if (r.kind === 'ride') rev += r.amountCents;
      else exp += r.amountCents;
    }
    return { rev, exp, net: rev - exp };
  }, [combined]);

  const hasActiveFilters = Boolean(searchTerm || paymentFilter !== 'all' || startDate || endDate);

  const clearFilters = () => {
    setSearchTerm('');
    setPaymentFilter('all');
    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-white tracking-tight">
            {typeFilter === 'rides'
              ? 'Histórico de Corridas'
              : typeFilter === 'expenses'
                ? 'Controle de Gastos'
                : 'Histórico Financeiro'}
          </h1>
          <p className="text-xs sm:text-sm text-white/60 mt-0.5">
            Pesquise, filtre, edite ou exclua qualquer lançamento salvo na sua conta
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenAddRide}
            className="btn-3d-pink min-h-[42px] px-4 rounded-xl text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Corrida</span>
          </button>
          <button
            type="button"
            onClick={onOpenAddExpense}
            className="btn-3d-dark min-h-[42px] px-4 rounded-xl border border-white/15 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 hover:border-[#FF2D87]/60 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#FF2D87]" />
            <span>+ Gasto</span>
          </button>
        </div>
      </div>

      {/* 3D Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Tilt3DCard intensity={5} className="card-3d-surface rounded-2xl border border-white/10 p-4 flex items-center justify-between">
          <span className="text-xs text-white/65">Receitas filtradas</span>
          <span className="font-mono-num text-base font-bold text-emerald-400">
            + {formatBRL(totals.rev)}
          </span>
        </Tilt3DCard>
        <Tilt3DCard intensity={5} className="card-3d-surface rounded-2xl border border-white/10 p-4 flex items-center justify-between">
          <span className="text-xs text-white/65">Despesas filtradas</span>
          <span className="font-mono-num text-base font-bold text-[#FF2D87]">
            - {formatBRL(totals.exp)}
          </span>
        </Tilt3DCard>
        <Tilt3DCard intensity={5} className="card-3d-hero rounded-2xl border border-[#FF0080]/35 p-4 flex items-center justify-between">
          <span className="text-xs text-[#FFE4F0]/85">Saldo filtrado</span>
          <span className="font-mono-num text-base font-bold text-white">
            {formatBRL(totals.net)}
          </span>
        </Tilt3DCard>
      </div>

      {/* Filters Toolbar */}
      <div className="card-3d-surface rounded-2xl border border-white/10 p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#08080B] border border-white/10 shrink-0">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'rides', label: 'Corridas' },
                { id: 'expenses', label: 'Gastos' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  typeFilter === t.id
                    ? 'bg-gradient-to-b from-[#FF2D87] to-[#FF0080] text-white'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar plataforma, categoria..."
              className="w-full min-h-[42px] rounded-xl bg-[#08080B] border border-white/15 pl-10 pr-4 text-base text-white placeholder:text-white/35 focus:outline-none focus:border-[#FF0080] transition"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ArrowUpDown className="w-4 h-4 text-[#FF2D87] shrink-0" />
            <select
              aria-label="Ordenar movimentações"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className="w-full sm:w-auto min-h-[42px] rounded-xl bg-[#08080B] border border-white/15 px-3 text-base text-white focus:outline-none focus:border-[#FF0080]"
            >
              <option value="newest">Mais recentes</option>
              <option value="oldest">Mais antigas</option>
              <option value="highest">Maior valor</option>
              <option value="lowest">Menor valor</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 pt-1">
          <div className="flex items-center gap-1.5 text-xs text-white/60 min-w-0">
            <Calendar className="w-3.5 h-3.5 text-[#FF2D87] shrink-0" />
            <input
              type="date"
              aria-label="Data inicial"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="flex-1 sm:flex-none min-w-0 min-h-[38px] rounded-lg bg-[#08080B] border border-white/15 px-2 text-base text-white focus:outline-none focus:border-[#FF0080]"
            />
            <span className="shrink-0">até</span>
            <input
              type="date"
              aria-label="Data final"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="flex-1 sm:flex-none min-w-0 min-h-[38px] rounded-lg bg-[#08080B] border border-white/15 px-2 text-base text-white focus:outline-none focus:border-[#FF0080]"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs min-w-0">
            <CreditCard className="w-3.5 h-3.5 text-[#FF2D87] shrink-0" />
            <select
              aria-label="Filtrar por pagamento"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as PaymentMethod | 'all')}
              className="flex-1 sm:flex-none min-w-0 min-h-[38px] rounded-lg bg-[#08080B] border border-white/15 px-2.5 text-base text-white focus:outline-none focus:border-[#FF0080]"
            >
              <option value="all">Todos pagamentos</option>
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[38px] px-3 rounded-lg bg-white/5 text-xs text-[#FFE4F0] hover:bg-white/10 inline-flex items-center justify-center gap-1 transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Ledger List */}
      <div className="card-3d-surface rounded-2xl border border-white/10 overflow-hidden">
        {combined.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#FF0080]/15 border border-[#FF0080]/30 flex items-center justify-center text-[#FF2D87] mb-3">
              {typeFilter === 'expenses' ? <Fuel className="w-6 h-6" /> : <Car className="w-6 h-6" />}
            </div>
            <p className="text-sm font-semibold text-white">Nenhum registro encontrado</p>
            <p className="text-xs text-white/55 mt-1">
              {hasActiveFilters
                ? 'Tente ajustar os filtros de data, busca ou pagamento.'
                : 'Adicione sua primeira movimentação para acompanhar seu histórico.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/8">
            {combined.map((row, idx) => {
              const isRide = row.kind === 'ride';
              return (
                <motion.div
                  key={row.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, delay: Math.min(idx * 0.02, 0.25) }}
                  className="p-3.5 sm:p-4 flex items-center justify-between gap-2 sm:gap-3 hover:bg-white/[0.02] transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-md ${
                        isRide
                          ? 'bg-gradient-to-br from-emerald-500/25 to-emerald-900/30 text-emerald-400 border border-emerald-500/35'
                          : 'bg-gradient-to-br from-[#FF0080]/25 to-[#4A0528]/40 text-[#FF2D87] border border-[#FF0080]/40'
                      }`}
                    >
                      {isRide ? (
                        <ArrowUpRight className="w-5 h-5" />
                      ) : (
                        <ArrowDownRight className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white truncate">{row.title}</span>
                      </div>
                      <p className="text-xs text-white/65 truncate mt-0.5">{row.subtitle}</p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-white/45 mt-1">
                        <span>{formatDateBR(row.date)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{row.time}</span>
                        <span aria-hidden="true">·</span>
                        <span>{row.paymentMethod}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                    <span
                      className={`font-mono-num text-xs sm:text-base font-bold mr-0.5 ${
                        isRide ? 'text-emerald-400' : 'text-[#FFE4F0]'
                      }`}
                    >
                      {isRide ? '+' : '-'} {formatBRL(row.amountCents)}
                    </span>
                    <button
                      type="button"
                      onClick={() => (isRide ? onEditRide(row.raw) : onEditExpense(row.raw))}
                      aria-label="Editar registro"
                      className="min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10 transition cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => (isRide ? onDeleteRide(row.raw) : onDeleteExpense(row.raw))}
                      aria-label="Excluir registro"
                      className="min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center text-white/50 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
