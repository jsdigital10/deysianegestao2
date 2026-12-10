import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import {
  Expense,
  ExpenseCategory,
  Goal,
  GoalType,
  PaymentMethod,
  Ride,
  RidePlatform,
  WorkSession,
} from '../types/finance';
import { dateTimeToMs } from '../utils/formatters';

function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export interface RideInput {
  amountCents: number;
  date: string;
  time: string;
  paymentMethod: PaymentMethod;
  platform: RidePlatform;
  notes?: string;
}

export interface ExpenseInput {
  amountCents: number;
  date: string;
  time: string;
  category: ExpenseCategory;
  description: string;
  paymentMethod?: PaymentMethod | '';
}

export interface GoalInput {
  goalType: GoalType;
  title: string;
  targetCents: number;
  active: boolean;
}

export function useFinanceData() {
  const { user, profile, authReady } = useAuth();
  const uid = user?.uid;
  const isReady = Boolean(authReady && uid && profile?.uid === uid);

  const [rides, setRides] = useState<Ride[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [workSessions, setWorkSessions] = useState<WorkSession[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!isReady || !uid) {
      setRides([]);
      setExpenses([]);
      setGoals([]);
      setWorkSessions([]);
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    let resolvedStreams = 0;
    const markResolved = () => {
      resolvedStreams += 1;
      if (resolvedStreams >= 4) {
        setLoadingData(false);
      }
    };

    const ridesPath = `users/${uid}/rides`;
    const ridesQ = query(collection(db, 'users', uid, 'rides'), where('uid', '==', uid), limit(2500));
    const unsubRides = onSnapshot(
      ridesQ,
      (snap) => {
        const list: Ride[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Ride, 'id'>),
        }));
        list.sort((a, b) => b.occurredAtMs - a.occurredAtMs);
        setRides(list);
        markResolved();
      },
      (error) => {
        markResolved();
        handleFirestoreError(error, OperationType.LIST, ridesPath);
      }
    );

    const expensesPath = `users/${uid}/expenses`;
    const expensesQ = query(collection(db, 'users', uid, 'expenses'), where('uid', '==', uid), limit(2500));
    const unsubExpenses = onSnapshot(
      expensesQ,
      (snap) => {
        const list: Expense[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Expense, 'id'>),
        }));
        list.sort((a, b) => b.occurredAtMs - a.occurredAtMs);
        setExpenses(list);
        markResolved();
      },
      (error) => {
        markResolved();
        handleFirestoreError(error, OperationType.LIST, expensesPath);
      }
    );

    const goalsPath = `users/${uid}/goals`;
    const goalsQ = query(collection(db, 'users', uid, 'goals'), where('uid', '==', uid), limit(50));
    const unsubGoals = onSnapshot(
      goalsQ,
      (snap) => {
        const list: Goal[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Goal, 'id'>),
        }));
        setGoals(list);
        markResolved();
      },
      (error) => {
        markResolved();
        handleFirestoreError(error, OperationType.LIST, goalsPath);
      }
    );

    const sessionsPath = `users/${uid}/workSessions`;
    const sessionsQ = query(collection(db, 'users', uid, 'workSessions'), where('uid', '==', uid), limit(500));
    const unsubSessions = onSnapshot(
      sessionsQ,
      (snap) => {
        const list: WorkSession[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WorkSession, 'id'>),
        }));
        list.sort((a, b) => b.startedAtMs - a.startedAtMs);
        setWorkSessions(list);
        markResolved();
      },
      (error) => {
        markResolved();
        handleFirestoreError(error, OperationType.LIST, sessionsPath);
      }
    );

    return () => {
      unsubRides();
      unsubExpenses();
      unsubGoals();
      unsubSessions();
    };
  }, [isReady, uid]);

  const activeSession = useMemo(
    () => workSessions.find((s) => s.status === 'active') || null,
    [workSessions]
  );

  // Rides CRUD
  const addRide = async (input: RideInput): Promise<Ride> => {
    if (!uid) throw new Error('Motorista não autenticado.');
    const id = generateDocId('ride');
    const occurredAtMs = dateTimeToMs(input.date, input.time);
    const notes = (input.notes || '').trim().slice(0, 400);
    const workSessionId = activeSession ? activeSession.id : '';
    const path = `users/${uid}/rides/${id}`;

    try {
      await setDoc(doc(db, 'users', uid, 'rides', id), {
        uid,
        amountCents: Math.round(input.amountCents),
        date: input.date,
        time: input.time,
        occurredAtMs,
        paymentMethod: input.paymentMethod,
        platform: input.platform,
        notes,
        workSessionId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        id,
        uid,
        amountCents: Math.round(input.amountCents),
        date: input.date,
        time: input.time,
        occurredAtMs,
        paymentMethod: input.paymentMethod,
        platform: input.platform,
        notes,
        workSessionId,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const updateRide = async (rideId: string, input: RideInput) => {
    if (!uid) throw new Error('Motorista não autenticado.');
    const occurredAtMs = dateTimeToMs(input.date, input.time);
    const notes = (input.notes || '').trim().slice(0, 400);
    const path = `users/${uid}/rides/${rideId}`;

    try {
      await updateDoc(doc(db, 'users', uid, 'rides', rideId), {
        amountCents: Math.round(input.amountCents),
        date: input.date,
        time: input.time,
        occurredAtMs,
        paymentMethod: input.paymentMethod,
        platform: input.platform,
        notes,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deleteRide = async (rideId: string) => {
    if (!uid) throw new Error('Motorista não autenticado.');
    const path = `users/${uid}/rides/${rideId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'rides', rideId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  // Expenses CRUD
  const addExpense = async (input: ExpenseInput): Promise<Expense> => {
    if (!uid) throw new Error('Motorista não autenticado.');
    const id = generateDocId('exp');
    const occurredAtMs = dateTimeToMs(input.date, input.time);
    const description = input.description.trim().slice(0, 240);
    const paymentMethod = input.paymentMethod || '';
    const path = `users/${uid}/expenses/${id}`;

    try {
      await setDoc(doc(db, 'users', uid, 'expenses', id), {
        uid,
        amountCents: Math.round(input.amountCents),
        date: input.date,
        time: input.time,
        occurredAtMs,
        category: input.category,
        description,
        paymentMethod,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        id,
        uid,
        amountCents: Math.round(input.amountCents),
        date: input.date,
        time: input.time,
        occurredAtMs,
        category: input.category,
        description,
        paymentMethod,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const updateExpense = async (expenseId: string, input: ExpenseInput) => {
    if (!uid) throw new Error('Motorista não autenticado.');
    const occurredAtMs = dateTimeToMs(input.date, input.time);
    const description = input.description.trim().slice(0, 240);
    const paymentMethod = input.paymentMethod || '';
    const path = `users/${uid}/expenses/${expenseId}`;

    try {
      await updateDoc(doc(db, 'users', uid, 'expenses', expenseId), {
        amountCents: Math.round(input.amountCents),
        date: input.date,
        time: input.time,
        occurredAtMs,
        category: input.category,
        description,
        paymentMethod,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deleteExpense = async (expenseId: string) => {
    if (!uid) throw new Error('Motorista não autenticado.');
    const path = `users/${uid}/expenses/${expenseId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'expenses', expenseId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  // Goals CRUD (deterministic doc id per goalType: daily, weekly, monthly, profit)
  const upsertGoal = async (input: GoalInput) => {
    if (!uid) throw new Error('Motorista não autenticado.');
    const goalId = `goal_${input.goalType}`;
    const existing = goals.find((g) => g.id === goalId);
    const path = `users/${uid}/goals/${goalId}`;
    const title = input.title.trim().slice(0, 80);

    try {
      if (existing) {
        await updateDoc(doc(db, 'users', uid, 'goals', goalId), {
          goalType: input.goalType,
          title,
          targetCents: Math.round(input.targetCents),
          active: input.active,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'users', uid, 'goals', goalId), {
          uid,
          goalType: input.goalType,
          title,
          targetCents: Math.round(input.targetCents),
          active: input.active,
          lastCelebratedPeriod: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, existing ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  };

  const markGoalCelebrated = async (goalId: string, periodKey: string) => {
    if (!uid) return;
    const path = `users/${uid}/goals/${goalId}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'goals', goalId), {
        lastCelebratedPeriod: periodKey.slice(0, 32),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deleteGoal = async (goalId: string) => {
    if (!uid) throw new Error('Motorista não autenticado.');
    const path = `users/${uid}/goals/${goalId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'goals', goalId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  // Work Sessions CRUD
  const startWorkSession = async (notes?: string) => {
    if (!uid) throw new Error('Motorista não autenticado.');
    if (activeSession) return activeSession;
    const id = generateDocId('session');
    const startedAtMs = Date.now();
    const path = `users/${uid}/workSessions/${id}`;

    try {
      await setDoc(doc(db, 'users', uid, 'workSessions', id), {
        uid,
        status: 'active',
        startedAtMs,
        durationMinutes: 0,
        revenueCents: 0,
        expensesCents: 0,
        ridesCount: 0,
        notes: (notes || '').trim().slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const finishWorkSession = async (session: WorkSession) => {
    if (!uid) throw new Error('Motorista não autenticado.');
    const endedAtMs = Date.now();
    const durationMinutes = Math.max(1, Math.round((endedAtMs - session.startedAtMs) / 60000));

    const sessionRides = rides.filter(
      (r) =>
        r.workSessionId === session.id ||
        (r.occurredAtMs >= session.startedAtMs && r.occurredAtMs <= endedAtMs)
    );
    const sessionExpenses = expenses.filter(
      (e) => e.occurredAtMs >= session.startedAtMs && e.occurredAtMs <= endedAtMs
    );

    const revenueCents = sessionRides.reduce((acc, r) => acc + r.amountCents, 0);
    const expensesCents = sessionExpenses.reduce((acc, e) => acc + e.amountCents, 0);
    const ridesCount = sessionRides.length;
    const path = `users/${uid}/workSessions/${session.id}`;

    try {
      await updateDoc(doc(db, 'users', uid, 'workSessions', session.id), {
        status: 'completed',
        endedAtMs,
        durationMinutes,
        revenueCents,
        expensesCents,
        ridesCount,
        notes: session.notes || '',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const deleteWorkSession = async (sessionId: string) => {
    if (!uid) throw new Error('Motorista não autenticado.');
    const path = `users/${uid}/workSessions/${sessionId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'workSessions', sessionId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  return {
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
  };
}
