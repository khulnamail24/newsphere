'use client';

import { useEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';

interface LaunchCelebrationProps {
  /** Force playing immediately (used for Admin live preview) */
  forcePlay?: boolean;
  /** Callback invoked when the animation finishes and unmounts */
  onComplete?: () => void;
}

interface ConfettiParticle {
  kind: 'confetti' | 'spark';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  height: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  tilt: number;
  tiltSpeed: number;
  gravity: number;
  drag: number;
  alpha: number;
  decay: number;
  shape: 'rect' | 'ribbon' | 'circle' | 'star';
  trail?: Array<{ x: number; y: number }>;
}

const FESTIVE_COLORS = [
  '#0693FF', // NEWSphere Sky Blue
  '#38BDF8', // Bright Cyan
  '#EC4899', // New Year Magenta
  '#8B5CF6', // Royal Purple
  '#F59E0B', // Royal Gold
  '#FDE047', // Shimmering Yellow Gold
  '#10B981', // Emerald
  '#F472B6', // Celebration Pink
  '#FFFFFF', // Crisp Sparkle White
];

const SPARK_COLORS = [
  '#FDE047',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
  '#0693FF',
  '#38BDF8',
  '#FFFFFF',
];

function drawStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const outerAngle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const innerAngle = outerAngle + Math.PI / 5;
    if (i === 0) ctx.moveTo(Math.cos(outerAngle) * r, Math.sin(outerAngle) * r);
    else ctx.lineTo(Math.cos(outerAngle) * r, Math.sin(outerAngle) * r);
    ctx.lineTo(Math.cos(innerAngle) * (r * 0.45), Math.sin(innerAngle) * (r * 0.45));
  }
  ctx.closePath();
  ctx.fill();
}

