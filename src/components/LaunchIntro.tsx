import React, { useEffect } from 'react';
import { motion } from 'motion/react';

interface LaunchIntroProps {
  title: string;
  subtitle: string;
  onFinished: () => void;
}

export const LaunchIntro: React.FC<LaunchIntroProps> = ({
  title,
  subtitle,
  onFinished,
}) => {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onFinished();
      return;
    }
    const timer = window.setTimeout(onFinished, 1050);
    return () => window.clearTimeout(timer);
  }, [onFinished]);

  return (
    <motion.div
      initial={{ opacity: 1, scale: 1 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      onClick={onFinished}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,_#e0f2fe_0%,_#f8fafc_65%)] dark:bg-[radial-gradient(circle_at_center,_#0c1a2e_0%,_#070b12_65%)] cursor-pointer select-none px-6"
      role="status"
      aria-label={title}
    >
      <motion.div
        initial={{ scale: 0.58, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 18 }}
        className="relative w-40 h-40 flex items-center justify-center"
      >
        <svg viewBox="0 0 160 160" className="w-full h-full overflow-visible">
          {[0, 60, 120].map((angle, idx) => (
            <motion.g
              key={angle}
              style={{ transformOrigin: '80px 80px' }}
              initial={{ rotate: angle }}
              animate={{ rotate: angle + (idx % 2 === 0 ? 75 : -65) }}
              transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
            >
              <ellipse
                cx="80"
                cy="80"
                rx="64"
                ry="24"
                fill="none"
                className="stroke-sky-500/60 dark:stroke-sky-400/60"
                strokeWidth="2.5"
              />
              <circle
                cx="144"
                cy="80"
                r="4.5"
                className={
                  idx === 1
                    ? 'fill-amber-500 dark:fill-amber-400'
                    : 'fill-sky-600 dark:fill-sky-400'
                }
              />
            </motion.g>
          ))}
        </svg>

        <div className="absolute w-12 h-12 rounded-full bg-sky-600 dark:bg-sky-400 text-white dark:text-slate-950 font-mono-tabular font-extrabold text-sm flex items-center justify-center shadow-lg shadow-sky-500/30">
          118
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
        className="mt-5 text-center space-y-1.5"
      >
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          {subtitle}
        </p>
      </motion.div>
    </motion.div>
  );
};
