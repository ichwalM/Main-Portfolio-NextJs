'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ensureGsapRegistered, gsap, hasSeenIntro, markIntroSeen } from '@/lib/animations/gsap';

const emptySubscribe = () => () => {};

function finishIntro(onDone?: () => void) {
  markIntroSeen();
  if (typeof document !== 'undefined') {
    document.body.style.overflow = '';
    document.documentElement.dataset.introComplete = '1';
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('portfolio_intro_complete'));
  }
  onDone?.();
}

/**
 * Builds an evenodd SVG path with a fullscreen outer rectangle and scaled
 * geometric I + C cutouts at center (cx, cy). Avoids SVG <mask> element
 * raster-tiling / bounding-box clip bugs in Chromium/Blink.
 */
function buildICPortalPath(scale: number, cx = 0, cy = -45): string {
  const tx = (x: number) => ((x - 42) * scale + cx).toFixed(1);
  const ty = (y: number) => ((y - 40) * scale + cy).toFixed(1);
  const ts = (d: number) => (d * scale).toFixed(1);

  const outer = 'M -3000 -3000 H 3000 V 3000 H -3000 Z';

  // Exact geometric I bar from logo_ic_badge
  const iPath = `M ${tx(21)} ${ty(26)} H ${tx(28.5)} V ${ty(54)} H ${tx(21)} Z`;

  // Exact geometric C arc from logo_ic_badge
  const cPath = [
    `M ${tx(57.5)} ${ty(34.8)}`,
    `C ${tx(55.4)} ${ty(31.4)} ${tx(52.1)} ${ty(29.8)} ${tx(48.2)} ${ty(29.8)}`,
    `C ${tx(42.2)} ${ty(29.8)} ${tx(38.2)} ${ty(34.1)} ${tx(38.2)} ${ty(40)}`,
    `C ${tx(38.2)} ${ty(45.9)} ${tx(42.2)} ${ty(50.2)} ${tx(48.2)} ${ty(50.2)}`,
    `C ${tx(52.1)} ${ty(50.2)} ${tx(55.4)} ${ty(48.6)} ${tx(57.5)} ${ty(45.2)}`,
    `L ${tx(63.3)} ${ty(48.8)}`,
    `C ${tx(60.1)} ${ty(54.1)} ${tx(54.7)} ${ty(56.6)} ${tx(48.1)} ${ty(56.6)}`,
    `C ${tx(37.8)} ${ty(56.6)} ${tx(30.8)} ${ty(49.6)} ${tx(30.8)} ${ty(40)}`,
    `C ${tx(30.8)} ${ty(30.4)} ${tx(37.8)} ${ty(23.4)} ${tx(48.1)} ${ty(23.4)}`,
    `C ${tx(54.7)} ${ty(23.4)} ${tx(60.1)} ${ty(25.9)} ${tx(63.3)} ${ty(31.2)}`,
    'Z',
  ].join(' ');

  void ts;
  return `${outer} ${iPath} ${cPath}`;
}

/**
 * 5-phase signature preloader:
 * Phase 01 — Geometric Formation: separated IC fragments assemble into the IC mark.
 * Phase 02 — Identity Reveal: complete squircle IC emblem + ICHWAL wordmark lock in.
 * Phase 03 — Mask Transformation: IC silhouette expands as a crisp evenodd vector cutout
 *            revealing the live Hero portrait directly through the IC shapes before dissolving.
 */
