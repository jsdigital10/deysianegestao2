import { Timestamp } from 'firebase/firestore';

export type PaymentMethod = 'Dinheiro' | 'Pix' | 'Cartão' | 'Outros';

export type RidePlatform = 'Uber' | '99' | 'InDrive' | 'Particular' | 'Outros';

export type ExpenseCategory =
  | 'Gasolina e combustível'
  | 'Alimentação'
  | 'Manutenção'
  | 'Lavagem'
  | 'Pedágio'
  | 'Estacionamento'
  | 'Seguro'
  | 'Aluguel do veículo'
  | 'Internet'
  | 'Outros';

export type GoalType = 'daily' | 'weekly' | 'monthly' | 'profit';

export type PeriodFilter = 'today' | 'yesterday' | 'week' | 'month' | 'year' | 'custom';

export type AppSection = 'dashboard' | 'rides' | 'expenses' | 'reports' | 'profile';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  roleLabel: string;
  vehicleModel?: string;
  vehiclePlate?: string;
  city?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Ride {
  id: string;
  uid: string;
  amountCents: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  occurredAtMs: number;
  paymentMethod: PaymentMethod;
  platform: RidePlatform;
  notes?: string;
  workSessionId?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Expense {
  id: string;
  uid: string;
  amountCents: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  occurredAtMs: number;
  category: ExpenseCategory;
  description: string;
  paymentMethod?: PaymentMethod | '';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Goal {
  id: string;
  uid: string;
  goalType: GoalType;
  title: string;
  targetCents: number;
  active: boolean;
  lastCelebratedPeriod?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WorkSession {
  id: string;
  uid: string;
  status: 'active' | 'completed';
  startedAtMs: number;
  endedAtMs?: number;
  durationMinutes: number;
  revenueCents: number;
  expensesCents: number;
  ridesCount: number;
  notes?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserPreferences {
  uid: string;
  soundEnabled: boolean;
  defaultPlatform: RidePlatform;
  defaultPaymentMethod: PaymentMethod;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const PLATFORMS: RidePlatform[] = ['Uber', '99', 'InDrive', 'Particular', 'Outros'];

export const PAYMENT_METHODS: PaymentMethod[] = ['Pix', 'Dinheiro', 'Cartão', 'Outros'];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Gasolina e combustível',
  'Alimentação',
  'Manutenção',
  'Lavagem',
  'Pedágio',
  'Estacionamento',
  'Seguro',
  'Aluguel do veículo',
  'Internet',
  'Outros',
];
