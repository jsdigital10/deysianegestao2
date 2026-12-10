import React from 'react';

/**
 * Custom 3D-rendered metallic & neon-pink icon medallions
 * Giving dashboard items authentic 3D sculptural depth.
 */

export const Icon3DCrown: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="c3d_bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#3B0823" />
        <stop offset="100%" stopColor="#12060E" />
      </linearGradient>
      <linearGradient id="c3d_pink" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#FFE4F0" />
        <stop offset="35%" stopColor="#FF2D87" />
        <stop offset="100%" stopColor="#A60053" />
      </linearGradient>
    </defs>
    <rect x="4" y="6" width="56" height="54" rx="16" fill="#5E0030" />
    <rect x="4" y="3" width="56" height="54" rx="16" fill="url(#c3d_bg)" stroke="#FF2D87" strokeWidth="1.5" />
    <path d="M16 39 L13 21 L24 28 L32 16 L40 28 L51 21 L48 39 Z" fill="url(#c3d_pink)" />
    <rect x="16" y="41" width="32" height="5" rx="2.5" fill="#FF0080" />
    <circle cx="32" cy="14" r="3" fill="#FFE4F0" />
  </svg>
);

export const Icon3DCar: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="car3d_shell" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#2B2B38" />
        <stop offset="100%" stopColor="#0E0E14" />
      </linearGradient>
      <linearGradient id="car3d_body" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FF5CB0" />
        <stop offset="55%" stopColor="#FF0080" />
        <stop offset="100%" stopColor="#9E004E" />
      </linearGradient>
    </defs>
    <rect x="4" y="6" width="56" height="54" rx="16" fill="#07070A" />
    <rect x="4" y="3" width="56" height="54" rx="16" fill="url(#car3d_shell)" stroke="rgba(255,255,255,0.16)" strokeWidth="1.4" />
    <path d="M13 33 L18 22 C19.5 19 22 18 25 18 H39 C42 18 44.5 19 46 22 L51 33 Z" fill="#181822" stroke="#FFE4F0" strokeWidth="1.2" />
    <rect x="10" y="30" width="44" height="12" rx="5" fill="url(#car3d_body)" />
    <circle cx="20" cy="42" r="5" fill="#0B0B10" stroke="#FFE4F0" strokeWidth="2" />
    <circle cx="44" cy="42" r="5" fill="#0B0B10" stroke="#FFE4F0" strokeWidth="2" />
    <rect x="13" y="33" width="6" height="3" rx="1.5" fill="#FFFFFF" />
    <rect x="45" y="33" width="6" height="3" rx="1.5" fill="#FFFFFF" />
  </svg>
);

export const Icon3DChart: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="ch3d_bar" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#FFE4F0" />
        <stop offset="40%" stopColor="#FF2D87" />
        <stop offset="100%" stopColor="#9E004E" />
      </linearGradient>
    </defs>
    <rect x="4" y="6" width="56" height="54" rx="16" fill="#07070A" />
    <rect x="4" y="3" width="56" height="54" rx="16" fill="#181822" stroke="rgba(255,255,255,0.16)" strokeWidth="1.4" />
    <rect x="14" y="31" width="8" height="16" rx="2.5" fill="#4B1733" />
    <rect x="28" y="23" width="8" height="24" rx="2.5" fill="#FF2D87" />
    <rect x="42" y="14" width="8" height="33" rx="2.5" fill="url(#ch3d_bar)" />
  </svg>
);

export const Icon3DWallet: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="wl3d_coin" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFE4F0" />
        <stop offset="50%" stopColor="#FF2D87" />
        <stop offset="100%" stopColor="#A60053" />
      </linearGradient>
    </defs>
    <rect x="4" y="6" width="56" height="54" rx="16" fill="#07070A" />
    <rect x="4" y="3" width="56" height="54" rx="16" fill="#181822" stroke="rgba(255,255,255,0.16)" strokeWidth="1.4" />
    <circle cx="32" cy="32" r="16" fill="#6E0038" />
    <circle cx="32" cy="29" r="15" fill="url(#wl3d_coin)" stroke="#FFE4F0" strokeWidth="1.4" />
    <text x="32" y="34" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800" fontFamily="Outfit, sans-serif">
      R$
    </text>
  </svg>
);

export const Icon3DClock: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <rect x="4" y="6" width="56" height="54" rx="16" fill="#07070A" />
    <rect x="4" y="3" width="56" height="54" rx="16" fill="#181822" stroke="rgba(255,255,255,0.16)" strokeWidth="1.4" />
    <circle cx="32" cy="31" r="15" fill="#101018" stroke="#FF2D87" strokeWidth="2.4" />
    <path d="M32 21 V31 L39 35" fill="none" stroke="#FFE4F0" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="32" cy="31" r="2.2" fill="#FF0080" />
  </svg>
);
