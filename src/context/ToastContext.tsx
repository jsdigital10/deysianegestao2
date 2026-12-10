import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Crown, X } from 'lucide-react';
import { playSoundEffect, SoundEffectType } from '../utils/sound';
import { useAuth } from '../context/AuthContext';

export type ToastVariant = 'success' | 'error' | 'goal' | 'info';

interface ToastItem {
  id: string;
  message: string;
  detail?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (
    message: string,
    options?: {
      variant?: ToastVariant;
      detail?: string;
      sound?: SoundEffectType | false;
      durationMs?: number;
    }
  ) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { preferences } = useAuth();
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (
      message: string,
      options?: {
        variant?: ToastVariant;
        detail?: string;
        sound?: SoundEffectType | false;
        durationMs?: number;
      }
    ) => {
      const variant = options?.variant || 'success';
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, detail: options?.detail, variant }]);

      const soundEnabled = preferences?.soundEnabled ?? true;
      if (options?.sound !== false) {
        const effect: SoundEffectType =
          options?.sound || (variant === 'error' ? 'error' : variant === 'goal' ? 'goal' : 'success');
        playSoundEffect(effect, soundEnabled);
      }

      const timeout = options?.durationMs ?? (variant === 'goal' ? 5500 : 3800);
      window.setTimeout(() => {
        removeToast(id);
      }, timeout);
    },
    [preferences?.soundEnabled, removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-2.5 pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((toast) => {
            const isGoal = toast.variant === 'goal';
            const isError = toast.variant === 'error';
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: -18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -14, scale: 0.96 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className={`pointer-events-auto relative overflow-hidden rounded-2xl border p-3.5 shadow-2xl backdrop-blur-xl flex items-start gap-3 ${
                  isGoal
                    ? 'border-[#FF0080] bg-gradient-to-r from-[#2D071D]/95 via-[#1A1A20]/95 to-[#140B14]/95 pink-glow-shadow'
                    : isError
                      ? 'border-red-500/45 bg-[#1E1216]/95'
                      : 'border-[#FF2D87]/35 bg-[#1A1A20]/95'
                }`}
              >
                <div
                  className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center ${
                    isGoal
                      ? 'bg-[#FF0080] text-white'
                      : isError
                        ? 'bg-red-500/20 text-red-400'
                        : 'bg-[#FF0080]/20 text-[#FF2D87]'
                  }`}
                >
                  {isGoal ? (
                    <Crown className="w-4 h-4" />
                  ) : isError ? (
                    <AlertCircle className="w-4 h-4" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-sm font-semibold text-white leading-snug">{toast.message}</p>
                  {toast.detail && (
                    <p className="mt-0.5 text-xs text-[#FFE4F0]/75 leading-snug">{toast.detail}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  aria-label="Fechar notificação"
                  className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-white/45 hover:text-white hover:bg-white/10 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast deve ser utilizado dentro de ToastProvider.');
  }
  return ctx;
}
