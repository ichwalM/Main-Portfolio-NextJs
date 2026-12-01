'use client';

import { useState, useRef, memo, useCallback, useEffect, useSyncExternalStore, type MouseEvent } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import {
  Github,
  Linkedin,
  Mail,
  Instagram,
  FileText,
  Code2,
  Server,
  Cloud,
  GraduationCap,
  ArrowRight,
  ArrowUpRight,
  type LucideIcon,
} from 'lucide-react';
import type { Profile } from '@/types/profile';
import type { HeroCardId, HeroDetail } from '@/lib/hero-details';
import HeroDetailsDialog from '@/components/ui/HeroDetailsDialog';
import { useReducedMotion } from '@/lib/hooks/useReducedMotion';

interface HeroProps {
  profile: Profile | null;
  details: Record<HeroCardId, HeroDetail[]>;
}

const socialIcons: Record<string, LucideIcon> = {
  github: Github,
  linkedin: Linkedin,
  email: Mail,
  instagram: Instagram,
};

function getFinePointer() {
  return window.matchMedia('(pointer: fine)').matches;
}

function subscribeToFinePointer(callback: () => void) {
  const query = window.matchMedia('(pointer: fine)');
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
}

export const Hero = memo(function Hero({ profile, details }: HeroProps) {
  const name = profile?.name || 'Ichwal';
  const resumeLink = profile?.resume_link;
  const socialLinks = profile?.social_links || {};
  const heroImage = profile?.hero_image;
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const imageSrc = heroImage && heroImage !== failedImage ? heroImage : '/ichwal-cutout.webp';

  // State for card interactions
  const [activeCardId, setActiveCardId] = useState<HeroCardId | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  function openDetails(event: MouseEvent<HTMLButtonElement>, cardId: HeroCardId) {
    triggerRef.current = event.currentTarget;
    setActiveCardId(cardId);
  }

  function closeDetails() {
    setActiveCardId(null);
    triggerRef.current?.focus({ preventScroll: true });
  }

  const isPointerFine = useSyncExternalStore(subscribeToFinePointer, getFinePointer, () => false);
  const reducedMotion = useReducedMotion();
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    const handleIntroDone = () => setIntroDone(true);
    window.addEventListener('portfolio_intro_complete', handleIntroDone);
    const fallbackTimer = setTimeout(() => setIntroDone(true), 2400);

    return () => {
      window.removeEventListener('portfolio_intro_complete', handleIntroDone);
      clearTimeout(fallbackTimer);
    };
  }, []);

  // Mouse parallax motion for 3D depth on center figure
  const containerRef = useRef<HTMLElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 25, stiffness: 120 };
  const smoothX = useSpring(mouseX, springConfig);
  const smoothY = useSpring(mouseY, springConfig);

  const rotateY = useTransform(smoothX, [-350, 350], [-6, 6]);
  const rotateX = useTransform(smoothY, [-350, 350], [6, -6]);
  const translateX = useTransform(smoothX, [-350, 350], [-8, 8]);
  const translateY = useTransform(smoothY, [-350, 350], [-6, 6]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if (!isPointerFine || reducedMotion || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    mouseX.set(e.clientX - centerX);
    mouseY.set(e.clientY - centerY);
  }, [isPointerFine, reducedMotion, mouseX, mouseY]);

  const handleMouseLeave = useCallback(() => {
    mouseX.set(0);
    mouseY.set(0);
  }, [mouseX, mouseY]);

  // Pointing containers data matching mockup in frontend/docs/design/home-section.png
  const calloutCards = [
    {
      id: 'full-stack',
      link: { href: '/projects', label: 'Explore projects' },
      title: 'Full Stack Engineer',
      description: 'Building end-to-end web apps with Laravel, Next.js, and TypeScript. Focus on clean code and scalable architecture.',
      icon: Code2,
      tags: ['Laravel', 'Next.js', 'TypeScript', 'REST APIs'],
    },
    {
      id: 'devops',
      link: { href: '#experience', label: 'View experience' },
      title: 'DevOps & SysAdmin',
      description: 'CI/CD pipeline automation, Docker containerization, Ubuntu Server tuning, and reliable cloud deployments.',
      icon: Server,
      tags: ['Docker', 'CI/CD', 'Ubuntu Server', 'Nginx', 'DevOps'],
    },
    {
      id: 'cloud-ai',
      link: { href: '#certificates', label: 'View certificates' },
      title: 'Cloud & AI Solutions',
      description: 'Google Cloud credentials and applications built with Gemini and Vertex AI.',
      icon: Cloud,
      tags: ['Google Cloud', 'Gemini AI', 'Vertex AI'],
    },
    {
      id: 'education',
      link: { href: '#about', label: 'About me' },
      title: 'Informatics Engineering',
      description: 'Academic background in informatics engineering.',
      icon: GraduationCap,
      tags: [],
    },
  ] satisfies { id: HeroCardId; title: string; description: string; tags: string[]; icon: LucideIcon; link: { href: string; label: string } }[];
  const activeCard = calloutCards.find((card) => card.id === activeCardId);

  return (
    <section
      ref={containerRef}
      id="home"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative min-h-[100dvh] w-full flex flex-col justify-between items-center overflow-hidden bg-background text-foreground pt-20 pb-8 px-4 sm:px-6 lg:px-8 select-none"
    >
      {/* Main Content Layout Container */}
      <div className="relative z-20 w-full max-w-7xl mx-auto flex-1 flex flex-col justify-between items-center py-2 sm:py-4">

        {/* Top Header Bar — Display H1 Headline with Harmonious Contrast */}
        <motion.div
          initial={{ opacity: 0, y: -15 }}
          animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: -15 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="w-full flex flex-col sm:flex-row justify-between items-center gap-2 sm:gap-4 px-2 sm:px-4 text-center sm:text-left"
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="w-2.5 h-2.5 bg-primary rounded-full inline-block motion-safe:animate-pulse shrink-0" />
            <h1 className="text-lg sm:text-2xl md:text-3xl font-black tracking-tight uppercase">
              {name}
              <span className="text-muted-foreground text-xs sm:text-base font-medium normal-case tracking-normal ml-2 sm:ml-3">
                · Full Stack &amp; DevOps Engineer
              </span>
            </h1>
          </div>
          <div className="text-xs sm:text-sm text-muted-foreground font-medium">
            Makassar, Indonesia · Open for Projects
          </div>
        </motion.div>

        {/* Hero Interactive Stage: Center Cutout Figure + Ribbons Anchored Right Behind the Person */}
        <div className="relative w-full flex-1 min-h-[480px] sm:min-h-[580px] md:min-h-[680px] lg:min-h-[760px] xl:min-h-[820px] flex items-center justify-center my-2 sm:my-4">

          {/* Background Architectural Watermark SVG (Full Screen Width, behind the person) */}
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-screen h-full flex items-center justify-center pointer-events-none select-none z-0 overflow-visible"
            aria-hidden="true"
          >
            <svg className="w-full h-full opacity-[0.035] dark:opacity-[0.05]" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid meet">
              <text
                x="50%"
                y="52%"
                textAnchor="middle"
                dominantBaseline="middle"
                fill="currentColor"
                fontSize="260"
                fontWeight="900"
                letterSpacing="-0.06em"
              >
                {name.toUpperCase()}
              </text>
            </svg>
          </div>

          {/* =========================================================================
              CROSSING DIAGONAL MARQUEE RIBBONS ("Text full stack devops engineer")
              Two diagonal ribbons crossing in an "X" shape directly behind the person!
              Centered within the Hero Stage so they sit PAS DI BELAKANG on mobile,
              and spanning FULL SCREEN (edge-to-edge) on desktop without being cut off by the card container!
              ========================================================================= */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-screen h-full flex items-center justify-center pointer-events-none z-10 overflow-visible" aria-hidden="true">
            {/* Ribbon 1: Slanted top-left to bottom-right (-10deg on mobile, -9deg on desktop) */}
            <motion.div
              initial={{ opacity: 0, scaleX: 0.85 }}
              animate={introDone ? { opacity: 1, scaleX: 1 } : { opacity: 0, scaleX: 0.85 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="absolute w-[280vw] sm:w-[220vw] lg:w-[200vw] -rotate-[10deg] lg:-rotate-[9deg] bg-card/90 text-primary border-y border-primary/30 py-2 sm:py-2.5 font-sans text-xs sm:text-sm font-bold tracking-wider uppercase flex overflow-hidden backdrop-blur-xs shadow-xs"
            >
              <motion.div
                className="flex shrink-0 items-center gap-6 sm:gap-8 whitespace-nowrap"
                animate={reducedMotion ? { x: 0 } : { x: ['0%', '-50%'] }}
                transition={{ duration: 34, repeat: Infinity, ease: 'linear' }}
              >
                {[...Array(4)].map((_, i) => (
                  <span key={i} className="flex items-center gap-6 sm:gap-8">
                    <span>FULL STACK DEVELOPER</span>
                    <span className="opacity-50">/</span>
                    <span>DEVOPS ENGINEER</span>
                    <span className="opacity-50">/</span>
                    <span>UBUNTU SERVER MANAGEMENT</span>
                    <span className="opacity-50">/</span>
                    <span>LARAVEL &amp; NEXT.JS</span>
                    <span className="opacity-50">/</span>
                    <span>SYSTEM ARCHITECTURE</span>
                    <span className="opacity-50">/</span>
                  </span>
                ))}
              </motion.div>
            </motion.div>

            {/* Ribbon 2: Slanted bottom-left to top-right (+10deg on mobile, +9deg on desktop) (crossing Ribbon 1) */}
            <motion.div
              initial={{ opacity: 0, scaleX: 0.85 }}
              animate={introDone ? { opacity: 1, scaleX: 1 } : { opacity: 0, scaleX: 0.85 }}
              transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="absolute w-[280vw] sm:w-[220vw] lg:w-[200vw] rotate-[10deg] lg:rotate-[9deg] bg-muted/80 text-foreground border-y border-border py-2 sm:py-2.5 font-sans text-xs sm:text-sm font-bold tracking-wider uppercase flex overflow-hidden backdrop-blur-xs shadow-xs"
            >
              <motion.div
                className="flex shrink-0 items-center gap-6 sm:gap-8 whitespace-nowrap"
                animate={reducedMotion ? { x: 0 } : { x: ['-50%', '0%'] }}
                transition={{ duration: 34, repeat: Infinity, ease: 'linear' }}
              >
                {[...Array(4)].map((_, i) => (
                  <span key={i} className="flex items-center gap-6 sm:gap-8">
                    <span>CI/CD &amp; DOCKER DEPLOYMENTS</span>
                    <span className="opacity-50">/</span>
                    <span>15+ GOOGLE CLOUD SKILL BADGES</span>
                    <span className="opacity-50">/</span>
                    <span>DEVOPS &amp; LINUX INFRASTRUCTURE</span>
                    <span className="opacity-50">/</span>
                    <span>GEMINI AI SOLUTIONS</span>
                    <span className="opacity-50">/</span>
                    <span>SYSTEM OBSERVABILITY</span>
                    <span className="opacity-50">/</span>
                  </span>
                ))}
              </motion.div>
            </motion.div>
          </div>

          {/* =========================================================================
              CENTER ANIMATED CUTOUT PHOTO (NO WATERMARK, NO BACKGROUND)
              Sits in front of crossing ribbons and arrows (z-30), with smooth 3D tilt & idle float
              ========================================================================= */}
          <motion.div
            style={
              isPointerFine
                ? {
                    rotateX,
                    rotateY,
                    x: translateX,
                    y: translateY,
                    transformStyle: 'preserve-3d',
                  }
                : {}
            }
            initial={{ opacity: 0, scale: 0.90, y: 35 }}
            animate={introDone ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.90, y: 35 }}
            transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-30 flex flex-col items-center justify-center pointer-events-none"
          >
            {/* Gentle idle float animation */}
            <motion.div
              animate={reducedMotion ? { y: 0 } : { y: [0, -8, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="relative flex flex-col items-center"
            >
              {/* Grounding Halo for Depth */}
              <motion.div
                initial={{ opacity: 0, scale: 0.6 }}
                animate={introDone ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.6 }}
                transition={{ duration: 1.1, delay: 0.3 }}
                className="absolute inset-0 bg-primary/15 blur-3xl rounded-full scale-90 -z-10 pointer-events-none"
                aria-hidden="true"
              />

              {/* The Cutout Image (Watermark-free, transparent background, heroic size) */}
              <div className="relative w-[320px] sm:w-[440px] md:w-[520px] lg:w-[600px] xl:w-[680px] 2xl:w-[740px] h-[460px] sm:h-[580px] md:h-[680px] lg:h-[760px] xl:h-[840px] 2xl:h-[890px] drop-shadow-[0_25px_45px_rgba(0,0,0,0.5)]">
                <Image
                  src={imageSrc}
                  alt={`${name} — Full Stack Developer & DevOps Engineer`}
                  fill
                  priority
                  sizes="(max-width: 640px) 320px, (max-width: 768px) 460px, (max-width: 1024px) 540px, (max-width: 1280px) 620px, 740px"
                  className="object-contain object-bottom select-none pointer-events-none"
                  onError={() => { if (heroImage && imageSrc === heroImage) setFailedImage(heroImage); }}
                />
              </div>

              {/* Center Grounding Pedestal Label */}
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={introDone ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 20, scale: 0.95 }}
                transition={{ delay: 0.5, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="mt-[-16px] sm:mt-[-20px] z-40 px-4 sm:px-6 py-2 sm:py-2.5 rounded-full sm:rounded-none bg-card text-foreground border border-border sm:border-2 font-bold text-xs sm:text-sm tracking-tight flex items-center gap-2 sm:gap-2.5 shadow-sm max-w-[90vw] truncate"
              >
                <span className="w-2 h-2 bg-primary rounded-full motion-safe:animate-pulse shrink-0" />
                <span className="truncate">ICHWAL · FULL STACK &amp; DEVOPS ENGINEER</span>
              </motion.div>
            </motion.div>
          </motion.div>

          {/* =========================================================================
              FOUR POINTING CONTAINERS WITH TECHNICAL ANGULAR ARROWS (DESKTOP)
              Layered at z-20 so arrows tuck cleanly BEHIND the person figure (z-30)!
              Arrows are technical, stiff / angular (not rounded) with sharp chamfers.
              ========================================================================= */}

          {/* CARD 1: TOP LEFT — Full Stack Engineer */}
          <div className="hidden lg:block absolute top-4 xl:top-8 left-4 xl:left-12 z-20 max-w-[310px] xl:max-w-[340px]">
            <motion.button
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: -35, y: -15, scale: 0.96 }}
              animate={reducedMotion ? { opacity: 1, x: 0, y: 0, scale: 1 } : introDone ? { opacity: 1, x: 0, y: 0, scale: 1 } : { opacity: 0, x: -35, y: -15, scale: 0.96 }}
              transition={{ delay: 0.3, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              type="button"
              aria-haspopup="dialog"
              aria-label={calloutCards[0].title}
              onClick={(event) => openDetails(event, calloutCards[0].id)}
              className="relative w-full cursor-pointer border-2 border-border bg-card p-5 text-left transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="flex items-center gap-2.5 mb-2">
                <Code2 className="w-5 h-5 text-primary" />
                <span className="text-base font-black tracking-tight">{calloutCards[0].title}</span>
                <ArrowUpRight className="ml-auto h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              </span>
              <span className="mb-3 block text-sm leading-relaxed text-muted-foreground">
                {calloutCards[0].description}
              </span>
              <span className="flex flex-wrap gap-1.5">
                {calloutCards[0].tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 bg-muted text-xs font-semibold text-foreground">
                    {t}
                  </span>
                ))}
              </span>

              {/* Technical Angular Arrow (Behind the Person, Staged SVG Draw Animation) */}
              <span aria-hidden="true" className="absolute left-full top-1/2 -translate-y-1/2 pointer-events-none w-40 xl:w-52 h-24 overflow-visible">
                <svg className="w-full h-full overflow-visible" viewBox="0 0 150 80" fill="none">
                  <motion.rect
                    x="0"
                    y="16"
                    width="4.5"
                    height="4.5"
                    fill="hsl(var(--primary))"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={introDone ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                    transition={{ delay: 0.4, duration: 0.2 }}
                  />
                  <motion.path
                    d="M 0,18 L 55,18 L 135,58"
                    stroke="hsl(var(--primary))"
                    strokeWidth="2.5"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={introDone ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                    transition={{ delay: 0.45, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className="transition-colors"
                  />
                  <motion.polygon
                    points="135,58 120,48 124,62"
                    fill="hsl(var(--primary))"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={introDone ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                    transition={{ delay: 0.85, duration: 0.25 }}
                    className="transition-colors origin-center"
                  />
                </svg>
              </span>
            </motion.button>
          </div>

          {/* CARD 2: BOTTOM LEFT — DevOps & SysAdmin */}
          <div className="hidden lg:block absolute bottom-4 xl:bottom-8 left-4 xl:left-12 z-20 max-w-[310px] xl:max-w-[340px]">
            <motion.button
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: -35, y: 15, scale: 0.96 }}
              animate={reducedMotion ? { opacity: 1, x: 0, y: 0, scale: 1 } : introDone ? { opacity: 1, x: 0, y: 0, scale: 1 } : { opacity: 0, x: -35, y: 15, scale: 0.96 }}
              transition={{ delay: 0.4, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              type="button"
              aria-haspopup="dialog"
              aria-label={calloutCards[1].title}
              onClick={(event) => openDetails(event, calloutCards[1].id)}
              className="relative w-full cursor-pointer border-2 border-border bg-card p-5 text-left transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="flex items-center gap-2.5 mb-2">
                <Server className="w-5 h-5 text-primary" />
                <span className="text-base font-black tracking-tight">{calloutCards[1].title}</span>
                <ArrowUpRight className="ml-auto h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              </span>
              <span className="mb-3 block text-sm leading-relaxed text-muted-foreground">
                {calloutCards[1].description}
              </span>
              <span className="flex flex-wrap gap-1.5">
                {calloutCards[1].tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 bg-muted text-xs font-semibold text-foreground">
                    {t}
                  </span>
                ))}
              </span>

              {/* Technical Angular Arrow (Behind the Person, Staged SVG Draw Animation) */}
              <span aria-hidden="true" className="absolute left-full top-1/2 -translate-y-1/2 pointer-events-none w-40 xl:w-52 h-24 overflow-visible">
                <svg className="w-full h-full overflow-visible" viewBox="0 0 150 80" fill="none">
                  <motion.rect
                    x="0"
                    y="58"
                    width="4.5"
                    height="4.5"
                    fill="hsl(var(--primary))"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={introDone ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                    transition={{ delay: 0.5, duration: 0.2 }}
                  />
                  <motion.path
                    d="M 0,60 L 55,60 L 135,20"
                    stroke="hsl(var(--primary))"
                    strokeWidth="2.5"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={introDone ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                    transition={{ delay: 0.55, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className="transition-colors"
                  />
                  <motion.polygon
                    points="135,20 124,16 120,30"
                    fill="hsl(var(--primary))"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={introDone ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                    transition={{ delay: 0.95, duration: 0.25 }}
                    className="transition-colors origin-center"
                  />
                </svg>
              </span>
            </motion.button>
          </div>

          {/* CARD 3: TOP RIGHT — Cloud & AI Solutions */}
          <div className="hidden lg:block absolute top-4 xl:top-8 right-4 xl:right-12 z-20 max-w-[310px] xl:max-w-[340px]">
            <motion.button
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: 35, y: -15, scale: 0.96 }}
              animate={reducedMotion ? { opacity: 1, x: 0, y: 0, scale: 1 } : introDone ? { opacity: 1, x: 0, y: 0, scale: 1 } : { opacity: 0, x: 35, y: -15, scale: 0.96 }}
              transition={{ delay: 0.35, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              type="button"
              aria-haspopup="dialog"
              aria-label={calloutCards[2].title}
              onClick={(event) => openDetails(event, calloutCards[2].id)}
              className="relative w-full cursor-pointer border-2 border-border bg-card p-5 text-left transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="flex items-center gap-2.5 mb-2">
                <Cloud className="w-5 h-5 text-primary" />
                <span className="text-base font-black tracking-tight">{calloutCards[2].title}</span>
                <ArrowUpRight className="ml-auto h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              </span>
              <span className="mb-3 block text-sm leading-relaxed text-muted-foreground">
                {calloutCards[2].description}
              </span>
              <span className="flex flex-wrap gap-1.5">
                {calloutCards[2].tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 bg-muted text-xs font-semibold text-foreground">
                    {t}
                  </span>
                ))}
              </span>

              {/* Technical Angular Arrow (Behind the Person, Staged SVG Draw Animation) */}
              <span aria-hidden="true" className="absolute right-full top-1/2 -translate-y-1/2 pointer-events-none w-40 xl:w-52 h-24 overflow-visible">
                <svg className="w-full h-full overflow-visible" viewBox="0 0 150 80" fill="none">
                  <motion.rect
                    x="145.5"
                    y="16"
                    width="4.5"
                    height="4.5"
                    fill="hsl(var(--primary))"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={introDone ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                    transition={{ delay: 0.45, duration: 0.2 }}
                  />
                  <motion.path
                    d="M 150,18 L 95,18 L 15,58"
                    stroke="hsl(var(--primary))"
                    strokeWidth="2.5"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={introDone ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                    transition={{ delay: 0.5, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className="transition-colors"
                  />
                  <motion.polygon
                    points="15,58 26,62 30,48"
                    fill="hsl(var(--primary))"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={introDone ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                    transition={{ delay: 0.9, duration: 0.25 }}
                    className="transition-colors origin-center"
                  />
                </svg>
              </span>
            </motion.button>
          </div>

          {/* CARD 4: BOTTOM RIGHT — Informatics Engineering */}
          <div className="hidden lg:block absolute bottom-4 xl:bottom-8 right-4 xl:right-12 z-20 max-w-[310px] xl:max-w-[340px]">
            <motion.button
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: 35, y: 15, scale: 0.96 }}
              animate={reducedMotion ? { opacity: 1, x: 0, y: 0, scale: 1 } : introDone ? { opacity: 1, x: 0, y: 0, scale: 1 } : { opacity: 0, x: 35, y: 15, scale: 0.96 }}
              transition={{ delay: 0.45, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              type="button"
              aria-haspopup="dialog"
              aria-label={calloutCards[3].title}
              onClick={(event) => openDetails(event, calloutCards[3].id)}
              className="relative w-full cursor-pointer border-2 border-border bg-card p-5 text-left transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="flex items-center gap-2.5 mb-2">
                <GraduationCap className="w-5 h-5 text-primary" />
                <span className="text-base font-black tracking-tight">{calloutCards[3].title}</span>
                <ArrowUpRight className="ml-auto h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              </span>
              <span className="mb-3 block text-sm leading-relaxed text-muted-foreground">
                {calloutCards[3].description}
              </span>
              <span className="flex flex-wrap gap-1.5">
                {calloutCards[3].tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 bg-muted text-xs font-semibold text-foreground">
                    {t}
                  </span>
                ))}
              </span>

              {/* Technical Angular Arrow (Behind the Person, Staged SVG Draw Animation) */}
              <span aria-hidden="true" className="absolute right-full top-1/2 -translate-y-1/2 pointer-events-none w-40 xl:w-52 h-24 overflow-visible">
                <svg className="w-full h-full overflow-visible" viewBox="0 0 150 80" fill="none">
                  <motion.rect
                    x="145.5"
                    y="58"
                    width="4.5"
                    height="4.5"
                    fill="hsl(var(--primary))"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={introDone ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                    transition={{ delay: 0.55, duration: 0.2 }}
                  />
                  <motion.path
                    d="M 150,60 L 95,60 L 15,20"
                    stroke="hsl(var(--primary))"
                    strokeWidth="2.5"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={introDone ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                    transition={{ delay: 0.6, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className="transition-colors"
                  />
                  <motion.polygon
                    points="15,20 30,30 26,16"
                    fill="hsl(var(--primary))"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={introDone ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                    transition={{ delay: 1.0, duration: 0.25 }}
                    className="transition-colors origin-center"
                  />
                </svg>
              </span>
            </motion.button>
          </div>

        </div>

        {/* Mobile / Tablet 2x2 Grid of Callout Cards (Harmonious borders) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={introDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ delay: 0.35, duration: 0.5 }}
          className="lg:hidden w-full grid grid-cols-1 sm:grid-cols-2 gap-3.5 my-4 z-30"
        >
          {calloutCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                aria-haspopup="dialog"
                aria-label={card.title}
                onClick={(event) => openDetails(event, card.id)}
                className="cursor-pointer rounded-xl border border-border/80 bg-card p-4 text-left shadow-xs transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span className="flex items-center gap-2 mb-1.5">
                  <Icon className="w-4 h-4 text-primary" />
                  <span className="text-sm font-bold tracking-tight">{card.title}</span>
                  <ArrowUpRight className="ml-auto h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                </span>
                <span className="mb-2.5 block text-xs leading-normal text-muted-foreground">
                  {card.description}
                </span>
                <span className="flex flex-wrap gap-1">
                  {card.tags.map((t) => (
                    <span key={t} className="px-2 py-0.5 bg-muted rounded-md text-[11px] font-semibold text-foreground">
                      {t}
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
        </motion.div>

        {/* Action Controls & Social Links Bar */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border/70 z-30">
          {/* Action CTAs — Harmonious styling */}
          <div className="flex flex-wrap items-center gap-3 justify-center sm:justify-start">
            <Link
              href="/projects"
              className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm tracking-wide flex items-center gap-2 hover:opacity-90 transition-opacity shadow-xs"
            >
              <span>Explore Projects</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {resumeLink && (
              <a
                href={resumeLink}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-2.5 rounded-xl bg-card hover:bg-muted border border-border text-foreground font-bold text-sm tracking-wide flex items-center gap-2 transition-colors"
                aria-label={`View ${name}'s CV in a new tab`}
              >
                <FileText className="w-4 h-4" />
                <span>Resume / CV</span>
              </a>
            )}

            <a
              href="#contact"
              className="px-6 py-2.5 rounded-xl bg-transparent hover:bg-primary/10 border border-primary/50 text-primary font-bold text-sm tracking-wide flex items-center gap-2 transition-colors"
            >
              <span>Contact Me</span>
            </a>
          </div>

          {/* Social Links */}
          <div className="flex items-center gap-2.5 justify-center">
            {Object.entries(socialLinks).map(([key, url]) => {
              const Icon = socialIcons[key];
              if (!Icon || !url) return null;

              return (
                <a
                  key={key}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-lg border border-border bg-card text-muted-foreground flex items-center justify-center hover:border-primary hover:text-primary transition-colors"
                  aria-label={`${key} profile`}
                >
                  <Icon className="w-4 h-4" />
                </a>
              );
            })}
          </div>
        </div>

      </div>
      {activeCard && <HeroDetailsDialog card={activeCard} details={details[activeCard.id]} onClose={closeDetails} />}
    </section>
  );
});

export default Hero;
