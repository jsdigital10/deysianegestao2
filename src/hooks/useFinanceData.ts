import { useEffect, useState } from 'react';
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
} from '../types/finance';
import { dateTimeToMs, getLocalTimeString } from '../utils/formatters';

function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export interface RideInput {
  amountCents: number;
  date: string;
  time?: string;
  paymentMethod: PaymentMethod;
  platform?: RidePlatform;
  notes?: string;
}

export interface ExpenseInput {
  amountCents: number;
  date: string;
  time?: string;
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
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!isReady || !uid) {
      setRides([]);
      setExpenses([]);
      setGoals([]);
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    let resolvedStreams = 0;
    const markResolved = () => {
      resolvedStreams += 1;
      if (resolvedStreams >= 3) {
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

    return () => {
      unsubRides();
      unsubExpenses();
      unsubGoals();
    };
  }, [isReady, uid]);

  // Rides CRUD
  const addRide = async (input: RideInput): Promise<Ride> => {
    if (!uid) throw new Error('Motorista não autenticado.');
    const id = generateDocId('ride');
    const resolvedTime = input.time || getLocalTimeString();
    const occurredAtMs = dateTimeToMs(input.date, resolvedTime);
    const notes = (input.notes || '').trim().slice(0, 400);
    const platform: RidePlatform = input.platform || 'Particular';
    const path = `users/${uid}/rides/${id}`;

    try {
      await setDoc(doc(db, 'users', uid, 'rides', id), {
        uid,
        amountCents: Math.round(input.amountCents),
        date: input.date,
        time: resolvedTime,
        occurredAtMs,
        paymentMethod: input.paymentMethod,
        platform,
        notes,
        workSessionId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        id,
        uid,
        amountCents: Math.round(input.amountCents),
        date: input.date,
        time: resolvedTime,
        occurredAtMs,
        paymentMethod: input.paymentMethod,
        platform,
        notes,
        workSessionId: '',
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const updateRide = async (rideId: string, input: RideInput) => {
    if (!uid) throw new Error('Motorista não autenticado.');
    const resolvedTime = input.time || getLocalTimeString();
    const occurredAtMs = dateTimeToMs(input.date, resolvedTime);
    const notes = (input.notes || '').trim().slice(0, 400);
    const platform: RidePlatform = input.platform || 'Particular';
    const path = `users/${uid}/rides/${rideId}`;

    try {
      await updateDoc(doc(db, 'users', uid, 'rides', rideId), {
        amountCents: Math.round(input.amountCents),
        date: input.date,
        time: resolvedTime,
        occurredAtMs,
        paymentMethod: input.paymentMethod,
        platform,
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
    const resolvedTime = input.time || getLocalTimeString();
    const occurredAtMs = dateTimeToMs(input.date, resolvedTime);
    const description = input.description.trim().slice(0, 240);
    const paymentMethod = input.paymentMethod || '';
    const path = `users/${uid}/expenses/${id}`;

    try {
      await setDoc(doc(db, 'users', uid, 'expenses', id), {
        uid,
        amountCents: Math.round(input.amountCents),
        date: input.date,
        time: resolvedTime,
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
        time: resolvedTime,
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
    const resolvedTime = input.time || getLocalTimeString();
    const occurredAtMs = dateTimeToMs(input.date, resolvedTime);
    const description = input.description.trim().slice(0, 240);
    const paymentMethod = input.paymentMethod || '';
    const path = `users/${uid}/expenses/${expenseId}`;

    try {
      await updateDoc(doc(db, 'users', uid, 'expenses', expenseId), {
        amountCents: Math.round(input.amountCents),
        date: input.date,
        time: resolvedTime,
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

  // Goals CRUD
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

  return {
    rides,
    expenses,
    goals,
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
  };
}
