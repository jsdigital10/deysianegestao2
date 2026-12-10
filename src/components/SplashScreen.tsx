import React from 'react';
import { motion } from 'motion/react';
import { BrandLogo } from './BrandLogo';

interface SplashScreenProps {
  message?: string;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  message = 'Seu controle financeiro, sua direção para o sucesso.',
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#08080B] px-6 text-center overflow-hidden"
    >
      {/* Soft radial pink aura */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.85, opacity: 0.35 }}
        animate={{ scale: 1.08, opacity: 0.65 }}
        transition={{ duration: 1.6, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
        className="absolute w-72 h-72 rounded-full bg-[#FF0080]/20 blur-[90px] pointer-events-none"
      />

      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center"
      >
        <BrandLogo variant="hero" showSubtitle={false} />
        <p className="mt-3 max-w-sm text-sm sm:text-base text-[#FFE4F0]/85 font-medium leading-relaxed">
          “{message}”
        </p>

        <div className="mt-7 w-40 h-1 rounded-full bg-white/10 overflow-hidden">
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
            className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#FF0080] to-[#FFE4F0]"
          />
        </div>
      </motion.div>
    </motion.div>
  );
};
