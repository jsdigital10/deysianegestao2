import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Ocorreu um erro inesperado na aplicação.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary capturou erro:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMsg = 'Não foi possível concluir a operação solicitada.';
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendlyMsg = `Erro de sincronização (${parsed.operationType || 'operação'}): ${parsed.error}`;
        }
      } catch {
        if (this.state.errorMessage) {
          friendlyMsg = this.state.errorMessage;
        }
      }

      return (
        <div className="min-h-screen bg-[#08080B] text-white flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-3xl border border-[#FF0080]/30 bg-[#1A1A20]/90 p-7 text-center pink-glow-shadow">
            <BrandLogo variant="compact" className="justify-center mb-6" />
            <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-[#FF0080]/15 border border-[#FF0080]/40 flex items-center justify-center text-[#FF2D87]">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              Algo interrompeu sua sessão
            </h2>
            <p className="mt-2 text-sm text-white/70 break-words">{friendlyMsg}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF0080] to-[#FF2D87] px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110 transition whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Recarregar aplicativo
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
