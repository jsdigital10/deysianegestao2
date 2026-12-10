import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Eye, EyeOff, Lock, Mail, User, ArrowRight, KeyRound, CheckCircle2, AlertCircle } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { mapFirebaseAuthError, useAuth } from '../context/AuthContext';
import { PWAInstallButton } from './PWAInstallButton';
import { Surreal3DStage } from './Surreal3DStage';

type AuthMode = 'login' | 'register' | 'reset';

export const AuthScreen: React.FC = () => {
  const { login, register, resetPassword } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resetSentMsg, setResetSentMsg] = useState('');

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg('');
    setResetSentMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setResetSentMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Informe um e-mail válido.');
      return;
    }

    if (mode === 'reset') {
      setLoading(true);
      try {
        await resetPassword(cleanEmail);
        setResetSentMsg('Enviamos um link de recuperação de senha para o seu e-mail.');
      } catch (err) {
        setErrorMsg(mapFirebaseAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setErrorMsg('Informe seu nome completo.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('A senha deve ter no mínimo 6 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('As senhas digitadas não conferem.');
        return;
      }
      setLoading(true);
      try {
        await register(fullName, cleanEmail, password);
      } catch (err) {
        setErrorMsg(mapFirebaseAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!password) {
      setErrorMsg('Digite sua senha para entrar.');
      return;
    }
    setLoading(true);
    try {
      await login(cleanEmail, password);
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-6 sm:py-10 z-10 overflow-x-hidden">
      {/* Live 3D Ambient Stage in background */}
      <div className="fixed inset-0 z-0 opacity-45 pointer-events-none" aria-hidden="true">
        <Surreal3DStage compact />
      </div>

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
        {/* Brand showcase column */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 flex flex-col items-center text-center"
        >
          <BrandLogo variant="hero" />
          <p className="mt-3 max-w-sm text-sm text-[#FFE4F0]/85 leading-relaxed">
            “Seu controle financeiro, sua direção para o sucesso.”
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-[#FFE4F0]/75">
            <span>Painel 3D</span>
            <span aria-hidden="true">·</span>
            <span>Lucro real</span>
            <span aria-hidden="true">·</span>
            <span>Relatórios PDF</span>
          </div>
          <div className="mt-5">
            <PWAInstallButton />
          </div>
        </motion.div>

        {/* Auth 3D Card (solid rgba surface without backdrop-blur over WebGL) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 w-full max-w-md mx-auto"
        >
          <div className="card-3d-surface rounded-3xl border border-[#FF0080]/35 p-6 sm:p-8 pink-glow-shadow">
            {mode !== 'reset' ? (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#08080B] border border-white/10 mb-6">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`min-h-[42px] rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    mode === 'login'
                      ? 'bg-gradient-to-b from-[#FF2D87] to-[#FF0080] text-white shadow-md shadow-[#FF0080]/30'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`min-h-[42px] rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    mode === 'register'
                      ? 'bg-gradient-to-b from-[#FF2D87] to-[#FF0080] text-white shadow-md shadow-[#FF0080]/30'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  Criar conta
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between mb-6 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2 text-white font-display font-semibold">
                  <KeyRound className="w-4 h-4 text-[#FF2D87]" />
                  <span>Recuperar senha</span>
                </div>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-xs font-medium text-[#FF2D87] hover:text-[#FFE4F0] transition cursor-pointer"
                >
                  Voltar ao login
                </button>
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.form
                key={mode}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleSubmit}
                className="space-y-4"
                noValidate
              >
                {mode === 'register' && (
                  <div>
                    <label htmlFor="auth-fullname" className="block text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
                      Nome completo
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-fullname"
                        type="text"
                        autoComplete="name"
                        required
                        maxLength={120}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ex: Deysiane Oliveira"
                        className="w-full min-h-[46px] rounded-xl bg-[#08080B] border border-white/15 pl-10 pr-4 text-base text-white placeholder:text-white/35 focus:outline-none focus:border-[#FF0080] focus:ring-2 focus:ring-[#FF0080]/25 transition"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
                    E-mail
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={180}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="motorista@exemplo.com"
                      className="w-full min-h-[46px] rounded-xl bg-[#08080B] border border-white/15 pl-10 pr-4 text-base text-white placeholder:text-white/35 focus:outline-none focus:border-[#FF0080] focus:ring-2 focus:ring-[#FF0080]/25 transition"
                    />
                  </div>
                </div>

                {mode !== 'reset' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="auth-password" className="block text-xs font-medium text-[#FFE4F0]/80">
                        Senha
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => switchMode('reset')}
                          className="text-xs font-medium text-[#FF2D87] hover:text-[#FFE4F0] transition cursor-pointer"
                        >
                          Esqueci minha senha
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className="w-full min-h-[46px] rounded-xl bg-[#08080B] border border-white/15 pl-10 pr-11 text-base text-white placeholder:text-white/35 focus:outline-none focus:border-[#FF0080] focus:ring-2 focus:ring-[#FF0080]/25 transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-white/50 hover:text-white transition cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {mode === 'register' && (
                  <div>
                    <label htmlFor="auth-confirm-password" className="block text-xs font-medium text-[#FFE4F0]/80 mb-1.5">
                      Confirmar senha
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repita a senha"
                        className="w-full min-h-[46px] rounded-xl bg-[#08080B] border border-white/15 pl-10 pr-4 text-base text-white placeholder:text-white/35 focus:outline-none focus:border-[#FF0080] focus:ring-2 focus:ring-[#FF0080]/25 transition"
                      />
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200 leading-relaxed"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {resetSentMsg && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200 leading-relaxed"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                    <span>{resetSentMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-3d-pink w-full min-h-[48px] mt-2 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <span className="inline-block w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>
                        {mode === 'login' && 'Entrar no Deysiane Gestão'}
                        {mode === 'register' && 'Criar conta segura'}
                        {mode === 'reset' && 'Enviar link de recuperação'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </motion.form>
            </AnimatePresence>

            <p className="mt-5 text-center text-[11px] text-white/50 leading-relaxed">
              Conta individual e privada. Seus registros financeiros ficam protegidos na nuvem com sincronização automática.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