export default function InitialLoader() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [dismissed, setDismissed] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const iFragRef = useRef<SVGGElement>(null);
  const cTopFragRef = useRef<SVGPathElement>(null);
  const cBotFragRef = useRef<SVGPathElement>(null);
  const sqFillRef = useRef<SVGRectElement>(null);
  const sqStrokeRef = useRef<SVGRectElement>(null);
  const glowRef = useRef<SVGCircleElement>(null);
  const iFillRef = useRef<SVGPathElement>(null);
  const cFillRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const wordmarkWrapRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const kickerRef = useRef<HTMLParagraphElement>(null);
  const skipHintRef = useRef<HTMLButtonElement>(null);
  const curtainPathRef = useRef<SVGPathElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const skippingRef = useRef(false);

  const shouldShow =
    isClient &&
    !dismissed &&
    !hasSeenIntro() &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const triggerSkip = useCallback(() => {
    if (skippingRef.current) return;
    skippingRef.current = true;

    const root = rootRef.current;
    const curtainPath = curtainPathRef.current;
    timelineRef.current?.kill();

    document.documentElement.dataset.introComplete = '1';
    window.dispatchEvent(new Event('portfolio_intro_complete'));

    if (!root || !curtainPath) {
      finishIntro(() => setDismissed(true));
      return;
    }

    const proxy = { s: 1.5 };
    gsap.to([badgeRef.current, wordmarkWrapRef.current, skipHintRef.current], {
      opacity: 0,
      duration: 0.14,
      ease: 'power2.out',
    });
    gsap.to(proxy, {
      s: 16,
      duration: 0.36,
      ease: 'expo.out',
      onUpdate: () => {
        curtainPath.setAttribute('d', buildICPortalPath(proxy.s));
      },
    });
    gsap.to(root, {
      opacity: 0,
      duration: 0.28,
      delay: 0.12,
      ease: 'power2.out',
      onComplete: () => finishIntro(() => setDismissed(true)),
    });
  }, []);

  useEffect(() => {
    if (!isClient) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || hasSeenIntro()) {
      finishIntro();
      return;
    }

    if (dismissed) return;

    ensureGsapRegistered();
    document.body.style.overflow = 'hidden';

    const root = rootRef.current;
    const badge = badgeRef.current;
    const curtainPath = curtainPathRef.current;
    if (!root || !badge || !curtainPath) {
      const t = window.setTimeout(() => finishIntro(() => setDismissed(true)), 0);
      return () => window.clearTimeout(t);
    }

    let dispatched = false;
    const dispatchHeroReady = () => {
      if (dispatched) return;
      dispatched = true;
      document.documentElement.dataset.introComplete = '1';
      window.dispatchEvent(new Event('portfolio_intro_complete'));
    };

    const failsafeTimer = window.setTimeout(() => {
      finishIntro(() => setDismissed(true));
    }, 2500);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        triggerSkip();
      }
    };
    const onWheelSkip = () => triggerSkip();
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || skippingRef.current || !stageRef.current) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 14;
      const ny = (e.clientY / window.innerHeight - 0.5) * 10;
      gsap.to(stageRef.current, {
        x: nx,
        y: ny,
        duration: 0.45,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onWheelSkip, { passive: true, once: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const ctx = gsap.context(() => {
      const sqEl = sqStrokeRef.current;
      if (sqEl) {
        const len = sqEl.getTotalLength();
        gsap.set(sqEl, { strokeDasharray: len, strokeDashoffset: len, opacity: 1 });
      }

      // Start curtain completely solid (zero hole)
      curtainPath.setAttribute('d', 'M -3000 -3000 H 3000 V 3000 H -3000 Z');

      gsap.set(iFragRef.current, {
        x: -36,
        y: 16,
        rotation: -18,
        scaleY: 0.38,
        opacity: 0,
        transformOrigin: '25px 40px',
      });
      gsap.set(cTopFragRef.current, {
        x: 32,
        y: -22,
        rotation: 22,
        scale: 0.7,
        opacity: 0,
        transformOrigin: '48px 34px',
      });
      gsap.set(cBotFragRef.current, {
        x: 32,
        y: 22,
        rotation: -22,
        scale: 0.7,
        opacity: 0,
        transformOrigin: '48px 46px',
      });
      gsap.set([sqFillRef.current, iFillRef.current, cFillRef.current], { opacity: 0 });
      gsap.set(glowRef.current, { opacity: 0, scale: 0.5, transformOrigin: '40px 40px' });
      gsap.set(dotRef.current, { opacity: 0, scale: 0, transformOrigin: '62px 18px' });
      gsap.set(wordmarkRef.current, { yPercent: 115, opacity: 0 });
      gsap.set(kickerRef.current, { yPercent: 115, opacity: 0 });
      gsap.set(skipHintRef.current, { opacity: 0 });

      const portalProxy = { s: 1.4 };

      const tl = gsap.timeline({
        onComplete: () => {
          finishIntro(() => setDismissed(true));
        },
      });
      timelineRef.current = tl;

      // PHASE 01 — Geometric Formation (0.00s -> 0.56s)
      tl.to(
        iFragRef.current,
        { x: 0, y: 0, rotation: 0, scaleY: 1, opacity: 1, duration: 0.44, ease: 'expo.out' },
        0.03
      )
        .to(
          cTopFragRef.current,
          { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, duration: 0.46, ease: 'expo.out' },
          0.08
        )
        .to(
          cBotFragRef.current,
          { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, duration: 0.46, ease: 'expo.out' },
          0.11
        )
        .to(sqEl, { strokeDashoffset: 0, duration: 0.5, ease: 'power2.inOut' }, 0.14)
        .to(
          dotRef.current,
          { opacity: 1, scale: 1, duration: 0.24, ease: 'back.out(2.2)' },
          0.4
        )
        .to(skipHintRef.current, { opacity: 0.55, duration: 0.28 }, 0.34)

        // PHASE 02 — Identity Reveal (0.48s -> 1.04s)
        .to(
          [sqFillRef.current, iFillRef.current, cFillRef.current],
          { opacity: 1, duration: 0.26, ease: 'power2.out' },
          0.48
        )
        .to(
          glowRef.current,
          { opacity: 0.22, scale: 1, duration: 0.32, ease: 'power2.out' },
          0.48
        )
        .to(
          wordmarkRef.current,
          { yPercent: 0, opacity: 1, duration: 0.34, ease: 'expo.out' },
          0.56
        )
        .to(
          kickerRef.current,
          { yPercent: 0, opacity: 1, duration: 0.32, ease: 'power3.out' },
          0.64
        )

        // PHASE 03 — IC Vector Cutout Transformation (1.04s -> 1.88s)
        // Squircle & wordmark fade out, leaving the IC vector aperture expanding over the Hero portrait
        .to(
          [wordmarkWrapRef.current, skipHintRef.current],
          { opacity: 0, y: -10, duration: 0.18, ease: 'power2.in' },
          1.04
        )
        .to(
          [sqFillRef.current, sqStrokeRef.current, glowRef.current, dotRef.current],
          { opacity: 0, duration: 0.18, ease: 'power2.in' },
          1.06
        )
        .to(
          badge,
          { opacity: 0, scale: 1.4, duration: 0.2, ease: 'power2.in' },
          1.12
        )
        .to(
          portalProxy,
          {
            s: 24,
            duration: 0.72,
            ease: 'power2.inOut',
            onStart: () => {
              curtainPath.setAttribute('d', buildICPortalPath(portalProxy.s));
              window.setTimeout(dispatchHeroReady, 140);
            },
            onUpdate: () => {
              curtainPath.setAttribute('d', buildICPortalPath(portalProxy.s));
            },
          },
          1.12
        )
        // Dissolve curtain smoothly only after IC aperture has expanded wide across the portrait
        .to(
          root,
          {
            opacity: 0,
            duration: 0.32,
            ease: 'power2.out',
          },
          1.56
        );
    }, root);

    return () => {
      window.clearTimeout(failsafeTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheelSkip);
      window.removeEventListener('pointermove', onPointerMove);
      document.body.style.overflow = '';
      ctx.revert();
    };
  }, [isClient, dismissed, triggerSkip]);

  if (!shouldShow) return null;

  return (
    <div
      ref={rootRef}
      onClick={triggerSkip}
      role="presentation"
      className="fixed inset-0 z-[999] pointer-events-auto select-none overflow-hidden cursor-pointer"
    >
      {/* Even-odd vector portal curtain (immune to SVG <mask> clip bugs) */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="-500 -500 1000 1000"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path
          ref={curtainPathRef}
          d="M -3000 -3000 H 3000 V 3000 H -3000 Z"
          fill="hsl(var(--background))"
          fillRule="evenodd"
        />
      </svg>

      {/* Center Stage: Geometric Formation & Identity Reveal */}
      <div
        ref={stageRef}
        className="relative z-10 w-full h-full flex flex-col items-center justify-center px-6 pointer-events-none"
      >
        <div
          ref={badgeRef}
          className="w-24 h-24 sm:w-28 sm:h-28 relative will-change-transform drop-shadow-[0_0_28px_rgba(16,185,129,0.28)]"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 80 80"
            className="w-full h-full overflow-visible"
            fill="none"
          >
            <defs>
              <linearGradient id="ic-loader-grad" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#0EA5E9" />
              </linearGradient>
            </defs>

            <rect ref={sqFillRef} x="4" y="4" width="72" height="72" rx="18" fill="#0F172A" />

            <rect
              ref={sqStrokeRef}
              x="4"
              y="4"
              width="72"
              height="72"
              rx="18"
              stroke="url(#ic-loader-grad)"
              strokeWidth="2.5"
            />

            <circle ref={glowRef} cx="40" cy="40" r="22" fill="#10B981" />

            {/* Phase 01 Geometric Fragments */}
            <g ref={iFragRef}>
              <path d="M21 26H28.5V54H21V26Z" fill="#10B981" opacity="0.9" />
            </g>
            <path
              ref={cTopFragRef}
              d="M48.1 23.4C54.7 23.4 60.1 25.9 63.3 31.2L57.5 34.8C55.4 31.4 52.1 29.8 48.2 29.8C42.2 29.8 38.2 34.1 38.2 40H30.8C30.8 30.4 37.8 23.4 48.1 23.4Z"
              fill="#34D399"
            />
            <path
              ref={cBotFragRef}
              d="M38.2 40C38.2 45.9 42.2 50.2 48.2 50.2C52.1 50.2 55.4 48.6 57.5 45.2L63.3 48.8C60.1 54.1 54.7 56.6 48.1 56.6C37.8 56.6 30.8 49.6 30.8 40H38.2Z"
              fill="#10B981"
            />

            {/* Phase 02 Crisp White Monogram Fill */}
            <path ref={iFillRef} d="M21 26H28.5V54H21V26Z" fill="#F8FAFC" />
            <path
              ref={cFillRef}
              d="M57.5 34.8C55.4 31.4 52.1 29.8 48.2 29.8C42.2 29.8 38.2 34.1 38.2 40C38.2 45.9 42.2 50.2 48.2 50.2C52.1 50.2 55.4 48.6 57.5 45.2L63.3 48.8C60.1 54.1 54.7 56.6 48.1 56.6C37.8 56.6 30.8 49.6 30.8 40C30.8 30.4 37.8 23.4 48.1 23.4C54.7 23.4 60.1 25.9 63.3 31.2L57.5 34.8Z"
              fill="#F8FAFC"
            />

            <circle ref={dotRef} cx="62" cy="18" r="3.5" fill="#10B981" />
          </svg>
        </div>

        {/* Phase 02 Controlled Wordmark & Grounded Descriptor */}
        <div ref={wordmarkWrapRef} className="mt-5 text-center">
          <div className="overflow-hidden">
            <div
              ref={wordmarkRef}
              className="flex items-baseline justify-center gap-1 text-2xl sm:text-3xl font-black tracking-tighter text-foreground"
            >
              <span>ICHWAL</span>
              <span className="text-primary">.</span>
            </div>
          </div>
          <div className="overflow-hidden mt-1.5">
            <p
              ref={kickerRef}
              className="text-[11px] font-mono uppercase tracking-[0.22em] text-muted-foreground"
            >
              DevOps Engineer · System Builder
            </p>
          </div>
        </div>
      </div>

      {/* Subtle interactive skip prompt */}
      <button
        ref={skipHintRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          triggerSkip();
        }}
        className="absolute bottom-7 left-1/2 -translate-x-1/2 z-20 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
      >
        Click or scroll to enter
      </button>
    </div>
  );
}
