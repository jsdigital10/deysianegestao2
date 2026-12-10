import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Crown,
  Edit3,
  Play,
  Plus,
  Square,
  Target,
  Trash2,
} from 'lucide-react';
import {
  AppSection,
  Expense,
  Goal,
  PeriodFilter,
  Ride,
  WorkSession,
} from '../types/finance';
import {
  formatBRL,
  formatDateBR,
  formatDuration,
  getLocalDateString,
  getPeriodRange,
} from '../utils/formatters';
import { AnimatedCounter } from './AnimatedCounter';
import { BrandLogo } from './BrandLogo';
import { Surreal3DStage } from './Surreal3DStage';
import { Tilt3DCard } from './Tilt3DCard';
import {
  Icon3DCar,
  Icon3DChart,
  Icon3DClock,
  Icon3DCrown,
  Icon3DWallet,
} from './Icons3D';

interface DashboardViewProps {
  driverName: string;
  rides: Ride[];
  expenses: Expense[];
  goals: Goal[];
  workSessions: WorkSession[];
  activeSession: WorkSession | null;
  loadingData: boolean;
  onOpenAddRide: () => void;
  onOpenAddExpense: () => void;
  onEditRide: (ride: Ride) => void;
  onDeleteRide: (ride: Ride) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  onStartSession: () => Promise<void>;
  onFinishSession: (session: WorkSession) => Promise<void>;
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
  workSessions,
  activeSession,
  loadingData,
  onOpenAddRide,
  onOpenAddExpense,
  onEditRide,
  onDeleteRide,
  onEditExpense,
  onDeleteExpense,
  onStartSession,
  onFinishSession,
  onNavigate,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('today');
  const [customStart, setCustomStart] = useState(getLocalDateString());
  const [customEnd, setCustomEnd] = useState(getLocalDateString());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [sessionBusy, setSessionBusy] = useState(false);

