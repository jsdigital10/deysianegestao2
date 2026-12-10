import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, firebaseProjectId, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserPreferences, UserProfile } from '../types/finance';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  preferences: UserPreferences | null;
  authReady: boolean;
  isNewAccountWelcome: boolean;
  dismissNewAccountWelcome: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (updates: Partial<Pick<UserProfile, 'fullName' | 'vehicleModel' | 'vehiclePlate' | 'city'>>) => Promise<void>;
  updatePreferences: (updates: Partial<Pick<UserPreferences, 'soundEnabled' | 'defaultPlatform' | 'defaultPaymentMethod'>>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function mapFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'O endereço de e-mail informado não é válido.';
    case 'auth/user-disabled':
      return 'Esta conta foi desativada.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou senha incorretos. Verifique seus dados.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já está cadastrado. Tente entrar na sua conta.';
    case 'auth/weak-password':
      return 'A senha deve ter pelo menos 6 caracteres.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.';
    case 'auth/network-request-failed':
      return 'Falha de conexão com a internet. Verifique sua rede.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return `Login por E-mail/Senha ainda não está ativado no Firebase Console (projeto "${firebaseProjectId}"). Ative em Authentication > Sign-in method > E-mail/senha.`;
    default:
      return error instanceof Error ? error.message : 'Erro ao autenticar. Tente novamente.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isNewAccountWelcome, setIsNewAccountWelcome] = useState(false);

  const ensureUserDocuments = async (firebaseUser: User, explicitFullName?: string) => {
    const uid = firebaseUser.uid;
    const userPath = `users/${uid}`;
    const userRef = doc(db, 'users', uid);

    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        const displayName =
          explicitFullName?.trim() ||
          firebaseUser.displayName?.trim() ||
          firebaseUser.email?.split('@')[0] ||
          'Motorista';
        const newProfile: UserProfile = {
          uid,
          fullName: displayName,
          email: firebaseUser.email || '',
          roleLabel: 'Motorista Particular',
        };
        await setDoc(userRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setProfile(newProfile);
      } else {
        setProfile(snap.data() as UserProfile);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }

    const prefPath = `users/${uid}/settings/preferences`;
    const prefRef = doc(db, 'users', uid, 'settings', 'preferences');
    try {
      const prefSnap = await getDoc(prefRef);
      if (!prefSnap.exists()) {
        const defaultPrefs: UserPreferences = {
          uid,
          soundEnabled: true,
          defaultPlatform: 'Particular',
          defaultPaymentMethod: 'Pix',
        };
        await setDoc(prefRef, {
          ...defaultPrefs,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setPreferences(defaultPrefs);
      } else {
        setPreferences(prefSnap.data() as UserPreferences);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, prefPath);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          await ensureUserDocuments(currentUser);
        } catch (err) {
          console.error('Erro ao carregar perfil:', err);
        }
      } else {
        setProfile(null);
        setPreferences(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const login = async (email: string, password: string) => {
    const cleanEmail = email.trim();
    const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
    await ensureUserDocuments(credential.user);
  };

  const register = async (fullName: string, email: string, password: string) => {
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    await updateProfile(credential.user, { displayName: cleanName });
    await ensureUserDocuments(credential.user, cleanName);
    setIsNewAccountWelcome(true);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const logout = async () => {
    await signOut(auth);
    setIsNewAccountWelcome(false);
  };

  const updateUserProfile = async (
    updates: Partial<Pick<UserProfile, 'fullName' | 'vehicleModel' | 'vehiclePlate' | 'city'>>
  ) => {
    if (!user) return;
    const uid = user.uid;
    const path = `users/${uid}`;
    try {
      const sanitized: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (updates.fullName !== undefined) sanitized.fullName = updates.fullName.trim().slice(0, 120);
      if (updates.vehicleModel !== undefined) sanitized.vehicleModel = updates.vehicleModel.trim().slice(0, 80);
      if (updates.vehiclePlate !== undefined) sanitized.vehiclePlate = updates.vehiclePlate.trim().toUpperCase().slice(0, 20);
      if (updates.city !== undefined) sanitized.city = updates.city.trim().slice(0, 80);

      await updateDoc(doc(db, 'users', uid), sanitized);
      if (updates.fullName) {
        await updateProfile(user, { displayName: updates.fullName.trim() });
      }
      setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const updatePreferences = async (
    updates: Partial<Pick<UserPreferences, 'soundEnabled' | 'defaultPlatform' | 'defaultPaymentMethod'>>
  ) => {
    if (!user) return;
    const uid = user.uid;
    const path = `users/${uid}/settings/preferences`;
    try {
      await updateDoc(doc(db, 'users', uid, 'settings', 'preferences'), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      setPreferences((prev) => (prev ? { ...prev, ...updates } : prev));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        preferences,
        authReady,
        isNewAccountWelcome,
        dismissNewAccountWelcome: () => setIsNewAccountWelcome(false),
        login,
        register,
        resetPassword,
        logout,
        updateUserProfile,
        updatePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  }
  return ctx;
}
