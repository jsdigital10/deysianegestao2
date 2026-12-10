import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Crown,
  Edit3,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import {
  AppSection,
  Expense,
  Goal,
  PeriodFilter,
  Ride,
} from '../types/finance';
import {
  formatBRL,
  formatDateBR,
  getLocalDateString,
  getPeriodRange,
} from '../utils/formatters';
import { AnimatedCounter } from './AnimatedCounter';
import { BrandLogo } from './BrandLogo';
import { Tilt3DCard } from './Tilt3DCard';
import {
  Icon3DCar,
  Icon3DCrown,
  Icon3DExpense,
  Icon3DRidePlus,
  Icon3DWallet,
} from './Icons3D';

interface DashboardViewProps {
  driverName: string;
  rides: Ride[];
  expenses: Expense[];
  goals: Goal[];
  loadingData: boolean;
  onOpenAddRide: () => void;
  onOpenAddExpense: () => void;
  onEditRide: (ride: Ride) => void;
  onDeleteRide: (ride: Ride) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  onNavigate: (section: AppSection) => void;
}

const PERIOD_OPTIONS: { id: PeriodFilter; label: string }[] = [
  { id: 'today', label: 'Hoje' },
  { id: 'yesterday', label: 'Ontem' },
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mês' },
  { id: 'year', label: 'Ano' },
  { id: 'custom', label: 'Personalizado' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  driverName,
  rides,
  expenses,
  goals,
  loadingData,
  onOpenAddRide,
  onOpenAddExpense,
  onEditRide,
  onDeleteRide,
  onEditExpense,
  onDeleteExpense,
  onNavigate,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('today');
  const [customStart, setCustomStart] = useState(getLocalDateString());
  const [customEnd, setCustomEnd] = useState(getLocalDateString());

  const range = useMemo(
    () => getPeriodRange(period, customStart, customEnd),
    [period, customStart, customEnd]
  );

  const filteredRides = useMemo(
    () => rides.filter((r) => r.occurredAtMs >= range.startMs && r.occurredAtMs <= range.endMs),
    [rides, range]
  );

  const filteredExpenses = useMemo(
    () => expenses.filter((e) => e.occurredAtMs >= range.startMs && e.occurredAtMs <= range.endMs),
    [expenses, range]
  );

  const metrics = useMemo(() => {
    const grossCents = filteredRides.reduce((acc, r) => acc + r.amountCents, 0);
    const expensesCents = filteredExpenses.reduce((acc, e) => acc + e.amountCents, 0);
    const netProfitCents = grossCents - expensesCents;
    const ridesCount = filteredRides.length;

    return {
      grossCents,
      expensesCents,
      netProfitCents,
      ridesCount,
    };
  }, [filteredRides, filteredExpenses]);

  const goalsProgress = useMemo(() => {
    const activeGoals = goals.filter((g) => g.active && g.targetCents > 0);
    return activeGoals.map((g) => {
      const pKey = g.goalType === 'daily' ? 'today' : g.goalType === 'weekly' ? 'week' : 'month';
      const gRange = getPeriodRange(pKey);
      const rSum = rides
        .filter((r) => r.occurredAtMs >= gRange.startMs && r.occurredAtMs <= gRange.endMs)
        .reduce((a, r) => a + r.amountCents, 0);
      const eSum = expenses
        .filter((e) => e.occurredAtMs >= gRange.startMs && e.occurredAtMs <= gRange.endMs)
        .reduce((a, e) => a + e.amountCents, 0);

      const currentCents = g.goalType === 'profit' ? Math.max(0, rSum - eSum) : rSum;
      const pct = Math.min(100, Math.round((currentCents / g.targetCents) * 100));
      return { goal: g, currentCents, pct };
    });
  }, [goals, rides, expenses]);

  const recentFeed = useMemo(() => {
    const items: Array<
      | { kind: 'ride'; item: Ride; occurredAtMs: number }
      | { kind: 'expense'; item: Expense; occurredAtMs: number }
    > = [
      ...filteredRides.map((item) => ({ kind: 'ride' as const, item, occurredAtMs: item.occurredAtMs })),
      ...filteredExpenses.map((item) => ({
        kind: 'expense' as const,
        item,
        occurredAtMs: item.occurredAtMs,
      })),
    ];
    items.sort((a, b) => b.occurredAtMs - a.occurredAtMs);
    return items.slice(0, 6);
  }, [filteredRides, filteredExpenses]);

  const firstName = driverName.trim().split(/\s+/)[0] || 'Motorista';
  const marginPct =
    metrics.grossCents > 0 ? Math.round((metrics.netProfitCents / metrics.grossCents) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Greeting */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="lg:hidden shrink-0">
            <BrandLogo variant="compact" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight truncate">
              Olá, <span className="text-[#FF2D87]">{firstName}</span>!
            </h1>
            <p className="text-xs sm:text-sm text-[#FFE4F0]/75 mt-0.5 truncate">
              Bem-vindo ao Deysiane Gestão.
            </p>
          </div>
        </div>
      </div>

      {/* HIGHLIGHTED 3D ACTION LAUNCHPAD: ADICIONAR CORRIDA & ADICIONAR GASTO */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <motion.button
          type="button"
          whileHover={{ y: -2 }}
          whileTap={{ y: 3 }}
          onClick={onOpenAddRide}
          className="btn-3d-pink group relative overflow-hidden rounded-2xl border border-[#FFE4F0]/35 p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <Icon3DRidePlus className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 drop-shadow-[0_8px_14px_rgba(0,0,0,0.45)] group-hover:scale-105 transition-transform" />
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFE4F0]/90">
                <Plus className="w-3 h-3" /> Ação principal
              </span>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white tracking-tight">
                Adicionar corrida
              </h2>
              <p className="text-xs text-[#FFE4F0]/85 mt-0.5 truncate">
                Registrar ganho na conta
              </p>
            </div>
          </div>
          <span className="shrink-0 w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white shadow-inner">
            <ArrowUpRight className="w-5 h-5" />
          </span>
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ y: -2 }}
          whileTap={{ y: 3 }}
          onClick={onOpenAddExpense}
          className="btn-3d-expense group relative overflow-hidden rounded-2xl border border-[#FF0080]/45 p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <Icon3DExpense className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 drop-shadow-[0_8px_14px_rgba(255,0,128,0.35)] group-hover:scale-105 transition-transform" />
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#FF2D87]">
                <Plus className="w-3 h-3" /> Controle de saída
              </span>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white tracking-tight">
                Adicionar gasto
              </h2>
              <p className="text-xs text-[#FFE4F0]/70 mt-0.5 truncate">
                Combustível, manutenção e mais
              </p>
            </div>
          </div>
          <span className="shrink-0 w-9 h-9 rounded-xl bg-[#FF0080]/15 border border-[#FF0080]/40 flex items-center justify-center text-[#FF2D87]">
            <ArrowDownRight className="w-5 h-5" />
          </span>
        </motion.button>
      </div>

      {/* Period Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1.5 rounded-2xl bg-[#111118] border border-white/10 overflow-x-auto shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)]">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                period === opt.id
                  ? 'chip-3d-active text-white'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {period === 'custom' && (
          <div className="flex items-center gap-2 text-xs min-w-0">
            <input
              type="date"
              aria-label="Data inicial"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="input-3d-well min-w-0 flex-1 sm:flex-none min-h-[40px] rounded-xl border border-white/15 px-3 text-white focus:outline-none focus:border-[#FF0080]"
            />
            <span className="text-white/45 shrink-0">até</span>
            <input
              type="date"
              aria-label="Data final"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="input-3d-well min-w-0 flex-1 sm:flex-none min-h-[40px] rounded-xl border border-white/15 px-3 text-white focus:outline-none focus:border-[#FF0080]"
            />
          </div>
        )}
      </div>

      {/* SURREAL 3D LUCRO LÍQUIDO HERO STAGE (No 3D car) */}
      <Tilt3DCard
        intensity={4}
        className="card-3d-hero rounded-3xl border border-[#FF0080]/50 p-6 sm:p-8 relative overflow-hidden"
      >
        {/* Sculptural 3D Ambient Rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 w-56 h-56 rounded-full border border-[#FF0080]/25 bg-gradient-to-br from-[#FF0080]/20 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -top-6 w-36 h-36 rounded-full border border-[#FFE4F0]/15"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 min-w-0">
            <div className="inline-flex items-center gap-2.5">
              <Icon3DCrown className="w-11 h-11 shrink-0 drop-shadow-[0_8px_16px_rgba(255,0,128,0.5)]" />
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FF2D87] block">
                  Painel Financeiro 3D
                </span>
                <span className="text-xs font-semibold text-[#FFE4F0]/85">
                  Lucro líquido · {range.label}
                </span>
              </div>
            </div>

            {loadingData ? (
              <div className="h-12 w-52 rounded-2xl bg-white/10 animate-pulse" />
            ) : (
              <div className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight drop-shadow-[0_6px_20px_rgba(255,0,128,0.45)]">
                <AnimatedCounter value={metrics.netProfitCents} />
              </div>
            )}

            <p className="text-xs sm:text-sm text-[#FFE4F0]/75 leading-relaxed">
              {metrics.grossCents > 0
                ? `Margem líquida de ${marginPct}% sobre o faturamento de ${range.label.toLowerCase()}`
                : 'Registre suas corridas e despesas para acompanhar seu lucro real'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:min-w-[340px]">
            <div className="input-3d-well rounded-2xl border border-emerald-500/25 p-4">
              <span className="text-[11px] text-white/65 flex items-center gap-1">
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                Faturamento bruto
              </span>
              <div className="mt-1.5 text-lg sm:text-xl font-extrabold text-white">
                <AnimatedCounter value={metrics.grossCents} />
              </div>
            </div>

            <div className="input-3d-well rounded-2xl border border-[#FF0080]/30 p-4">
              <span className="text-[11px] text-white/65 flex items-center gap-1">
                <ArrowDownRight className="w-3.5 h-3.5 text-[#FF2D87]" />
                Despesas totais
              </span>
              <div className="mt-1.5 text-lg sm:text-xl font-extrabold text-[#FFE4F0]">
                <AnimatedCounter value={metrics.expensesCents} />
              </div>
            </div>
          </div>
        </div>
      </Tilt3DCard>

      {/* 3D KPI DECK: Total de Corridas + Faturamento Bruto + Despesas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        <Tilt3DCard className="card-3d-surface rounded-2xl border border-[#FF0080]/30 p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[#FFE4F0]/80 block">Total de corridas</span>
              <span className="text-[11px] text-white/45">No período selecionado</span>
            </div>
            <Icon3DCar className="w-11 h-11 shrink-0 drop-shadow-[0_6px_12px_rgba(255,0,128,0.3)]" />
          </div>
          <div className="mt-4 text-3xl font-extrabold text-white">
            <AnimatedCounter value={metrics.ridesCount} isCurrency={false} />
          </div>
        </Tilt3DCard>

        <Tilt3DCard className="card-3d-surface rounded-2xl border border-white/12 p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-white/80 block">Entradas em corridas</span>
              <span className="text-[11px] text-white/45">Soma bruta ({range.label})</span>
            </div>
            <Icon3DWallet className="w-11 h-11 shrink-0 drop-shadow-[0_6px_12px_rgba(255,0,128,0.28)]" />
          </div>
          <div className="mt-4 text-2xl sm:text-3xl font-extrabold text-emerald-400">
            <AnimatedCounter value={metrics.grossCents} />
          </div>
        </Tilt3DCard>

        <Tilt3DCard className="card-3d-surface rounded-2xl border border-white/12 p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-white/80 block">Saídas e gastos</span>
              <span className="text-[11px] text-white/45">Total abatido ({range.label})</span>
            </div>
            <Icon3DExpense className="w-11 h-11 shrink-0 drop-shadow-[0_6px_12px_rgba(255,0,128,0.28)]" />
          </div>
          <div className="mt-4 text-2xl sm:text-3xl font-extrabold text-[#FF2D87]">
            <AnimatedCounter value={metrics.expensesCents} />
          </div>
        </Tilt3DCard>
      </div>

      {/* 3D Metas de Faturamento */}
      <Tilt3DCard intensity={4} className="card-3d-surface rounded-2xl border border-white/12 p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-white">Metas de Faturamento</h2>
            <p className="text-xs text-white/60 mt-0.5">
              Progresso em tempo real rumo aos seus objetivos
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="btn-3d-dark min-h-[38px] px-3.5 rounded-xl border border-white/15 text-xs font-semibold text-white hover:border-[#FF2D87]/60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Configurar metas
          </button>
        </div>

        {goalsProgress.length === 0 ? (
          <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-white/60">
            <span className="flex items-center gap-2 min-w-0">
              <Target className="w-4 h-4 text-[#FF2D87] shrink-0" />
              <span className="truncate">Defina sua meta diária, semanal, mensal ou de lucro</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-[#FF2D87] font-semibold hover:underline shrink-0 ml-2 cursor-pointer"
            >
              Criar meta
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {goalsProgress.slice(0, 4).map(({ goal, currentCents, pct }) => (
              <div key={goal.id} className="input-3d-well rounded-xl border border-white/10 p-3.5">
                <div className="flex items-center justify-between text-xs mb-2 gap-2">
                  <span className="font-semibold text-white flex items-center gap-1.5 truncate">
                    {pct >= 100 && <Crown className="w-3.5 h-3.5 text-[#FF2D87] shrink-0" />}
                    <span className="truncate">{goal.title}</span>
                  </span>
                  <span className="font-mono-num text-[#FFE4F0]/85 shrink-0">
                    {formatBRL(currentCents)} / {formatBRL(goal.targetCents)} ({pct}%)
                  </span>
                </div>
                <div className="h-3 rounded-full bg-[#060609] border border-white/10 overflow-hidden shadow-inner">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full rounded-full bg-gradient-to-r from-[#FF0080] via-[#FF2D87] to-[#FFE4F0] shadow-[0_0_12px_rgba(255,0,128,0.65)]"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Tilt3DCard>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.3 }}
        className="card-3d-surface rounded-2xl border border-white/12 p-5"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-white truncate">
              Movimentações recentes · {range.label}
            </h2>
            <p className="text-xs text-white/55 mt-0.5 truncate">
              Últimos lançamentos registrados no período
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('rides')}
            className="text-xs font-semibold text-[#FF2D87] hover:text-[#FFE4F0] transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ver histórico
          </button>
        </div>

        {loadingData ? (
          <div className="py-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : recentFeed.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-white/70">Nenhuma movimentação registrada neste período.</p>
            <p className="text-xs text-white/45 mt-1">
              Use os botões em destaque acima para registrar sua corrida ou gasto.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/8">
            {recentFeed.map((entry) => {
              const isRide = entry.kind === 'ride';
              return (
                <div
                  key={`${entry.kind}-${entry.item.id}`}
                  className="py-3.5 flex items-center justify-between gap-2 sm:gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-[0_4px_0_0_rgba(0,0,0,0.6)] ${
                        isRide
                          ? 'bg-gradient-to-br from-emerald-500/30 to-emerald-900/40 text-emerald-400 border border-emerald-500/40'
                          : 'bg-gradient-to-br from-[#FF0080]/30 to-[#4A0528]/50 text-[#FF2D87] border border-[#FF0080]/45'
                      }`}
                    >
                      {isRide ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownRight className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {isRide
                          ? `Corrida ${(entry.item as Ride).platform}`
                          : (entry.item as Expense).category}
                      </p>
                      <div className="flex items-center gap-1.5 text-xs text-white/55 truncate">
                        <span>{formatDateBR(entry.item.date)}</span>
                        {isRide && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{(entry.item as Ride).paymentMethod}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                    <span
                      className={`font-mono-num text-xs sm:text-base font-bold ${
                        isRide ? 'text-emerald-400' : 'text-[#FFE4F0]'
                      }`}
                    >
                      {isRide ? '+' : '-'} {formatBRL(entry.item.amountCents)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        isRide ? onEditRide(entry.item as Ride) : onEditExpense(entry.item as Expense)
                      }
                      aria-label="Editar lançamento"
                      className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-white/45 hover:text-white hover:bg-white/10 transition cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        isRide
                          ? onDeleteRide(entry.item as Ride)
                          : onDeleteExpense(entry.item as Expense)
                      }
                      aria-label="Excluir lançamento"
                      className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-white/45 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
};
