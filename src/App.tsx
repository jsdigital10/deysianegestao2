import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Car,
  Fuel,
  Home,
  LogOut,
  Plus,
  User,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { UrbanBackdrop } from './components/UrbanBackdrop';
import { SplashScreen } from './components/SplashScreen';
import { AuthScreen } from './components/AuthScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { BrandLogo } from './components/BrandLogo';
import { PWAInstallButton } from './components/PWAInstallButton';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { ChartsAndReportsView } from './components/ChartsAndReportsView';
import { ProfileAndSettingsView } from './components/ProfileAndSettingsView';
import { RideModal } from './components/RideModal';
import { ExpenseModal } from './components/ExpenseModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ExpenseInput, RideInput, useFinanceData } from './hooks/useFinanceData';
import { AppSection, Expense, Ride, WorkSession } from './types/finance';
import { formatBRL, getLocalDateString, getPeriodRange } from './utils/formatters';

const NAV_ITEMS: Array<{
  id: AppSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Início', icon: Home },
  { id: 'rides', label: 'Corridas', icon: Car },
  { id: 'expenses', label: 'Gastos', icon: Fuel },
  { id: 'reports', label: 'Relatórios', icon: BarChart3 },
  { id: 'profile', label: 'Perfil', icon: User },
];

