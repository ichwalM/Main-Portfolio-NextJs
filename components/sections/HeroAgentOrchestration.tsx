'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ensureGsapRegistered, gsap, ScrollTrigger } from '@/lib/animations/gsap';

interface AIPlatform {
  id: string;
  name: string;
  role: string;
  logo: string;
  monochrome?: boolean;
}

const AI_PLATFORMS: AIPlatform[] = [
  {
    id: 'antigravity',
    name: 'Google Antigravity',
    role: 'Agentic IDE',
    logo: '/aset/ai-logos/antigravity.svg',
  },
  {
    id: 'claude-code',
    name: 'Claude Code',
    role: 'Terminal Agent',
    logo: '/aset/ai-logos/claude-code.svg',
  },
  {
    id: 'codex',
    name: 'OpenAI Codex',
    role: 'Coding Agent',
    logo: '/aset/ai-logos/codex-openai.svg',
    monochrome: true,
  },
  {
    id: 'hermes',
    name: 'Hermes Agent',
    role: 'Autonomous Agent',
    logo: '/aset/ai-logos/hermes-nous.svg',
    monochrome: true,
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    role: 'Multimodal AI',
    logo: '/aset/ai-logos/gemini.svg',
  },
  {
    id: '9router',
    name: '9router',
    role: 'Model Router',
    logo: '/aset/ai-logos/9router.svg',
  },
  {
    id: 'copilot',
    name: 'GitHub Copilot',
    role: 'Code Assistant',
    logo: '/aset/ai-logos/github-copilot.svg',
    monochrome: true,
  },
  {
    id: 'qwen',
    name: 'Qwen',
    role: 'Open-Weight LLM',
    logo: '/aset/ai-logos/qwen.svg',
  },
  {
    id: 'glm',
    name: 'GLM / Z.ai',
    role: 'Reasoning Model',
    logo: '/aset/ai-logos/zai-glm.svg',
    monochrome: true,
  },
];

const SLOT_COUNT = 6;
const PALM_ORIGIN = { x: 34.5, y: 72.2 };
const ORBIT_CENTER = { x: 24.5, y: 60.2 };
const ORBIT_RX = 13.4;
const ORBIT_RY = 8.4;
const ORBIT_TILT_RAD = -0.22;

interface HeroAgentOrchestrationProps {
  ready: boolean;
  reducedMotion: boolean;
  heroSectionRef: React.RefObject<HTMLElement | null>;
}

function computeOrbitPoint(theta: number) {
  const lx = Math.cos(theta) * ORBIT_RX;
  const ly = Math.sin(theta) * ORBIT_RY;
  const cosT = Math.cos(ORBIT_TILT_RAD);
  const sinT = Math.sin(ORBIT_TILT_RAD);

  const x = ORBIT_CENTER.x + (lx * cosT - ly * sinT);
  const y = ORBIT_CENTER.y + (lx * sinT + ly * cosT);
  const depth = Math.sin(theta);

  return { x, y, depth };
}

