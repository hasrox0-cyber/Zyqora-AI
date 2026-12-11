import React, { useEffect, useRef } from 'react';

interface AmbientBackdropProps {
  intensity?: 'full' | 'balanced' | 'minimal';
}

export function AmbientBackdrop({ intensity = 'full' }: AmbientBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || intensity === 'minimal') return;

    const handleMove = (e: MouseEvent) => {
      if (!glowRef.current) return;
      glowRef.current.style.transform = `translate3d(${e.clientX - 220}px, ${e.clientY - 220}px, 0)`;
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [intensity]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || intensity === 'minimal') return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const count = intensity === 'balanced' ? 24 : 38;
    const particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 1.6,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.1 - Math.random() * 0.25,
      color: i % 2 === 0 ? 'rgba(168, 85, 247, 0.45)' : 'rgba(0, 217, 255, 0.42)',
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize, { passive: true });

    let lastTime = 0;
    const draw = (time: number) => {
      // Pace particle canvas to ~30fps to preserve GPU/CPU headroom
      if (time - lastTime >= 32) {
        lastTime = time;
        ctx.clearRect(0, 0, width, height);
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -10) p.y = height + 10;
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
        }
      }
      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
    };
  }, [intensity]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      {/* Deep base obsidian gradient */}
      <div className="absolute inset-0 bg-[#03030A]" />
      {/* Subtle purple-blue radial energy pools */}
      <div
        className="absolute -top-48 -left-48 w-[640px] h-[640px] rounded-full blur-[130px] zyqora-ambient-wave"
        style={{ background: 'radial-gradient(circle, rgba(76,29,149,0.28) 0%, transparent 70%)' }}
      />
      <div
        className="absolute top-1/3 -right-48 w-[560px] h-[560px] rounded-full blur-[130px] zyqora-ambient-wave"
        style={{
          background: 'radial-gradient(circle, rgba(0,217,255,0.14) 0%, transparent 70%)',
          animationDelay: '3s',
        }}
      />
      {/* Slow-moving holographic grid */}
      <div className="absolute inset-0 zyqora-grid opacity-30 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_78%)]" />
      {/* Floating luminous particles */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-75" />
      {/* Subtle desktop interactive cursor lighting */}
      <div
        ref={glowRef}
        className="hidden md:block absolute top-0 left-0 w-[440px] h-[440px] rounded-full transition-transform duration-300 ease-out"
        style={{
          background: 'radial-gradient(circle, rgba(168,85,247,0.09) 0%, rgba(0,217,255,0.04) 40%, transparent 70%)',
        }}
      />
    </div>
  );
}
