'use client';

import Image from 'next/image';
import { GraduationCap, Award } from 'lucide-react';
import type { About } from '@/types/about';
import { memo, useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, gsap } from '@/lib/animations/gsap';

interface AboutSectionProps {
  about: About | null;
}

const AboutSection = memo(function AboutSection({ about }: AboutSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (!about || !sectionRef.current) return;
      ensureGsapRegistered();

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 86%',
            once: true,
          },
        });

        // 1. Portrait vertical curtain wipe + inner image settle
        tl.fromTo(
          '[data-about-frame]',
          { clipPath: 'inset(100% 0% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.95, ease: 'expo.out', clearProps: 'clipPath' },
          0
        )
          .fromTo(
            '[data-about-photo]',
            { scale: 1.14 },
            { scale: 1, duration: 1.15, ease: 'expo.out', clearProps: 'transform' },
            0
          )
          .fromTo(
            '[data-about-stats]',
            { y: 24, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.65, ease: 'power3.out', clearProps: 'transform,opacity' },
            0.35
          )
          // 2. Masked editorial headline reveal
          .fromTo(
            '[data-about-title]',
            { yPercent: 110 },
            { yPercent: 0, duration: 0.8, ease: 'expo.out', clearProps: 'transform' },
            0.12
          )
          // 3. Emerald vertical spine draw + paragraphs stagger
          .fromTo(
            '[data-about-rule]',
            { scaleY: 0, transformOrigin: 'top center' },
            { scaleY: 1, duration: 0.85, ease: 'expo.out', clearProps: 'transform' },
            0.25
          )
          .fromTo(
            '[data-about-para]',
            { y: 18, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.6, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' },
            0.32
          )
          .fromTo(
            '[data-about-tags]',
            { y: 12, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity' },
            0.5
          );
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [about] }
  );

  if (!about) return null;

  return (
    <section ref={sectionRef} id="about" className="py-24 md:py-32 relative overflow-hidden bg-background">
      <div className="container mx-auto px-6 relative z-10">
        <div className="flex flex-col md:flex-row items-start gap-12 md:gap-20">

          {/* Left Column: Image */}
          <div className="w-full md:w-5/12 relative flex-shrink-0">
            <div
              data-about-frame
              className="relative aspect-[4/5] overflow-hidden border-2 border-foreground/20 dark:border-border group bg-card"
            >
              <div data-about-photo className="absolute inset-0 will-change-transform">
                <Image
                  src={about.about_photo || '/placeholder-about.jpg'}
                  alt="About Ichwal"
                  fill
                  loading="lazy"
                  sizes="(max-width: 768px) 100vw, 42vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>

              {/* Scrim overlay for legibility */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

              {/* Stats bar at bottom */}
              <div
                data-about-stats
                className="absolute bottom-0 left-0 right-0 p-5 bg-card/95 border-t border-border flex justify-between items-center z-10"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 text-primary border border-primary/20">
                    <GraduationCap size={20} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Education</p>
                    <p className="text-sm font-bold text-foreground leading-tight">{about.about_univ}</p>
                  </div>
                </div>
                <div className="w-px h-10 bg-border" />
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 text-primary border border-primary/20">
                    <Award size={20} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">GPA</p>
                    <p className="text-2xl font-black text-foreground leading-tight">{about.GPA}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Content */}
          <div className="w-full md:w-7/12 pt-2">
            <div className="overflow-hidden mb-6">
              <h2 data-about-title className="text-3xl md:text-5xl font-black tracking-tight leading-tight">
                Engineering Background.
              </h2>
            </div>

            <div className="relative pl-6">
              <div
                data-about-rule
                aria-hidden="true"
                className="absolute left-0 top-0 bottom-0 w-1 bg-primary"
              />
              <div className="text-base md:text-lg text-foreground/85 leading-relaxed font-normal mb-8 pt-1 text-justify space-y-5">
                {about.about_deskripsi.split('\n').map((paragraph, index) =>
                  paragraph.trim() ? (
                    <p data-about-para key={index}>
                      {paragraph}
                    </p>
                  ) : null
                )}
              </div>

              <div data-about-tags className="flex items-center gap-3 text-sm font-semibold text-primary">
                <span>Full-Stack Development</span>
                <span>·</span>
                <span>Ubuntu Server</span>
                <span>·</span>
                <span>DevOps &amp; CI/CD</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});

export default AboutSection;