export default function HeroAgentOrchestration({
  ready,
  reducedMotion,
  heroSectionRef,
}: HeroAgentOrchestrationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const slotButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const beamLineRefs = useRef<(SVGLineElement | null)[]>([]);
  const palmNodeRef = useRef<HTMLDivElement>(null);

  const [slotPlatformIds, setSlotPlatformIds] = useState<number[]>([0, 1, 2, 3, 4, 5]);
  const slotPlatformIdsRef = useRef<number[]>([0, 1, 2, 3, 4, 5]);
  const nextPoolCursorRef = useRef(6);
  const lastSwapTimeRef = useRef(0);

  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const activeSlotRef = useRef<number | null>(null);

  const readyRef = useRef(ready);
  const emergeProgressRef = useRef(0);
  const scrollExitRef = useRef(0);
  const orbitPhaseRef = useRef(0.35);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerSmoothRef = useRef({ x: 0, y: 0 });
  const isInViewRef = useRef(true);
  const isTabVisibleRef = useRef(true);
  const rafIdRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);

  useEffect(() => {
    readyRef.current = ready;
  }, [ready]);

  useEffect(() => {
    activeSlotRef.current = activeSlot;
  }, [activeSlot]);

  // Paint all 6 medallions + tether lines directly onto DOM nodes (never reset by React re-renders)
  const paintFrame = useCallback(
    (now: number, dt: number) => {
      const canAdvance =
        readyRef.current &&
        !reducedMotion &&
        isInViewRef.current &&
        isTabVisibleRef.current;

      if (canAdvance && activeSlotRef.current === null && scrollExitRef.current < 0.85) {
        orbitPhaseRef.current += dt * 0.21;
      }

      pointerSmoothRef.current.x +=
        (pointerTargetRef.current.x - pointerSmoothRef.current.x) * Math.min(1, dt * 6);
      pointerSmoothRef.current.y +=
        (pointerTargetRef.current.y - pointerSmoothRef.current.y) * Math.min(1, dt * 6);

      const emerge = reducedMotion ? (readyRef.current ? 1 : 0) : emergeProgressRef.current;
      const exit = reducedMotion ? 0 : scrollExitRef.current;
      const presence = Math.max(0, emerge * (1 - exit));

      if (palmNodeRef.current) {
        palmNodeRef.current.style.opacity = String(presence);
        palmNodeRef.current.style.transform = `translate(-50%, -50%) scale(${0.5 + presence * 0.5})`;
      }

      for (let i = 0; i < SLOT_COUNT; i++) {
        const theta = orbitPhaseRef.current + (i * Math.PI * 2) / SLOT_COUNT;
        const { x: orbX, y: orbY, depth } = computeOrbitPoint(theta);

        const slotStagger = Math.max(
          0,
          Math.min(1, (emerge - i * 0.055) / (1 - (SLOT_COUNT - 1) * 0.055))
        );
        const slotFactor = reducedMotion ? (readyRef.current ? 1 : 0) : slotStagger * (1 - exit);
        const isActive = activeSlotRef.current === i;

        if (
          canAdvance &&
          !isActive &&
          depth < -0.96 &&
          now - lastSwapTimeRef.current > 4600 &&
          slotFactor > 0.85
        ) {
          lastSwapTimeRef.current = now;
          const nextPoolIdx = nextPoolCursorRef.current % AI_PLATFORMS.length;
          nextPoolCursorRef.current += 1;

          if (!slotPlatformIdsRef.current.includes(nextPoolIdx)) {
            const updated = [...slotPlatformIdsRef.current];
            updated[i] = nextPoolIdx;
            slotPlatformIdsRef.current = updated;
            setSlotPlatformIds(updated);
          }
        }

        const parallaxStrength = (1 + depth * 0.45) * 1.4;
        const targetX = orbX + pointerSmoothRef.current.x * parallaxStrength;
        const targetY = orbY + pointerSmoothRef.current.y * parallaxStrength * 0.7;

        const curX = PALM_ORIGIN.x + (targetX - PALM_ORIGIN.x) * slotFactor;
        const curY = PALM_ORIGIN.y + (targetY - PALM_ORIGIN.y) * slotFactor;

        const depthScale = 0.84 + (depth + 1) * 0.13;
        const finalScale =
          (0.28 + 0.72 * slotFactor) * depthScale * (isActive ? 1.2 : 1);
        const finalOpacity = slotFactor * (isActive ? 1 : 0.66 + (depth + 1) * 0.17);
        const zIndex = isActive ? 50 : Math.round(24 + depth * 10);

        const btn = slotButtonRefs.current[i];
        if (btn) {
          btn.style.left = `${curX.toFixed(2)}%`;
          btn.style.top = `${curY.toFixed(2)}%`;
          btn.style.opacity = finalOpacity.toFixed(3);
          btn.style.zIndex = String(zIndex);
          btn.style.transform = `translate(-50%, -50%) scale(${finalScale.toFixed(3)})`;
          btn.style.pointerEvents = slotFactor > 0.45 ? 'auto' : 'none';
        }

        const line = beamLineRefs.current[i];
        if (line) {
          line.setAttribute('x2', curX.toFixed(2));
          line.setAttribute('y2', curY.toFixed(2));
          line.setAttribute(
            'stroke-opacity',
            (slotFactor * (isActive ? 0.78 : 0.14 + (depth + 1) * 0.08)).toFixed(3)
          );
          line.setAttribute('stroke-width', isActive ? '0.32' : '0.16');
        }
      }
    },
    [reducedMotion]
  );

  // Start or restart the rAF loop safely whenever Hero re-enters view or tab regains focus
  const ensureLoopRunning = useCallback(() => {
    if (reducedMotion || !isInViewRef.current || !isTabVisibleRef.current) return;
    if (rafIdRef.current !== null) return;

    lastFrameTimeRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastFrameTimeRef.current) / 1000, 0.05);
      lastFrameTimeRef.current = now;
      paintFrame(now, dt);

      if (!reducedMotion && isInViewRef.current && isTabVisibleRef.current) {
        rafIdRef.current = requestAnimationFrame(step);
      } else {
        rafIdRef.current = null;
      }
    };

    rafIdRef.current = requestAnimationFrame(step);
  }, [paintFrame, reducedMotion]);

  // Phase 05: Progressive emergence from palm once Hero settles
  useEffect(() => {
    if (!ready) return;

    if (reducedMotion) {
      emergeProgressRef.current = 1;
      paintFrame(performance.now(), 0);
      return;
    }

    ensureLoopRunning();
    const proxy = { val: emergeProgressRef.current };
    const tween = gsap.to(proxy, {
      val: 1,
      duration: 0.95,
      ease: 'expo.out',
      onUpdate: () => {
        emergeProgressRef.current = proxy.val;
      },
    });

    return () => {
      tween.kill();
    };
  }, [ready, reducedMotion, ensureLoopRunning, paintFrame]);

  // Scroll Exit & Return: converge back toward palm as visitor leaves #home and restore on return
  useEffect(() => {
    const heroEl = heroSectionRef.current;
    if (!heroEl || reducedMotion) return;

    ensureGsapRegistered();

    const syncScrollProgress = () => {
      const rect = heroEl.getBoundingClientRect();
      const total = Math.max(rect.height * 0.65, 1);
      const progress = Math.max(0, Math.min(1, -rect.top / total));
      const normalized = Math.max(0, Math.min(1, (progress - 0.22) / 0.58));
      scrollExitRef.current = normalized;

      if (normalized < 1) {
        isInViewRef.current = rect.bottom > 0;
        ensureLoopRunning();
        paintFrame(performance.now(), 0);
      }
    };

    const st = ScrollTrigger.create({
      trigger: heroEl,
      start: 'top top',
      end: 'bottom 35%',
      scrub: true,
      onUpdate: (self) => {
        const normalized = Math.max(0, Math.min(1, (self.progress - 0.22) / 0.58));
        scrollExitRef.current = normalized;
        if (normalized < 1) {
          isInViewRef.current = true;
          ensureLoopRunning();
          paintFrame(performance.now(), 0);
        }
      },
    });

    // Also sync when returning to top via native scroll or Lenis
    window.addEventListener('scroll', syncScrollProgress, { passive: true });
    const onIntroDone = () => {
      ScrollTrigger.refresh();
      syncScrollProgress();
      ensureLoopRunning();
    };
    window.addEventListener('portfolio_intro_complete', onIntroDone);

    return () => {
      st.kill();
      window.removeEventListener('scroll', syncScrollProgress);
      window.removeEventListener('portfolio_intro_complete', onIntroDone);
    };
  }, [heroSectionRef, reducedMotion, ensureLoopRunning, paintFrame]);

  // Track viewport visibility & browser tab visibility and restart rAF on re-entry
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        isInViewRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          paintFrame(performance.now(), 0);
          ensureLoopRunning();
        }
      },
      { rootMargin: '160px 0px' }
    );
    io.observe(el);

    const onVisChange = () => {
      isTabVisibleRef.current = !document.hidden;
      if (isTabVisibleRef.current) {
        paintFrame(performance.now(), 0);
        ensureLoopRunning();
      }
    };
    document.addEventListener('visibilitychange', onVisChange);

    // Dismiss active tooltip on tap outside orbital container
    const onDocPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveSlot(null);
      }
    };
    document.addEventListener('pointerdown', onDocPointerDown, { passive: true });

    // Initial paint & loop start
    paintFrame(performance.now(), 0);
    ensureLoopRunning();

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisChange);
      document.removeEventListener('pointerdown', onDocPointerDown);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [ensureLoopRunning, paintFrame]);

  // Pointer depth parallax listener on Hero section
  useEffect(() => {
    const heroEl = heroSectionRef.current;
    if (!heroEl || reducedMotion) return;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = heroEl.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointerTargetRef.current = {
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      };
    };

    const onLeave = () => {
      pointerTargetRef.current = { x: 0, y: 0 };
    };

    heroEl.addEventListener('pointermove', onMove, { passive: true });
    heroEl.addEventListener('pointerleave', onLeave);

    return () => {
      heroEl.removeEventListener('pointermove', onMove);
      heroEl.removeEventListener('pointerleave', onLeave);
    };
  }, [heroSectionRef, reducedMotion]);

  const orbitRingPath = (() => {
    const pts: string[] = [];
    for (let s = 0; s <= 48; s++) {
      const t = (s / 48) * Math.PI * 2;
      const { x, y } = computeOrbitPoint(t);
      pts.push(`${s === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
    return `${pts.join(' ')} Z`;
  })();

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-30 pointer-events-none select-none"
      aria-label="AI workflow orchestration around hand"
    >
      {/* Subtle orbital ring + palm tether lines */}
      <svg
        className="absolute inset-0 w-full h-full overflow-visible"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d={orbitRingPath}
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth="0.16"
          strokeDasharray="1.4 2.1"
          strokeOpacity={ready ? 0.22 : 0}
          className="transition-opacity duration-700"
        />

        {slotPlatformIds.map((_, i) => (
          <line
            key={i}
            ref={(el) => {
              beamLineRefs.current[i] = el;
            }}
            x1={PALM_ORIGIN.x}
            y1={PALM_ORIGIN.y}
            x2={PALM_ORIGIN.x}
            y2={PALM_ORIGIN.y}
            stroke="hsl(var(--primary))"
            strokeWidth="0.16"
            strokeDasharray="0.9 1.2"
            strokeOpacity="0"
          />
        ))}
      </svg>

      {/* Subtle emerald palm origin node */}
      <div
        ref={palmNodeRef}
        className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-0"
        style={{ left: `${PALM_ORIGIN.x}%`, top: `${PALM_ORIGIN.y}%` }}
        aria-hidden="true"
      >
        <span className="relative flex h-3.5 w-3.5 items-center justify-center">
          {!reducedMotion && (
            <span className="absolute inline-flex h-8 w-8 rounded-full bg-primary/25 blur-sm animate-pulse" />
          )}
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary ring-2 ring-primary/30" />
        </span>
      </div>

      {/* 6 Orbital Medallions cycling through all 9 verified AI platform logos */}
      {slotPlatformIds.map((platformIdx, slotIndex) => {
        const platform = AI_PLATFORMS[platformIdx] ?? AI_PLATFORMS[0];
        const isActive = activeSlot === slotIndex;

        return (
          <button
            key={slotIndex}
            ref={(el) => {
              slotButtonRefs.current[slotIndex] = el;
            }}
            type="button"
            aria-label={`${platform.name} — ${platform.role}`}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setActiveSlot(slotIndex);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') {
                setActiveSlot((prev) => (prev === slotIndex ? null : prev));
              }
            }}
            onFocus={() => setActiveSlot(slotIndex)}
            onBlur={() => setActiveSlot((prev) => (prev === slotIndex ? null : prev))}
            onClick={() => setActiveSlot(slotIndex)}
            className={`group absolute w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full bg-card/92 backdrop-blur-md border flex items-center justify-center p-1.5 sm:p-2 transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-primary ${
              isActive
                ? 'border-primary shadow-[0_0_20px_rgba(16,185,129,0.35)]'
                : 'border-primary/35 shadow-sm hover:border-primary'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={platform.logo}
              alt={platform.name}
              width={26}
              height={26}
              className={`w-full h-full object-contain transition-opacity duration-200 ${
                platform.monochrome ? 'theme-mono-logo' : ''
              } ${platform.id === '9router' ? 'rounded-full' : ''}`}
            />

            {/* Floating platform label revealed on hover, focus, or tap */}
            <span
              className={`pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-1 bg-card/95 backdrop-blur-md border border-primary/50 text-[10px] font-mono font-bold tracking-wide text-foreground shadow-md transition-all duration-150 flex items-center gap-1.5 ${
                isActive ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
              <span>{platform.name}</span>
              <span className="text-muted-foreground font-normal hidden sm:inline">
                · {platform.role}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