export default function LaunchCelebration({ forcePlay = false, onComplete }: LaunchCelebrationProps) {
  const [active, setActive] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (forcePlay) {
      setActive(true);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/celebration', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data?.enabled) {
          setActive(true);
        }
      } catch {
        // Silent fail — never disturb readers
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [forcePlay]);

  useEffect(() => {
    if (!active) return;

    setBannerDismissed(false);
    setBannerVisible(true);
    const hideBannerTimer = window.setTimeout(() => {
      setBannerVisible(false);
    }, 5500);

    const canvas = canvasRef.current;
    if (!canvas) {
      return () => clearTimeout(hideBannerTimer);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return () => clearTimeout(hideBannerTimer);
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const isMobile = width < 768;
    const particles: ConfettiParticle[] = [];
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

    // Side Cannon Burst (left or right edge shooting inward & upward)
    const fireSideCannon = (side: 'left' | 'right', count: number, originYRatio = 0.62) => {
      const originX = side === 'left' ? -10 : width + 10;
      const originY = height * originYRatio;
      for (let i = 0; i < count; i++) {
        // Angle inward & upward
        const baseAngle = side === 'left' ? -Math.PI * 0.28 : -Math.PI * 0.72;
        const spread = (Math.random() - 0.5) * 0.65;
        const angle = baseAngle + spread;
        const speed = (isMobile ? 9 : 13) + Math.random() * (isMobile ? 10 : 14);
        const shapeRoll = Math.random();
        const shape: ConfettiParticle['shape'] =
          shapeRoll < 0.5 ? 'rect' : shapeRoll < 0.78 ? 'ribbon' : shapeRoll < 0.9 ? 'circle' : 'star';

        particles.push({
          kind: 'confetti',
          x: originX,
          y: originY + (Math.random() - 0.5) * 40,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: shape === 'ribbon' ? 6 + Math.random() * 5 : 6 + Math.random() * 6,
          height: shape === 'ribbon' ? 14 + Math.random() * 10 : 4 + Math.random() * 5,
          color: pick(FESTIVE_COLORS),
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.25,
          tilt: Math.random() * Math.PI * 2,
          tiltSpeed: 0.1 + Math.random() * 0.14,
          gravity: 0.24 + Math.random() * 0.1,
          drag: 0.982,
          alpha: 1,
          decay: 0.0022 + Math.random() * 0.0018,
          shape,
        });
      }
    };

    // Aerial Firework Sparkler Burst (তারাবাজির ফুলকি)
    const fireSparkBurst = (cx: number, cy: number, count: number) => {
      const mainColor = pick(SPARK_COLORS);
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = (isMobile ? 2.5 : 3.5) + Math.random() * (isMobile ? 5 : 7.5);
        particles.push({
          kind: 'spark',
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2.2 + Math.random() * 2.4,
          height: 2.2,
          color: Math.random() < 0.55 ? mainColor : pick(SPARK_COLORS),
          rotation: 0,
          rotationSpeed: 0,
          tilt: 0,
          tiltSpeed: 0,
          gravity: 0.085,
          drag: 0.96,
          alpha: 1,
          decay: 0.013 + Math.random() * 0.01,
          shape: Math.random() < 0.3 ? 'star' : 'circle',
          trail: [],
        });
      }
    };

    // Gentle Confetti Shower from Top
    const spawnTopConfetti = (count: number) => {
      for (let i = 0; i < count; i++) {
        const shapeRoll = Math.random();
        const shape: ConfettiParticle['shape'] =
          shapeRoll < 0.55 ? 'rect' : shapeRoll < 0.8 ? 'ribbon' : shapeRoll < 0.92 ? 'circle' : 'star';
        particles.push({
          kind: 'confetti',
          x: Math.random() * width,
          y: -15 - Math.random() * 40,
          vx: (Math.random() - 0.5) * 2.4,
          vy: 1.8 + Math.random() * 3.0,
          size: shape === 'ribbon' ? 5 + Math.random() * 4 : 6 + Math.random() * 5,
          height: shape === 'ribbon' ? 13 + Math.random() * 8 : 4 + Math.random() * 4,
          color: pick(FESTIVE_COLORS),
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.16,
          tilt: Math.random() * Math.PI * 2,
          tiltSpeed: 0.08 + Math.random() * 0.12,
          gravity: 0.045 + Math.random() * 0.03,
          drag: 0.992,
          alpha: 1,
          decay: 0.0018 + Math.random() * 0.0015,
          shape,
        });
      }
    };

    // Choreographed Festive Sequence (Option 2: Side cannons + Aerial sparklers + Top confetti rain)
    const timeouts: number[] = [];

    // 0.0s: Immediate Grand Opening dual side cannons + top shower
    fireSideCannon('left', isMobile ? 42 : 70, 0.65);
    fireSideCannon('right', isMobile ? 42 : 70, 0.65);
    spawnTopConfetti(isMobile ? 25 : 45);

    // 0.35s: Left-top & Right-top aerial firework bursts
    timeouts.push(
      window.setTimeout(() => {
        fireSparkBurst(width * 0.22, height * 0.22, isMobile ? 32 : 52);
        fireSparkBurst(width * 0.78, height * 0.22, isMobile ? 32 : 52);
      }, 350)
    );

    // 0.95s: Second pair of side cannons (higher) + center-top golden firework
    timeouts.push(
      window.setTimeout(() => {
        fireSideCannon('left', isMobile ? 32 : 55, 0.45);
        fireSideCannon('right', isMobile ? 32 : 55, 0.45);
        fireSparkBurst(width * 0.5, height * 0.18, isMobile ? 38 : 60);
      }, 950)
    );

    // 1.9s: Third celebratory aerial burst pair
    timeouts.push(
      window.setTimeout(() => {
        fireSparkBurst(width * 0.32, height * 0.28, isMobile ? 28 : 46);
        fireSparkBurst(width * 0.68, height * 0.26, isMobile ? 28 : 46);
      }, 1900)
    );

    // 2.9s: Final subtle side flourish
    timeouts.push(
      window.setTimeout(() => {
        fireSideCannon('left', isMobile ? 24 : 40, 0.58);
        fireSideCannon('right', isMobile ? 24 : 40, 0.58);
      }, 2900)
    );

    // 3.8s: Grand Happy New Year 2027 finale aerial bursts
    timeouts.push(
      window.setTimeout(() => {
        fireSparkBurst(width * 0.25, height * 0.2, isMobile ? 30 : 48);
        fireSparkBurst(width * 0.5, height * 0.14, isMobile ? 36 : 58);
        fireSparkBurst(width * 0.75, height * 0.22, isMobile ? 30 : 48);
      }, 3800)
    );

    const startTime = performance.now();
    const showerDurationMs = 5400; // Rain confetti for 5.4s, then gracefully fade out
    const maxDurationMs = 9500;
    let rafId = 0;
    let frameCount = 0;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      frameCount++;

      // Continuous light confetti shower from top during showerDurationMs
      if (elapsed < showerDurationMs && frameCount % (isMobile ? 5 : 3) === 0) {
        spawnTopConfetti(isMobile ? 2 : 4);
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        if (p.kind === 'spark' && p.trail) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 6) p.trail.shift();
        }

        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;

        if (p.kind === 'confetti') {
          p.rotation += p.rotationSpeed;
          p.tilt += p.tiltSpeed;
          p.x += Math.sin(p.tilt) * 0.7;
          if (elapsed > showerDurationMs) {
            p.alpha -= p.decay * 2.2;
          } else {
            p.alpha -= p.decay * 0.45;
          }
        } else {
          p.alpha -= p.decay;
        }

        if (p.alpha <= 0.01 || p.y > height + 40 || p.x < -80 || p.x > width + 80) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));

        if (p.kind === 'spark') {
          // Glowing sparkler trail
          if (p.trail && p.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(p.trail[0].x, p.trail[0].y);
            for (let t = 1; t < p.trail.length; t++) {
              ctx.lineTo(p.trail[t].x, p.trail[t].y);
            }
            ctx.strokeStyle = p.color;
            ctx.lineWidth = Math.max(1, p.size * 0.65);
            ctx.lineCap = 'round';
            ctx.stroke();
          }

          ctx.translate(p.x, p.y);
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          if (p.shape === 'star') {
            drawStar(ctx, p.size * 1.35);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // 3D tumbling confetti
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          const scaleY = Math.max(0.22, Math.abs(Math.cos(p.tilt)));
          ctx.scale(1, scaleY);
          ctx.fillStyle = p.color;

          if (p.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'star') {
            drawStar(ctx, p.size * 0.85);
          } else {
            ctx.fillRect(-p.size / 2, -p.height / 2, p.size, p.height);
          }
        }

        ctx.restore();
      }

      if ((elapsed < showerDurationMs || particles.length > 0) && elapsed < maxDurationMs) {
        rafId = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, width, height);
        setActive(false);
        onCompleteRef.current?.();
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(hideBannerTimer);
      timeouts.forEach((id) => clearTimeout(id));
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 z-[9999] pointer-events-none select-none"
      />

      {!bannerDismissed && (
        <div
          className={`fixed top-5 inset-x-0 z-[10000] flex justify-center px-3 pointer-events-none transition-all duration-700 ${
            bannerVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
          }`}
        >
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto relative flex items-center gap-3 px-4 sm:px-5 py-2.5 rounded-full bg-gradient-to-r from-[#be185d] via-[#312e81] to-[#0284c7] text-white border border-amber-300/60 shadow-[0_12px_36px_rgba(3,22,98,0.45)] backdrop-blur-sm"
          >
            <div className="w-8 h-8 rounded-full bg-amber-300/20 border border-amber-200/50 flex items-center justify-center shrink-0">
              <Sparkles size={16} className="text-amber-300" />
            </div>
            <div className="leading-tight pr-1">
              <div className="text-[15px] sm:text-[17px] font-extrabold tracking-tight text-white flex items-center gap-1.5">
                <span>Happy New Year</span>
                <span className="text-amber-300">2027</span>
              </div>
              <div
                className="text-[12px] sm:text-[12.5px] text-sky-100/95 font-medium"
                style={{ fontFamily: 'Bangla, sans-serif' }}
              >
                শুভ নববর্ষ ২০২৭ · NEWSphere
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setBannerVisible(false);
                setBannerDismissed(true);
              }}
              aria-label="Close greeting"
              className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white/90 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