  useEffect(() => {
    if (!activeSession) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, [activeSession]);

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
    const avgTicketCents = ridesCount > 0 ? Math.round(grossCents / ridesCount) : 0;
    const dailyAvgCents = Math.round(grossCents / Math.max(1, range.daysCount));

    let totalMinutes = 0;
    for (const s of workSessions) {
      const sEnd = s.status === 'active' ? nowMs : s.endedAtMs || s.startedAtMs;
      if (sEnd >= range.startMs && s.startedAtMs <= range.endMs) {
        const clampedStart = Math.max(s.startedAtMs, range.startMs);
        const clampedEnd = Math.min(sEnd, range.endMs);
        totalMinutes += Math.max(0, (clampedEnd - clampedStart) / 60000);
      }
    }
    const workedHours = totalMinutes / 60;
    const profitPerHourCents = workedHours >= 0.08 ? Math.round(netProfitCents / workedHours) : 0;

    return {
      grossCents,
      expensesCents,
      netProfitCents,
      ridesCount,
      avgTicketCents,
      dailyAvgCents,
      profitPerHourCents,
      workedMinutes: Math.round(totalMinutes),
    };
  }, [filteredRides, filteredExpenses, range, workSessions, nowMs]);

  const activeSessionLive = useMemo(() => {
    if (!activeSession) return null;
    const elapsedMin = Math.max(1, Math.round((nowMs - activeSession.startedAtMs) / 60000));
    const sessionRides = rides.filter(
      (r) => r.workSessionId === activeSession.id || r.occurredAtMs >= activeSession.startedAtMs
    );
    const sessionExpenses = expenses.filter((e) => e.occurredAtMs >= activeSession.startedAtMs);
    const revCents = sessionRides.reduce((a, r) => a + r.amountCents, 0);
    const expCents = sessionExpenses.reduce((a, e) => a + e.amountCents, 0);
    const netCents = revCents - expCents;
    const hourlyProfitCents = elapsedMin >= 5 ? Math.round(netCents / (elapsedMin / 60)) : netCents;
    return {
      elapsedMin,
      ridesCount: sessionRides.length,
      revCents,
      expCents,
      netCents,
      hourlyProfitCents,
    };
  }, [activeSession, nowMs, rides, expenses]);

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

  const handleToggleSession = async () => {
    if (sessionBusy) return;
    setSessionBusy(true);
    try {
      if (activeSession) {
        await onFinishSession(activeSession);
      } else {
        await onStartSession();
      }
    } finally {
      setSessionBusy(false);
    }
  };

  const firstName = driverName.trim().split(/\s+/)[0] || 'Motorista';

  return (
    <div className="space-y-6">
      {/* Top Greeting + 3D Action Triggers */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="lg:hidden shrink-0">
            <BrandLogo variant="compact" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-3xl font-bold text-white tracking-tight truncate">
              Olá, <span className="text-[#FF2D87]">{firstName}</span>!
            </h1>
            <p className="text-xs sm:text-sm text-[#FFE4F0]/70 mt-0.5 truncate">
              Bem-vindo ao Deysiane Gestão.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onOpenAddRide}
            className="btn-3d-pink min-h-[46px] px-4 sm:px-5 rounded-xl text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>+ Adicionar corrida</span>
          </button>
          <button
            type="button"
            onClick={onOpenAddExpense}
            className="btn-3d-dark min-h-[46px] px-4 rounded-xl border border-white/15 text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 hover:border-[#FF2D87]/60 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#FF2D87] shrink-0" />
            <span>+ Adicionar gasto</span>
          </button>
        </div>
      </div>

      {/* Period Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#14141B] border border-white/10 overflow-x-auto shadow-inner">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                period === opt.id
                  ? 'bg-gradient-to-b from-[#FF2D87] to-[#FF0080] text-white shadow-md shadow-[#FF0080]/30'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {period === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              aria-label="Data inicial"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="min-h-[40px] rounded-xl bg-[#14141B] border border-white/15 px-3 text-white focus:outline-none focus:border-[#FF0080]"
            />
            <span className="text-white/45">até</span>
            <input
              type="date"
              aria-label="Data final"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="min-h-[40px] rounded-xl bg-[#14141B] border border-white/15 px-3 text-white focus:outline-none focus:border-[#FF0080]"
            />
          </div>
        )}
      </div>

      {/* SURREAL 3D SHOWROOM + LUCRO LÍQUIDO HERO STAGE */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative rounded-3xl border border-[#FF0080]/45 bg-[#08080B] overflow-hidden pink-glow-shadow"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Interactive 3D Automotive Viewport */}
          <div className="lg:col-span-7 relative h-[220px] sm:h-[260px] lg:h-[310px] overflow-hidden bg-[#08080B]">
            <Surreal3DStage activeShift={Boolean(activeSession)} />
            {/* Clean non-blur bottom gradient fade for legibility */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#08080B] to-transparent"
            />
            <div className="pointer-events-none absolute top-3.5 left-4 flex items-center gap-2">
              <span className="text-[11px] font-display font-bold tracking-[0.16em] uppercase text-[#FFE4F0]/85 bg-[#08080B]/80 border border-[#FF0080]/35 px-3 py-1 rounded-lg">
                Painel 3D · {activeSession ? 'Em Corrida' : 'Pronto para Rodar'}
              </span>
            </div>
          </div>

          {/* Focal Lucro Líquido Readout */}
          <div className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between bg-gradient-to-br from-[#27071A] via-[#130811] to-[#0B0B10] border-t lg:border-t-0 lg:border-l border-[#FF0080]/30">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#FFE4F0]/85">
                  Lucro líquido · {range.label}
                </span>
                <Icon3DCrown className="w-10 h-10 shrink-0" />
              </div>

              {loadingData ? (
                <div className="mt-4 h-11 w-44 rounded-xl bg-white/10 animate-pulse" />
              ) : (
                <div className="mt-3 text-3xl sm:text-4xl font-extrabold text-white tracking-tight drop-shadow-[0_4px_16px_rgba(255,0,128,0.35)]">
                  <AnimatedCounter value={metrics.netProfitCents} />
                </div>
              )}

              <p className="mt-2 text-xs text-[#FFE4F0]/75 leading-relaxed">
                {metrics.grossCents > 0
                  ? `Margem líquida de ${Math.round((metrics.netProfitCents / metrics.grossCents) * 100)}% sobre o faturamento do período`
                  : 'Registre suas corridas para ver seu lucro em tempo real'}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#08080B]/75 border border-white/10 p-3">
                <span className="text-[11px] text-white/65 flex items-center gap-1">
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                  Faturamento bruto
                </span>
                <div className="mt-1 text-base sm:text-lg font-bold text-white">
                  <AnimatedCounter value={metrics.grossCents} />
                </div>
              </div>
              <div className="rounded-2xl bg-[#08080B]/75 border border-[#FF0080]/25 p-3">
                <span className="text-[11px] text-white/65 flex items-center gap-1">
                  <ArrowDownRight className="w-3.5 h-3.5 text-[#FF2D87]" />
                  Despesas totais
                </span>
                <div className="mt-1 text-base sm:text-lg font-bold text-[#FFE4F0]">
                  <AnimatedCounter value={metrics.expensesCents} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 3D SPATIAL KPI DECK */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <Tilt3DCard className="card-3d-surface rounded-2xl border border-white/10 p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-white/70">Corridas</span>
            <Icon3DCar className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-bold text-white">
            <AnimatedCounter value={metrics.ridesCount} isCurrency={false} />
          </div>
          <span className="mt-1.5 text-[11px] text-white/50">Total no período</span>
        </Tilt3DCard>

        <Tilt3DCard className="card-3d-surface rounded-2xl border border-white/10 p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-white/70">Ticket médio</span>
            <Icon3DChart className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
          </div>
          <div className="mt-3 text-xl sm:text-2xl font-bold text-white">
            <AnimatedCounter value={metrics.avgTicketCents} />
          </div>
          <span className="mt-1.5 text-[11px] text-white/50">Média por viagem</span>
        </Tilt3DCard>

        <Tilt3DCard className="card-3d-surface rounded-2xl border border-white/10 p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-white/70">Média diária</span>
            <Icon3DWallet className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
          </div>
          <div className="mt-3 text-xl sm:text-2xl font-bold text-white">
            <AnimatedCounter value={metrics.dailyAvgCents} />
          </div>
          <span className="mt-1.5 text-[11px] text-white/50">
            Base de {range.daysCount} {range.daysCount === 1 ? 'dia' : 'dias'}
          </span>
        </Tilt3DCard>

        <Tilt3DCard className="card-3d-surface rounded-2xl border border-white/10 p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-white/70">Lucro / hora</span>
            <Icon3DClock className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />
          </div>
          <div className="mt-3 text-xl sm:text-2xl font-bold text-white">
            <AnimatedCounter value={metrics.profitPerHourCents} />
          </div>
          <span className="mt-1.5 text-[11px] text-white/50">
            {metrics.workedMinutes > 0
              ? `${formatDuration(metrics.workedMinutes)} em jornada`
              : 'Inicie sua jornada'}
          </span>
        </Tilt3DCard>
      </div>

      {/* Work Session + Goals 3D Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Tilt3DCard intensity={5} className="lg:col-span-6 card-3d-surface rounded-2xl border border-white/10 p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-white">Controle de Jornada</h2>
              <p className="text-xs text-white/60 mt-0.5">
                {activeSession
                  ? 'Jornada ativa — corridas vinculadas ao turno'
                  : 'Calcule automaticamente seu lucro real por hora'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleSession}
              disabled={sessionBusy}
              className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
                activeSession
                  ? 'bg-white text-[#08080B] hover:bg-[#FFE4F0] shadow-lg'
                  : 'btn-3d-pink text-white'
              }`}
            >
              {activeSession ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Finalizar jornada</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Iniciar jornada</span>
                </>
              )}
            </button>
          </div>

          {activeSessionLive ? (
            <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <span className="text-[11px] text-white/55">Tempo ativo</span>
                <p className="mt-0.5 font-mono-num text-base font-bold text-[#FF2D87]">
                  {formatDuration(activeSessionLive.elapsedMin)}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-white/55">Faturamento</span>
                <p className="mt-0.5 font-mono-num text-base font-bold text-white">
                  {formatBRL(activeSessionLive.revCents)}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-white/55">Corridas</span>
                <p className="mt-0.5 font-mono-num text-base font-bold text-white">
                  {activeSessionLive.ridesCount}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-white/55">Lucro/hora est.</span>
                <p className="mt-0.5 font-mono-num text-base font-bold text-emerald-400">
                  {formatBRL(activeSessionLive.hourlyProfitCents)}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-white/60">
              <span className="truncate">
                {workSessions.length > 0
                  ? `Última jornada: ${formatDuration(workSessions[0].durationMinutes)} · ${formatBRL(workSessions[0].revenueCents)}`
                  : 'Nenhuma jornada registrada ainda'}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="text-[#FF2D87] font-medium hover:text-[#FFE4F0] transition shrink-0 ml-2 cursor-pointer"
              >
                Ver histórico
              </button>
            </div>
          )}
        </Tilt3DCard>

        <Tilt3DCard intensity={5} className="lg:col-span-6 card-3d-surface rounded-2xl border border-white/10 p-5 flex flex-col justify-between">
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
              className="btn-3d-dark min-h-[38px] px-3.5 rounded-xl border border-white/15 text-xs font-medium text-white hover:border-[#FF2D87]/60 whitespace-nowrap shrink-0 cursor-pointer"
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
            <div className="mt-4 space-y-3">
              {goalsProgress.slice(0, 3).map(({ goal, currentCents, pct }) => (
                <div key={goal.id}>
                  <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                    <span className="font-medium text-white flex items-center gap-1.5 truncate">
                      {pct >= 100 && <Crown className="w-3.5 h-3.5 text-[#FF2D87] shrink-0" />}
                      <span className="truncate">{goal.title}</span>
                    </span>
                    <span className="font-mono-num text-[#FFE4F0]/80 shrink-0">
                      {formatBRL(currentCents)} / {formatBRL(goal.targetCents)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#08080B] border border-white/10 overflow-hidden shadow-inner">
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
      </div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.3 }}
        className="card-3d-surface rounded-2xl border border-white/10 p-5"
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
              Use os botões acima para registrar sua primeira corrida ou despesa.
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
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-md ${
                        isRide
                          ? 'bg-gradient-to-br from-emerald-500/25 to-emerald-900/30 text-emerald-400 border border-emerald-500/35'
                          : 'bg-gradient-to-br from-[#FF0080]/25 to-[#4A0528]/40 text-[#FF2D87] border border-[#FF0080]/40'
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
                        <span aria-hidden="true">·</span>
                        <span>{entry.item.time}</span>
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
