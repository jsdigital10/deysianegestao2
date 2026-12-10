import React from 'react';

export const OFFICIAL_BRAND_IMAGE = '/assets/aistudio/d07db331-1823-4d12-bb5b-301b2d6ddc2d_fc877455.jpeg';

interface BrandLogoProps {
  variant?: 'hero' | 'compact' | 'sidebar' | 'icon';
  showSubtitle?: boolean;
  className?: string;
}

export const SimplifiedCrownDIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="dgPinkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FF5CB0" />
        <stop offset="55%" stopColor="#FF0080" />
        <stop offset="100%" stopColor="#C90063" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="16" fill="#08080B" stroke="#FF0080" strokeWidth="2.5" />
    <path
      d="M21 23 L19 14 L26 18.5 L32 11.5 L38 18.5 L45 14 L43 23 Z"
      fill="url(#dgPinkGrad)"
      stroke="#FFE4F0"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <rect x="21" y="24.5" width="22" height="2.6" rx="1.3" fill="#FF2D87" />
    <path
      d="M22 30 H32.5 C40.5 30 45.5 34.8 45.5 42 C45.5 49.2 40.5 54 32.5 54 H22 Z M27.5 34.5 V49.5 H32 C37.2 49.5 40 46.5 40 42 C40 37.5 37.2 34.5 32 34.5 Z"
      fill="#FFFFFF"
      stroke="#FF0080"
      strokeWidth="1"
    />
  </svg>
);

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'compact',
  showSubtitle = true,
  className = '',
}) => {
  if (variant === 'icon') {
    return <SimplifiedCrownDIcon className={className} />;
  }

  if (variant === 'hero') {
    return (
      <div className={`flex flex-col items-center text-center ${className}`}>
        <div className="relative p-1.5 rounded-3xl bg-gradient-to-br from-[#FF0080] via-[#FF2D87]/60 to-[#08080B] pink-glow-shadow">
          <div className="relative overflow-hidden rounded-[20px] bg-[#08080B] border border-white/10">
            <img
              src={OFFICIAL_BRAND_IMAGE}
              alt="Logomarca Oficial Deysiane Gestão"
              referrerPolicy="no-referrer"
              className="w-36 h-36 sm:w-44 sm:h-44 object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#08080B]/90 via-[#08080B]/40 to-transparent" />
            <div className="absolute bottom-1.5 inset-x-2 flex items-center justify-center">
              <span className="text-[10px] font-display font-bold tracking-[0.22em] uppercase text-[#FFE4F0] drop-shadow">
                DEYSIANE GESTÃO
              </span>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-white">
            DEYSIANE <span className="text-[#FF2D87]">GESTÃO</span>
          </h1>
          {showSubtitle && (
            <p className="mt-1 text-xs sm:text-sm text-[#FFE4F0]/75 tracking-wide">
              Motorista Particular · Gestão Financeira
            </p>
          )}
        </div>
      </div>
    );
  }

  if (variant === 'sidebar') {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <div className="relative shrink-0 w-12 h-12 rounded-2xl p-[1.5px] bg-gradient-to-br from-[#FF0080] to-[#FF2D87]/30 shadow-lg shadow-[#FF0080]/20">
          <img
            src={OFFICIAL_BRAND_IMAGE}
            alt="Deysiane Gestão"
            referrerPolicy="no-referrer"
            className="w-full h-full rounded-[14px] object-cover"
          />
        </div>
        <div className="min-w-0">
          <div className="font-display font-extrabold text-base leading-tight text-white tracking-tight truncate">
            DEYSIANE <span className="text-[#FF2D87]">GESTÃO</span>
          </div>
          {showSubtitle && (
            <div className="text-[11px] text-[#FFE4F0]/65 truncate">
              Motorista Particular
            </div>
          )}
        </div>
      </div>
    );
  }

  // compact
  return (
    <div className={`flex items-center gap-2.5 shrink-0 ${className}`}>
      <div className="relative shrink-0 w-9 h-9 rounded-xl p-[1.5px] bg-gradient-to-br from-[#FF0080] to-[#FF2D87]/40">
        <img
          src={OFFICIAL_BRAND_IMAGE}
          alt="Deysiane Gestão"
          referrerPolicy="no-referrer"
          className="w-full h-full rounded-[10px] object-cover"
        />
      </div>
      <span className="font-display font-extrabold text-base sm:text-lg tracking-tight text-white whitespace-nowrap">
        DEYSIANE <span className="text-[#FF2D87]">GESTÃO</span>
      </span>
    </div>
  );
};
