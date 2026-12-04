'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let registered = false;

export function ensureGsapRegistered() {
  if (typeof window === 'undefined' || registered) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({
    ignoreMobileResize: true,
  });
  registered = true;
}

export const MOTION_EASE = {
  editorial: 'expo.out',
  crisp: 'power3.out',
  smooth: 'power2.out',
  inOut: 'power3.inOut',
} as const;

export const INTRO_SESSION_KEY = 'ichwal_intro_seen_v1';

export function hasSeenIntro(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function markIntroSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
  } catch {
    // Ignore storage restriction errors in private browsing modes
  }
}

export { gsap, ScrollTrigger };
