import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Car,
  Check,
  Clock,
  Crown,
  LogOut,
  Play,
  Square,
  Target,
  Trash2,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  Expense,
  Goal,
  GoalType,
  PAYMENT_METHODS,
  PaymentMethod,
  PLATFORMS,
  Ride,
  RidePlatform,
  WorkSession,
} from '../types/finance';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  centsToInputString,
  formatBRL,
  formatDuration,
  getPeriodRange,
  parseBRLInputToCents,
} from '../utils/formatters';
import { GoalInput } from '../hooks/useFinanceData';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { playSoundEffect } from '../utils/sound';

interface ProfileAndSettingsViewProps {
  rides: Ride[];
  expenses: Expense[];
  goals: Goal[];
  workSessions: WorkSession[];
  activeSession: WorkSession | null;
  onUpsertGoal: (input: GoalInput) => Promise<void>;
  onDeleteGoal: (goalId: string) => Promise<void>;
  onStartSession: () => Promise<void>;
  onFinishSession: (session: WorkSession) => Promise<void>;
  onDeleteSession: (sessionId: string) => Promise<void>;
}

const GOAL_DEFS: Array<{ type: GoalType; defaultTitle: string; subtitle: string }> = [
  { type: 'daily', defaultTitle: 'Meta diária', subtitle: 'Faturamento bruto de hoje' },
  { type: 'weekly', defaultTitle: 'Meta semanal', subtitle: 'Faturamento bruto da semana' },
  { type: 'monthly', defaultTitle: 'Meta mensal', subtitle: 'Faturamento bruto do mês' },
  { type: 'profit', defaultTitle: 'Meta de lucro mensal', subtitle: 'Lucro líquido no mês' },
];

