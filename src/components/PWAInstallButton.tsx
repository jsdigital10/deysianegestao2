import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { BrandLogo } from './BrandLogo';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF0080] to-[#FF2D87] text-white font-semibold shadow-lg shadow-[#FF0080]/25 hover:brightness-110 transition whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Instalar App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#FF0080]/40 bg-[#1A1A20]/90 text-[#FFE4F0] font-medium hover:border-[#FF0080] hover:bg-[#FF0080]/15 transition whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Smartphone className="w-4 h-4 text-[#FF2D87] shrink-0" />
        <span>{isIOS ? 'Instalar no iPhone' : 'Instalar na Tela Inicial'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Como instalar o aplicativo Deysiane Gestão"
        >
          <div className="w-full max-w-sm rounded-3xl border border-[#FF0080]/35 bg-[#1A1A20] p-6 pink-glow-shadow text-left">
            <div className="flex items-start justify-between gap-3">
              <BrandLogo variant="compact" />
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Fechar instruções"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-white">
              Instalar Deysiane Gestão
            </h3>
            {isIOS ? (
              <ol className="mt-3 space-y-2.5 text-sm text-white/80 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-mono-num font-bold text-[#FF2D87]">1.</span>
                  <span>
                    Toque no botão <strong className="text-white inline-flex items-center gap-1">Compartilhar <Share className="w-3.5 h-3.5 inline text-[#FF2D87]" /></strong> na barra do Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-num font-bold text-[#FF2D87]">2.</span>
                  <span>Role para baixo e toque em <strong className="text-white">Adicionar à Tela de Início</strong>.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-num font-bold text-[#FF2D87]">3.</span>
                  <span>Confirme o nome <strong className="text-[#FFE4F0]">Deysiane Gestão</strong> e toque em Adicionar.</span>
                </li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2.5 text-sm text-white/80 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-mono-num font-bold text-[#FF2D87]">1.</span>
                  <span>Abra o menu do navegador (três pontos no canto superior).</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-num font-bold text-[#FF2D87]">2.</span>
                  <span>Selecione <strong className="text-white">Instalar aplicativo</strong> ou <strong className="text-white">Adicionar à tela inicial</strong>.</span>
                </li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#FF0080] to-[#FF2D87] text-sm font-semibold text-white hover:brightness-110 transition"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
};
