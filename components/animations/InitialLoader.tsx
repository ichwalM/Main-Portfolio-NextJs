'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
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

export default function InitialLoader() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [dismissed, setDismissed] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const portalHoleRef = useRef<SVGRectElement>(null);
  const sqStrokeRef = useRef<SVGRectElement>(null);
  const sqFillRef = useRef<SVGRectElement>(null);
  const glowRef = useRef<SVGCircleElement>(null);
  const iStrokeRef = useRef<SVGPathElement>(null);
  const cStrokeRef = useRef<SVGPathElement>(null);
  const iFillRef = useRef<SVGPathElement>(null);
  const cFillRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);

  const shouldShow =
    isClient &&
    !dismissed &&
    !hasSeenIntro() &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    if (!root || !badge) {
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

    // Failsafe guarantee so the preloader can never stall page access
    const failsafeTimer = window.setTimeout(() => {
      finishIntro(() => setDismissed(true));
    }, 1850);

    const ctx = gsap.context(() => {
      const strokeRefs = [sqStrokeRef.current, iStrokeRef.current, cStrokeRef.current].filter(
        Boolean
      ) as SVGGeometryElement[];

      strokeRefs.forEach((el) => {
        const len = el.getTotalLength();
        gsap.set(el, {
          strokeDasharray: len,
          strokeDashoffset: len,
          opacity: 1,
        });
      });

      gsap.set([sqFillRef.current, iFillRef.current, cFillRef.current], { opacity: 0 });
      gsap.set(glowRef.current, { opacity: 0, scale: 0.6, transformOrigin: '40px 40px' });
      gsap.set(dotRef.current, { opacity: 0, scale: 0, transformOrigin: '62px 18px' });
      gsap.set(wordmarkRef.current, { yPercent: 110, opacity: 0 });
      gsap.set(lineRef.current, { scaleX: 0, transformOrigin: 'center center' });
      gsap.set(portalHoleRef.current, {
        scale: 0,
        transformOrigin: '50% 50%',
      });

      // Measure navbar IC logo target for shared-element dock
      const navLogoEl = document.querySelector<HTMLElement>('[data-navbar-ic-logo]');
      const badgeRect = badge.getBoundingClientRect();
      const targetRect = navLogoEl?.getBoundingClientRect();

      if (navLogoEl) {
        gsap.set(navLogoEl, { opacity: 0 });
      }

      const tl = gsap.timeline({
        onComplete: () => {
          if (navLogoEl) {
            gsap.set(navLogoEl, { clearProps: 'opacity' });
          }
          finishIntro(() => setDismissed(true));
        },
      });

      // 0.00s - 0.44s: SVG outline trace for squircle + I + C + emerald status dot
      tl.to(
        sqStrokeRef.current,
        { strokeDashoffset: 0, duration: 0.46, ease: 'power2.inOut' },
        0
      )
        .to(
          iStrokeRef.current,
          { strokeDashoffset: 0, duration: 0.34, ease: 'power3.out' },
          0.08
        )
        .to(
          cStrokeRef.current,
          { strokeDashoffset: 0, duration: 0.38, ease: 'power3.out' },
          0.14
        )
        .to(
          dotRef.current,
          { opacity: 1, scale: 1, duration: 0.24, ease: 'back.out(2.2)' },
          0.32
        )
        // 0.32s - 0.64s: Solid formation + wordmark & hairline reveal
        .to(
          [sqFillRef.current, iFillRef.current, cFillRef.current],
          { opacity: 1, duration: 0.28, ease: 'power2.out' },
          0.34
        )
        .to(
          glowRef.current,
          { opacity: 0.18, scale: 1, duration: 0.36, ease: 'power2.out' },
          0.34
        )
        .to(
          wordmarkRef.current,
          { yPercent: 0, opacity: 1, duration: 0.36, ease: 'expo.out' },
          0.34
        )
        .to(
          lineRef.current,
          { scaleX: 1, duration: 0.38, ease: 'expo.out' },
          0.36
        )
        // 0.72s - 1.32s: Wordmark fades cleanly, portal mask expands to reveal Hero,
        // and the IC emblem glides smoothly into the navbar slot
        .to(
          [wordmarkRef.current, lineRef.current],
          { opacity: 0, y: -10, duration: 0.22, ease: 'power2.in' },
          0.72
        );

      if (targetRect && targetRect.width > 0 && badgeRect.width > 0) {
        const dx = targetRect.left + targetRect.width / 2 - (badgeRect.left + badgeRect.width / 2);
        const dy = targetRect.top + targetRect.height / 2 - (badgeRect.top + badgeRect.height / 2);
        const targetScale = targetRect.width / badgeRect.width;

        tl.to(
          badge,
          {
            x: dx,
            y: dy,
            scale: targetScale,
            duration: 0.56,
            ease: 'power3.inOut',
          },
          0.74
        );
      } else {
        tl.to(
          badge,
          {
            scale: 1.18,
            opacity: 0,
            duration: 0.45,
            ease: 'power3.in',
          },
          0.74
        );
      }

      // Expanding geometric squircle aperture through the curtain
      tl.to(
        portalHoleRef.current,
        {
          scale: 24,
          duration: 0.62,
          ease: 'expo.inOut',
          onStart: () => {
            window.setTimeout(dispatchHeroReady, 140);
          },
        },
        0.78
      ).to(
        root,
        {
          opacity: 0,
          duration: 0.16,
          ease: 'power1.out',
        },
        1.26
      );
    }, root);

    return () => {
      window.clearTimeout(failsafeTimer);
      document.body.style.overflow = '';
      const navLogoEl = document.querySelector<HTMLElement>('[data-navbar-ic-logo]');
      if (navLogoEl) {
        gsap.set(navLogoEl, { clearProps: 'opacity' });
      }
      ctx.revert();
    };
  }, [isClient, dismissed]);

  if (!shouldShow) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="fixed inset-0 z-[999] pointer-events-auto select-none overflow-hidden"
    >
      {/* Curtain with expanding squircle SVG mask aperture */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <mask id="ic-portal-mask">
            <rect x="0" y="0" width="1000" height="1000" fill="white" />
            <rect
              ref={portalHoleRef}
              x="440"
              y="440"
              width="120"
              height="120"
              rx="30"
              fill="black"
            />
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="1000"
          height="1000"
          fill="hsl(var(--background))"
          mask="url(#ic-portal-mask)"
        />
      </svg>

      {/* Center Stage: IC Emblem Formation & Wordmark */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center px-6">
        <div
          ref={badgeRef}
          className="w-20 h-20 sm:w-24 sm:h-24 relative will-change-transform drop-shadow-[0_0_24px_rgba(16,185,129,0.28)]"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 80 80"
            className="w-full h-full"
            fill="none"
          >
            <defs>
              <linearGradient id="ic-loader-grad" x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#0EA5E9" />
              </linearGradient>
            </defs>

            <rect
              ref={sqFillRef}
              x="4"
              y="4"
              width="72"
              height="72"
              rx="18"
              fill="#0F172A"
            />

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

            <path
              ref={iFillRef}
              d="M21 26H28.5V54H21V26Z"
              fill="#F8FAFC"
            />
            <path
              ref={iStrokeRef}
              d="M21 26H28.5V54H21V26Z"
              stroke="#34D399"
              strokeWidth="1.6"
              strokeLinejoin="miter"
            />

            <path
              ref={cFillRef}
              d="M57.5 34.8C55.4 31.4 52.1 29.8 48.2 29.8C42.2 29.8 38.2 34.1 38.2 40C38.2 45.9 42.2 50.2 48.2 50.2C52.1 50.2 55.4 48.6 57.5 45.2L63.3 48.8C60.1 54.1 54.7 56.6 48.1 56.6C37.8 56.6 30.8 49.6 30.8 40C30.8 30.4 37.8 23.4 48.1 23.4C54.7 23.4 60.1 25.9 63.3 31.2L57.5 34.8Z"
              fill="#F8FAFC"
            />
            <path
              ref={cStrokeRef}
              d="M57.5 34.8C55.4 31.4 52.1 29.8 48.2 29.8C42.2 29.8 38.2 34.1 38.2 40C38.2 45.9 42.2 50.2 48.2 50.2C52.1 50.2 55.4 48.6 57.5 45.2L63.3 48.8C60.1 54.1 54.7 56.6 48.1 56.6C37.8 56.6 30.8 49.6 30.8 40C30.8 30.4 37.8 23.4 48.1 23.4C54.7 23.4 60.1 25.9 63.3 31.2L57.5 34.8Z"
              stroke="#34D399"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />

            <circle ref={dotRef} cx="62" cy="18" r="3.5" fill="#10B981" />
          </svg>
        </div>

        <div className="mt-5 overflow-hidden">
          <div
            ref={wordmarkRef}
            className="flex items-baseline gap-1 text-2xl sm:text-3xl font-black tracking-tighter text-foreground"
          >
            <span>ICHWAL</span>
            <span className="text-primary">.</span>
          </div>
        </div>

        <div
          ref={lineRef}
          className="mt-2.5 w-28 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent"
        />
      </div>
    </div>
  );
}