export const ProfileAndSettingsView: React.FC<ProfileAndSettingsViewProps> = ({
  rides,
  expenses,
  goals,
  workSessions,
  activeSession,
  onUpsertGoal,
  onDeleteGoal,
  onStartSession,
  onFinishSession,
  onDeleteSession,
}) => {
  const { user, profile, preferences, updateUserProfile, updatePreferences, logout } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [vehicleModel, setVehicleModel] = useState(profile?.vehicleModel || '');
  const [vehiclePlate, setVehiclePlate] = useState(profile?.vehiclePlate || '');
  const [city, setCity] = useState(profile?.city || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [goalInputs, setGoalInputs] = useState<Record<GoalType, string>>(() => {
    const initial: Record<GoalType, string> = {
      daily: '',
      weekly: '',
      monthly: '',
      profit: '',
    };
    for (const g of goals) {
      initial[g.goalType] = centsToInputString(g.targetCents);
    }
    return initial;
  });

  React.useEffect(() => {
    setFullName(profile?.fullName || '');
    setVehicleModel(profile?.vehicleModel || '');
    setVehiclePlate(profile?.vehiclePlate || '');
    setCity(profile?.city || '');
  }, [profile]);

  React.useEffect(() => {
    setGoalInputs((prev) => {
      const next = { ...prev };
      for (const g of goals) {
        next[g.goalType] = centsToInputString(g.targetCents);
      }
      return next;
    });
  }, [goals]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      showToast('O nome completo precisa ter ao menos 2 caracteres.', { variant: 'error' });
      return;
    }
    setSavingProfile(true);
    try {
      await updateUserProfile({ fullName, vehicleModel, vehiclePlate, city });
      showToast('Dados atualizados!', { variant: 'success' });
    } catch {
      showToast('Erro ao salvar perfil!', { variant: 'error' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveGoal = async (type: GoalType, defaultTitle: string) => {
    const cents = parseBRLInputToCents(goalInputs[type] || '');
    if (cents < 100) {
      showToast('Informe um valor de meta válido (mínimo R$ 1,00).', { variant: 'error' });
      return;
    }
    try {
      await onUpsertGoal({
        goalType: type,
        title: defaultTitle,
        targetCents: cents,
        active: true,
      });
      showToast('Dados atualizados!', {
        detail: `${defaultTitle}: ${formatBRL(cents)}`,
        variant: 'success',
      });
    } catch {
      showToast('Erro ao salvar meta!', { variant: 'error' });
    }
  };

  const handleToggleSound = async () => {
    const nextSound = !(preferences?.soundEnabled ?? true);
    try {
      await updatePreferences({ soundEnabled: nextSound });
      if (nextSound) {
        playSoundEffect('success', true);
      }
      showToast(nextSound ? 'Sons ativados!' : 'Sons desativados.', {
        sound: false,
        variant: 'info',
      });
    } catch {
      showToast('Erro ao atualizar preferência!', { variant: 'error' });
    }
  };

  const goalStats = useMemo(() => {
    const out: Record<GoalType, { currentCents: number; goal?: Goal }> = {
      daily: { currentCents: 0 },
      weekly: { currentCents: 0 },
      monthly: { currentCents: 0 },
      profit: { currentCents: 0 },
    };

    for (const def of GOAL_DEFS) {
      const pKey = def.type === 'daily' ? 'today' : def.type === 'weekly' ? 'week' : 'month';
      const r = getPeriodRange(pKey);
      const rev = rides
        .filter((item) => item.occurredAtMs >= r.startMs && item.occurredAtMs <= r.endMs)
        .reduce((a, b) => a + b.amountCents, 0);
      const exp = expenses
        .filter((item) => item.occurredAtMs >= r.startMs && item.occurredAtMs <= r.endMs)
        .reduce((a, b) => a + b.amountCents, 0);

      out[def.type] = {
        currentCents: def.type === 'profit' ? Math.max(0, rev - exp) : rev,
        goal: goals.find((g) => g.goalType === def.type),
      };
    }
    return out;
  }, [rides, expenses, goals]);

  return (
    <div className="space-y-6">
      {/* Profile & Brand Header */}
      <div className="card-3d-hero rounded-3xl border border-[#FF0080]/35 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <BrandLogo variant="sidebar" />
          <div className="sm:border-l sm:border-white/10 sm:pl-4 min-w-0">
            <h1 className="font-display text-xl font-bold text-white truncate">
              {profile?.fullName || user?.displayName || 'Motorista'}
            </h1>
            <p className="text-xs text-[#FFE4F0]/70 mt-0.5 truncate">{user?.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={logout}
            className="min-h-[40px] px-4 rounded-xl border border-red-500/35 bg-red-500/15 text-xs font-semibold text-red-200 inline-flex items-center gap-2 hover:bg-red-500/25 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair da conta</span>
          </button>
        </div>
      </div>

      {/* Grid: Driver Profile + App Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Driver Profile Form */}
        <motion.form
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 card-3d-surface rounded-2xl border border-white/10 p-5 space-y-4"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <User className="w-4 h-4 text-[#FF2D87]" />
            <h2 className="font-display text-base font-bold text-white">Dados do Motorista</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="prof-name" className="block text-xs text-[#FFE4F0]/75 mb-1">
                Nome completo
              </label>
              <input
                id="prof-name"
                type="text"
                required
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-[#08080B] border border-white/15 px-3.5 text-sm text-white focus:outline-none focus:border-[#FF0080]"
              />
            </div>

            <div>
              <label htmlFor="prof-car" className="block text-xs text-[#FFE4F0]/75 mb-1">
                Veículo (opcional)
              </label>
              <input
                id="prof-car"
                type="text"
                maxLength={80}
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                placeholder="Ex: Chevrolet Onix Preto"
                className="w-full min-h-[42px] rounded-xl bg-[#08080B] border border-white/15 px-3.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#FF0080]"
              />
            </div>

            <div>
              <label htmlFor="prof-plate" className="block text-xs text-[#FFE4F0]/75 mb-1">
                Placa (opcional)
              </label>
              <input
                id="prof-plate"
                type="text"
                maxLength={20}
                value={vehiclePlate}
                onChange={(e) => setVehiclePlate(e.target.value)}
                placeholder="Ex: ABC-1D23"
                className="w-full min-h-[42px] rounded-xl bg-[#08080B] border border-white/15 px-3.5 text-sm text-white placeholder:text-white/30 uppercase focus:outline-none focus:border-[#FF0080]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="prof-city" className="block text-xs text-[#FFE4F0]/75 mb-1">
                Cidade de atuação (opcional)
              </label>
              <input
                id="prof-city"
                type="text"
                maxLength={80}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Ex: São Paulo - SP"
                className="w-full min-h-[42px] rounded-xl bg-[#08080B] border border-white/15 px-3.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#FF0080]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="min-h-[42px] px-5 rounded-xl btn-3d-pink text-xs font-semibold text-white inline-flex items-center gap-2 transition cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{savingProfile ? 'Salvando...' : 'Salvar perfil'}</span>
          </button>
        </motion.form>

        {/* Settings & Sounds */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="lg:col-span-5 card-3d-surface rounded-2xl border border-white/10 p-5 space-y-4"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <Car className="w-4 h-4 text-[#FF2D87]" />
            <h2 className="font-display text-base font-bold text-white">Configurações</h2>
          </div>

          {/* Sound Toggle */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#08080B] border border-white/10">
            <div className="flex items-center gap-3">
              {preferences?.soundEnabled ?? true ? (
                <Volume2 className="w-5 h-5 text-[#FF2D87]" />
              ) : (
                <VolumeX className="w-5 h-5 text-white/40" />
              )}
              <div>
                <p className="text-sm font-semibold text-white">Notificações sonoras</p>
                <p className="text-xs text-white/55">Sons ao salvar corridas e atingir metas</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={preferences?.soundEnabled ?? true}
              onClick={handleToggleSound}
              className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
                preferences?.soundEnabled ?? true ? 'bg-[#FF0080]' : 'bg-white/20'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  preferences?.soundEnabled ?? true ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Default Platform */}
          <div>
            <label htmlFor="pref-platform" className="block text-xs text-[#FFE4F0]/75 mb-1.5">
              Plataforma padrão ao adicionar corrida
            </label>
            <select
              id="pref-platform"
              value={preferences?.defaultPlatform || 'Uber'}
              onChange={(e) =>
                updatePreferences({ defaultPlatform: e.target.value as RidePlatform }).then(() =>
                  showToast('Plataforma padrão atualizada!')
                )
              }
              className="w-full min-h-[42px] rounded-xl bg-[#08080B] border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-[#FF0080]"
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Default Payment */}
          <div>
            <label htmlFor="pref-payment" className="block text-xs text-[#FFE4F0]/75 mb-1.5">
              Pagamento padrão ao adicionar corrida
            </label>
            <select
              id="pref-payment"
              value={preferences?.defaultPaymentMethod || 'Pix'}
              onChange={(e) =>
                updatePreferences({ defaultPaymentMethod: e.target.value as PaymentMethod }).then(() =>
                  showToast('Pagamento padrão atualizado!')
                )
              }
              className="w-full min-h-[42px] rounded-xl bg-[#08080B] border border-white/15 px-3 text-sm text-white focus:outline-none focus:border-[#FF0080]"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </motion.div>
      </div>

      {/* Metas de Faturamento */}
      <div className="card-3d-surface rounded-2xl border border-white/10 p-5 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-white/10">
          <Target className="w-4 h-4 text-[#FF2D87]" />
          <div>
            <h2 className="font-display text-base font-bold text-white">Metas de Faturamento</h2>
            <p className="text-xs text-white/55">
              Salvas na nuvem. Você recebe uma comemoração especial ao bater cada meta.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GOAL_DEFS.map((def) => {
            const stat = goalStats[def.type];
            const target = stat.goal?.targetCents || 0;
            const pct = target > 0 ? Math.min(100, Math.round((stat.currentCents / target) * 100)) : 0;

            return (
              <div
                key={def.type}
                className="rounded-2xl bg-[#08080B] border border-white/10 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      {pct >= 100 && <Crown className="w-4 h-4 text-[#FF2D87]" />}
                      {def.defaultTitle}
                    </h3>
                    <p className="text-xs text-white/55">{def.subtitle}</p>
                  </div>
                  {stat.goal && (
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(stat.goal!.id)}
                      aria-label={`Remover ${def.defaultTitle}`}
                      className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-white/40 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {target > 0 && (
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-mono-num text-white/80">
                        {formatBRL(stat.currentCents)}
                      </span>
                      <span className="font-mono-num text-[#FF2D87] font-semibold">
                        Meta {formatBRL(target)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-[#FF0080] to-[#FF2D87] transition-all duration-500"
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono-num text-[#FF2D87]">
                      R$
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Valor da ${def.defaultTitle}`}
                      value={goalInputs[def.type] || ''}
                      onChange={(e) =>
                        setGoalInputs((prev) => ({ ...prev, [def.type]: e.target.value }))
                      }
                      placeholder="Ex: 350,00"
                      className="w-full min-h-[40px] rounded-xl bg-[#121218] border border-white/15 pl-9 pr-3 font-mono-num text-sm text-white focus:outline-none focus:border-[#FF0080]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSaveGoal(def.type, def.defaultTitle)}
                    className="min-h-[40px] px-4 rounded-xl bg-[#FF0080]/20 border border-[#FF0080]/45 text-xs font-semibold text-white hover:bg-[#FF0080] transition whitespace-nowrap cursor-pointer"
                  >
                    Salvar meta
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Histórico de Jornadas */}
      <div className="card-3d-surface rounded-2xl border border-white/10 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#FF2D87]" />
            <div>
              <h2 className="font-display text-base font-bold text-white">Histórico de Jornadas</h2>
              <p className="text-xs text-white/55">Turnos registrados e lucro por hora</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => (activeSession ? onFinishSession(activeSession) : onStartSession())}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition cursor-pointer ${
              activeSession
                ? 'bg-white text-[#08080B] hover:bg-[#FFE4F0]'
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

        {workSessions.length === 0 ? (
          <p className="py-6 text-center text-xs text-white/55">
            Nenhuma jornada registrada ainda. Clique em “Iniciar jornada” ao começar a dirigir.
          </p>
        ) : (
          <div className="divide-y divide-white/8">
            {workSessions.slice(0, 15).map((s) => {
              const startStr = new Date(s.startedAtMs).toLocaleString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
              });
              const endStr = s.endedAtMs
                ? new Date(s.endedAtMs).toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Em andamento';
              const net = s.revenueCents - s.expensesCents;
              const hours = Math.max(0.05, s.durationMinutes / 60);
              const hourly = s.status === 'completed' ? Math.round(net / hours) : 0;

              return (
                <div
                  key={s.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {startStr} → {endStr}
                    </p>
                    <p className="text-xs text-white/55 mt-0.5">
                      {s.status === 'active'
                        ? 'Turno em andamento'
                        : `${formatDuration(s.durationMinutes)} · ${s.ridesCount} corridas`}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {s.status === 'completed' && (
                      <div className="text-right">
                        <div className="font-mono-num text-sm font-bold text-white">
                          {formatBRL(s.revenueCents)}
                        </div>
                        <div className="font-mono-num text-[11px] text-[#FF2D87]">
                          {formatBRL(hourly)}/h líquido
                        </div>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteSession(s.id)}
                      aria-label="Excluir jornada"
                      className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-white/40 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
