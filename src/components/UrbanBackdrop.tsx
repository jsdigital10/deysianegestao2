import React from 'react';

export const UrbanBackdrop: React.FC = () => {
  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Ambient pink & obsidian depth glows */}
      <div className="absolute -top-36 -left-24 w-[480px] h-[480px] rounded-full bg-[#FF0080]/10 blur-[130px]" />
      <div className="absolute top-1/3 -right-32 w-[420px] h-[420px] rounded-full bg-[#FF2D87]/8 blur-[140px]" />
      <div className="absolute -bottom-32 left-1/3 w-[380px] h-[380px] rounded-full bg-[#FF0080]/7 blur-[120px]" />

      {/* Subtle street grid */}
      <div className="absolute inset-0 urban-grid-pattern opacity-70" />

      {/* Discreet urban route & city skyline vector lines */}
      <svg
        className="absolute inset-0 w-full h-full opacity-[0.14]"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="routeGlow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FF0080" stopOpacity="0" />
            <stop offset="50%" stopColor="#FF2D87" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FF0080" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Urban arterial routes */}
        <path
          d="M -60 660 Q 240 590 480 650 T 1040 540 T 1520 430"
          fill="none"
          stroke="url(#routeGlow)"
          strokeWidth="2"
        />
        <path
          d="M -40 240 Q 320 310 620 220 T 1220 290 T 1500 200"
          fill="none"
          stroke="url(#routeGlow)"
          strokeWidth="1.5"
          strokeDasharray="8 10"
        />
        <path
          d="M 220 -20 C 260 220, 310 460, 270 920"
          fill="none"
          stroke="rgba(255, 228, 240, 0.16)"
          strokeWidth="1"
        />
        <path
          d="M 1120 -20 C 1070 280, 1180 540, 1080 920"
          fill="none"
          stroke="rgba(255, 45, 135, 0.2)"
          strokeWidth="1.2"
        />
        {/* Route nodes */}
        <circle cx="480" cy="650" r="4" fill="#FF2D87" />
        <circle cx="1040" cy="540" r="4" fill="#FFE4F0" />
        <circle cx="620" cy="220" r="3.5" fill="#FF0080" />
      </svg>
    </div>
  );
};
