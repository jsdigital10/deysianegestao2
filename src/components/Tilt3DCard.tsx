import React, { useRef, useState } from 'react';

interface Tilt3DCardProps {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
}

export const Tilt3DCard: React.FC<Tilt3DCardProps> = ({
  children,
  className = '',
  intensity = 8,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState('rotateX(0deg) rotateY(0deg)');
  const [sheen, setSheen] = useState({ x: 50, y: 50, active: false });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * intensity * 2;
    const rotX = (0.5 - py) * intensity * 2;
    setTransform(`rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(4px)`);
    setSheen({ x: px * 100, y: py * 100, active: true });
  };

  const handlePointerLeave = () => {
    setTransform('rotateX(0deg) rotateY(0deg) translateZ(0px)');
    setSheen((prev) => ({ ...prev, active: false }));
  };

  return (
    <div className="perspective-1000 h-full">
      <div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          transform,
          transition: sheen.active
            ? 'transform 0.08s ease-out'
            : 'transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className={`relative preserve-3d h-full ${className}`}
      >
        {/* Specular 3D pointer sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: sheen.active ? 1 : 0,
            background: `radial-gradient(280px circle at ${sheen.x}% ${sheen.y}%, rgba(255, 45, 135, 0.16), transparent 65%)`,
          }}
        />
        {children}
      </div>
    </div>
  );
};
