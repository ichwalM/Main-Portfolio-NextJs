'use client';

// Mount presets adapted from React Bits Animated Content and Fade Content.
// Copyright (c) 2026 David Haz. See react-bits-LICENSE.md.
// https://reactbits.dev/animations/animated-content
// https://reactbits.dev/animations/fade-content

import { gsap } from 'gsap';
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface RevealProps {
  children: ReactNode;
  className?: string;
}

interface MountRevealProps extends RevealProps {
  ready?: boolean;
  distance?: number;
  delay?: number;
  stagger?: number;
}

function MountReveal({ children, className, ready = true, distance = 0, delay = 0, stagger = 0 }: MountRevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element || !ready) return;

    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const targets = stagger > 0 ? Array.from(element.children) : element;
      const from = distance ? { opacity: 0, y: distance } : { opacity: 0 };
      const to = distance ? { opacity: 1, y: 0 } : { opacity: 1 };

      gsap.fromTo(targets, from, {
        ...to,
        duration: distance ? 0.4 : 0.24,
        ease: distance ? 'power3.out' : 'power2.out',
        delay,
        stagger,
        clearProps: distance ? 'opacity,transform' : 'opacity',
      });
    });

    return () => { media.revert(); };
  }, [ready, distance, delay, stagger]);

  return (
    <div ref={ref} className={`${className ?? ''}${ready ? '' : ' motion-safe:opacity-0 focus-within:opacity-100'}`}>
      {children}
    </div>
  );
}

export function AnimatedContent(props: Omit<MountRevealProps, 'distance'>) {
  return <MountReveal {...props} distance={12} />;
}

export function FadeContent(props: RevealProps) {
  return <MountReveal {...props} />;
}
