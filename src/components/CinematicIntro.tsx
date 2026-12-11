import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ZyqoraLogo } from './ZyqoraLogo';

interface CinematicIntroProps {
  onComplete: () => void;
}

export function CinematicIntro({ onComplete }: CinematicIntroProps) {
  const [phase, setPhase] = useState<'seed' | 'sphere' | 'rings' | 'logo' | 'done'>('seed');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setPhase('logo');
      setProgress(100);
      const t = window.setTimeout(onComplete, 700);
      return () => clearTimeout(t);
    }

    const t1 = window.setTimeout(() => setPhase('sphere'), 350);
    const t2 = window.setTimeout(() => setPhase('rings'), 900);
    const t3 = window.setTimeout(() => setPhase('logo'), 1550);

    const start = performance.now();
    const duration = 2700;
    let raf = 0;
    const step = (now: number) => {
      const pct = Math.min(100, ((now - start) / duration) * 100);
      setProgress(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(step);
      } else {
        setPhase('done');
        window.setTimeout(onComplete, 350);
      }
    };
    raf = requestAnimationFrame(step);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      cancelAnimationFrame(raf);
    };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          key="zyqora-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#03030A] overflow-hidden"
          role="dialog"
          aria-label="ZYQORA AI Awakening Sequence"
        >
          {/* Skip Intro button */}
          <button
            type="button"
            onClick={onComplete}
            className="absolute top-6 right-6 z-20 px-4 py-2 text-xs font-medium tracking-wide text-[#A1A1AA] hover:text-white border border-white/15 rounded-lg bg-[#080817]/80 backdrop-blur-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Skip Intro
          </button>

          {/* Center energy stage */}
          <div className="relative flex items-center justify-center w-64 h-64">
            {/* Seed particle & expanding purple sphere */}
            <motion.div
              initial={{ scale: 0.06, opacity: 0.9 }}
              animate={{
                scale: phase === 'seed' ? 0.12 : phase === 'sphere' ? 0.95 : 1.1,
                opacity: 1,
              }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="absolute w-36 h-36 rounded-full"
              style={{
                background:
                  phase === 'seed'
                    ? 'radial-gradient(circle, #00D9FF 0%, #2563EB 60%, transparent 100%)'
                    : 'radial-gradient(circle, #A855F7 0%, #4C1D95 55%, transparent 82%)',
                boxShadow:
                  phase === 'seed'
                    ? '0 0 32px rgba(0,217,255,0.85)'
                    : '0 0 70px rgba(168,85,247,0.55)',
              }}
            />

            {/* Rotating luminous rings */}
            {(phase === 'rings' || phase === 'logo') && (
              <>
                <motion.div
                  initial={{ scale: 0.4, opacity: 0, rotate: 0 }}
                  animate={{ scale: 1, opacity: 0.85, rotate: 180 }}
                  transition={{ duration: 1.4, ease: 'easeOut' }}
                  className="absolute w-48 h-48 rounded-full border border-[#00D9FF]/50"
                />
                <motion.div
                  initial={{ scale: 0.5, opacity: 0, rotate: 0 }}
                  animate={{ scale: 1.18, opacity: 0.65, rotate: -140 }}
                  transition={{ duration: 1.6, ease: 'easeOut' }}
                  className="absolute w-52 h-52 rounded-full border border-[#A855F7]/45"
                />
              </>
            )}

            {/* Holographic ZYQORA Logo Reveal */}
            {phase === 'logo' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 flex flex-col items-center"
              >
                <ZyqoraLogo size={56} showWordmark={false} />
              </motion.div>
            )}
          </div>

          {/* Text + loading bar */}
          <div className="mt-6 flex flex-col items-center gap-4 w-64">
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="font-display text-sm font-semibold tracking-[0.22em] text-white/90 text-center"
            >
              AWAKENING INTELLIGENCE
            </motion.p>
            <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-100"
                style={{
                  width: `${progress}%`,
                  background: 'linear-gradient(90deg, #4C1D95 0%, #A855F7 50%, #00D9FF 100%)',
                }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