const AuthenticatedApp: React.FC = () => {
  const {
    user,
    profile,
    preferences,
    isNewAccountWelcome,
    dismissNewAccountWelcome,
    logout,
  } = useAuth();
  const { showToast } = useToast();
  const {
    rides,
    expenses,
    goals,
    workSessions,
    activeSession,
    loadingData,
    addRide,
    updateRide,
    deleteRide,
    addExpense,
    updateExpense,
    deleteExpense,
    upsertGoal,
    markGoalCelebrated,
    deleteGoal,
    startWorkSession,
    finishWorkSession,
    deleteWorkSession,
  } = useFinanceData();

  const [section, setSection] = useState<AppSection>('dashboard');
  const [rideModalOpen, setRideModalOpen] = useState(false);
  const [editingRide, setEditingRide] = useState<Ride | null>(null);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const [pendingDelete, setPendingDelete] = useState<
    | { type: 'ride'; item: Ride }
    | { type: 'expense'; item: Expense }
    | { type: 'goal'; id: string }
    | { type: 'session'; id: string }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  // Welcome message on first account creation
  useEffect(() => {
    if (isNewAccountWelcome) {
      showToast('Bem-vindo ao Deysiane Gestão!', {
        detail: 'Seus dados serão salvos automaticamente com segurança.',
        variant: 'goal',
        durationMs: 6000,
      });
      dismissNewAccountWelcome();
    }
  }, [isNewAccountWelcome, dismissNewAccountWelcome, showToast]);

  // Check goal completion when rides/expenses/goals change
  const checkGoalAchievements = async (addedRideCents: number) => {
    const activeGoals = goals.filter((g) => g.active && g.targetCents > 0);
    if (activeGoals.length === 0) return;

    const todayKey = getLocalDateString();
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    for (const goal of activeGoals) {
      const pType = goal.goalType === 'daily' ? 'today' : goal.goalType === 'weekly' ? 'week' : 'month';
      const periodId =
        goal.goalType === 'daily'
          ? `d_${todayKey}`
          : goal.goalType === 'weekly'
            ? `w_${getPeriodRange('week').startMs}`
            : `m_${monthKey}`;

      if (goal.lastCelebratedPeriod === periodId) continue;

      const range = getPeriodRange(pType);
      const revSum =
        rides
          .filter((r) => r.occurredAtMs >= range.startMs && r.occurredAtMs <= range.endMs)
          .reduce((a, r) => a + r.amountCents, 0) + addedRideCents;
      const expSum = expenses
        .filter((e) => e.occurredAtMs >= range.startMs && e.occurredAtMs <= range.endMs)
        .reduce((a, e) => a + e.amountCents, 0);

      const metric = goal.goalType === 'profit' ? revSum - expSum : revSum;
      if (metric >= goal.targetCents) {
        await markGoalCelebrated(goal.id, periodId);
        showToast('Meta alcançada!', {
          detail: `Parabéns! Você atingiu ${goal.title} (${formatBRL(goal.targetCents)}).`,
          variant: 'goal',
          sound: 'goal',
        });
      }
    }
  };

  const handleSaveRide = async (data: RideInput, editingId?: string) => {
    try {
      if (editingId) {
        await updateRide(editingId, data);
        showToast('Dados atualizados!', {
          detail: `Corrida de ${formatBRL(data.amountCents)} atualizada.`,
          variant: 'success',
          sound: 'success',
        });
      } else {
        await addRide(data);
        showToast(`Corrida adicionada com sucesso! + ${formatBRL(data.amountCents)}`, {
          detail: `${data.platform} · ${data.paymentMethod}`,
          variant: 'success',
          sound: 'ride',
        });
        await checkGoalAchievements(data.amountCents);
      }
    } catch (err) {
      showToast('Erro ao salvar!', {
        detail: err instanceof Error ? err.message : 'Tente novamente.',
        variant: 'error',
      });
      throw err;
    }
  };

  const handleSaveExpense = async (data: ExpenseInput, editingId?: string) => {
    try {
      if (editingId) {
        await updateExpense(editingId, data);
        showToast('Dados atualizados!', {
          detail: `${data.category} · ${formatBRL(data.amountCents)}`,
          variant: 'success',
          sound: 'success',
        });
      } else {
        await addExpense(data);
        showToast('Despesa registrada!', {
          detail: `${data.category} · - ${formatBRL(data.amountCents)}`,
          variant: 'info',
          sound: 'expense',
        });
      }
    } catch (err) {
      showToast('Erro ao salvar!', {
        detail: err instanceof Error ? err.message : 'Tente novamente.',
        variant: 'error',
      });
      throw err;
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      if (pendingDelete.type === 'ride') {
        await deleteRide(pendingDelete.item.id);
        showToast('Corrida excluída.', { variant: 'info' });
      } else if (pendingDelete.type === 'expense') {
        await deleteExpense(pendingDelete.item.id);
        showToast('Despesa excluída.', { variant: 'info' });
      } else if (pendingDelete.type === 'goal') {
        await deleteGoal(pendingDelete.id);
        showToast('Meta removida.', { variant: 'info' });
      } else if (pendingDelete.type === 'session') {
        await deleteWorkSession(pendingDelete.id);
        showToast('Jornada removida.', { variant: 'info' });
      }
      setPendingDelete(null);
    } catch {
      showToast('Erro ao excluir registro!', { variant: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const handleStartSession = async () => {
    try {
      await startWorkSession();
      showToast('Jornada iniciada!', {
        detail: 'Suas próximas corridas serão contabilizadas no turno.',
        variant: 'success',
      });
    } catch {
      showToast('Erro ao iniciar jornada!', { variant: 'error' });
    }
  };

  const handleFinishSession = async (session: WorkSession) => {
    try {
      await finishWorkSession(session);
      showToast('Jornada finalizada com sucesso!', {
        detail: 'Resumo salvo no seu histórico.',
        variant: 'success',
      });
    } catch {
      showToast('Erro ao finalizar jornada!', { variant: 'error' });
    }
  };

  const driverName = profile?.fullName || user?.displayName || 'Motorista';

  return (
    <div className="relative min-h-screen flex z-10">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[268px] lg:flex-col lg:fixed lg:inset-y-0 border-r border-white/10 bg-[#0A0A0E]/92 backdrop-blur-xl p-5 justify-between z-30">
        <div className="space-y-7">
          <BrandLogo variant="sidebar" />

          <nav aria-label="Navegação principal" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#FF0080]/25 to-[#FF2D87]/10 text-white border border-[#FF0080]/45 shadow-sm shadow-[#FF0080]/20'
                      : 'text-white/65 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#FF2D87]' : 'text-white/55'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-2 space-y-2.5 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                setEditingRide(null);
                setRideModalOpen(true);
              }}
              className="w-full min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#FF0080] to-[#FF2D87] text-xs font-semibold text-white flex items-center justify-center gap-2 shadow-lg shadow-[#FF0080]/30 hover:brightness-110 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Adicionar corrida</span>
            </button>
            <PWAInstallButton compact />
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{driverName}</p>
            <p className="text-[11px] text-white/45 truncate">Motorista Particular</p>
          </div>
          <button
            type="button"
            onClick={logout}
            aria-label="Sair da conta"
            className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-white/55 hover:text-red-300 hover:bg-red-500/10 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 lg:pl-[268px] pb-24 lg:pb-10 pt-safe">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {section === 'dashboard' && (
                <DashboardView
                  driverName={driverName}
                  rides={rides}
                  expenses={expenses}
                  goals={goals}
                  workSessions={workSessions}
                  activeSession={activeSession}
                  loadingData={loadingData}
                  onOpenAddRide={() => {
                    setEditingRide(null);
                    setRideModalOpen(true);
                  }}
                  onOpenAddExpense={() => {
                    setEditingExpense(null);
                    setExpenseModalOpen(true);
                  }}
                  onEditRide={(r) => {
                    setEditingRide(r);
                    setRideModalOpen(true);
                  }}
                  onDeleteRide={(r) => setPendingDelete({ type: 'ride', item: r })}
                  onEditExpense={(e) => {
                    setEditingExpense(e);
                    setExpenseModalOpen(true);
                  }}
                  onDeleteExpense={(e) => setPendingDelete({ type: 'expense', item: e })}
                  onStartSession={handleStartSession}
                  onFinishSession={handleFinishSession}
                  onNavigate={setSection}
                />
              )}

              {(section === 'rides' || section === 'expenses') && (
                <HistoryView
                  initialFilter={section === 'expenses' ? 'expenses' : 'rides'}
                  rides={rides}
                  expenses={expenses}
                  onOpenAddRide={() => {
                    setEditingRide(null);
                    setRideModalOpen(true);
                  }}
                  onOpenAddExpense={() => {
                    setEditingExpense(null);
                    setExpenseModalOpen(true);
                  }}
                  onEditRide={(r) => {
                    setEditingRide(r);
                    setRideModalOpen(true);
                  }}
                  onDeleteRide={(r) => setPendingDelete({ type: 'ride', item: r })}
                  onEditExpense={(e) => {
                    setEditingExpense(e);
                    setExpenseModalOpen(true);
                  }}
                  onDeleteExpense={(e) => setPendingDelete({ type: 'expense', item: e })}
                />
              )}

              {section === 'reports' && (
                <ChartsAndReportsView
                  driverName={driverName}
                  rides={rides}
                  expenses={expenses}
                />
              )}

              {section === 'profile' && (
                <ProfileAndSettingsView
                  rides={rides}
                  expenses={expenses}
                  goals={goals}
                  workSessions={workSessions}
                  activeSession={activeSession}
                  onUpsertGoal={upsertGoal}
                  onDeleteGoal={(id) => {
                    setPendingDelete({ type: 'goal', id });
                    return Promise.resolve();
                  }}
                  onStartSession={handleStartSession}
                  onFinishSession={handleFinishSession}
                  onDeleteSession={(id) => {
                    setPendingDelete({ type: 'session', id });
                    return Promise.resolve();
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Floating Action Button for adding rides */}
      <button
        type="button"
        onClick={() => {
          setEditingRide(null);
          setRideModalOpen(true);
        }}
        aria-label="Adicionar corrida"
        className="btn-3d-pink lg:hidden fixed right-4 bottom-20 z-40 w-13 h-13 rounded-2xl text-white flex items-center justify-center cursor-pointer"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Menu inferior"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0A0A0E]/96 border-t border-white/10 pb-safe"
      >
        <div className="grid grid-cols-5 h-15 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  active ? 'text-[#FF2D87]' : 'text-white/55 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals */}
      <RideModal
        open={rideModalOpen}
        editingRide={editingRide}
        defaultPlatform={preferences?.defaultPlatform || 'Uber'}
        defaultPaymentMethod={preferences?.defaultPaymentMethod || 'Pix'}
        onClose={() => {
          setRideModalOpen(false);
          setEditingRide(null);
        }}
        onSave={handleSaveRide}
      />

      <ExpenseModal
        open={expenseModalOpen}
        editingExpense={editingExpense}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Confirmar exclusão"
        description={
          pendingDelete?.type === 'ride'
            ? `Deseja realmente excluir esta corrida de ${formatBRL(pendingDelete.item.amountCents)}?`
            : pendingDelete?.type === 'expense'
              ? `Deseja realmente excluir esta despesa de ${formatBRL(pendingDelete.item.amountCents)}?`
              : 'Deseja realmente excluir este registro? Esta ação não pode ser desfeita.'
        }
        loading={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

const RootFlow: React.FC = () => {
  const { user, authReady } = useAuth();
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setSplashDone(true), prefersReduced ? 150 : 950);
    return () => window.clearTimeout(timer);
  }, []);

  if (!splashDone) {
    return <SplashScreen />;
  }

  if (!authReady) {
    return <SplashScreen message="Sincronizando seus dados com segurança..." />;
  }

  return user ? <AuthenticatedApp /> : <AuthScreen />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <div className="min-h-screen bg-[#08080B] text-white relative overflow-x-hidden">
            <UrbanBackdrop />
            <OfflineIndicator />
            <RootFlow />
          </div>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
