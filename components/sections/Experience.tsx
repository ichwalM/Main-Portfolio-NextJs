'use client';

import { motion, useMotionTemplate, useMotionValue, useTransform } from 'framer-motion';
import { useRef, memo } from 'react';
import { Calendar, MapPin, Briefcase } from 'lucide-react';
import type { Experience } from '@/types/experience';
import { formatDate } from '@/lib/utils';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, gsap } from '@/lib/animations/gsap';

interface ExperienceTimelineProps {
  experiences: Experience[];
}

const ExperienceCard = memo(function ExperienceCard({ experience, index }: { experience: Experience; index: number }) {
  const isCurrent = !experience.end_date;

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const handleMouseMove = ({ clientX, clientY, currentTarget }: React.MouseEvent) => {
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    mouseX.set((clientX - left) / width);
    mouseY.set((clientY - top) / height);
  };

  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  const spotX = useTransform(mouseX, [0, 1], ['0%', '100%']);
  const spotY = useTransform(mouseY, [0, 1], ['0%', '100%']);
  const spotlight = useMotionTemplate`radial-gradient(400px circle at ${spotX} ${spotY}, rgba(16, 185, 129, 0.08), transparent 80%)`;

  return (
    <div data-exp-row data-side={index % 2 === 0 ? 'left' : 'right'} className="relative pl-8 md:pl-0">
      {/* Timeline Node */}
      <div className="absolute left-0 md:left-1/2 top-0 -translate-x-[5px] md:-translate-x-1/2 z-20 flex flex-col items-center">
        <div
          data-exp-node
          className={`w-3 h-3 border-2 ${
            isCurrent
              ? 'bg-primary border-primary'
              : 'bg-background border-border'
          }`}
        >
          {isCurrent && (
            <div className="absolute inset-0 bg-primary animate-ping opacity-30" />
          )}
        </div>
      </div>

      {/* Card */}
      <div className={`md:w-1/2 relative pb-12 ${index % 2 === 0 ? 'md:pr-12 md:mr-auto' : 'md:pl-12 md:ml-auto'}`}>
        <div
          data-exp-card
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="group relative"
        >
          {/* Left accent border */}
          <div className={`absolute left-0 top-0 bottom-0 w-0.5 transition-colors duration-300 ${
            isCurrent ? 'bg-primary' : 'bg-border group-hover:bg-primary/50'
          }`} />

          <div className="relative bg-card border border-border group-hover:border-border/80 transition-colors duration-300 overflow-hidden pl-6 pr-6 py-6">
            {/* Spotlight effect */}
            <motion.div
              className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              style={{ background: spotlight }}
            />

            {/* Present Badge */}
            {isCurrent && (
              <div className="absolute top-5 right-5 flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 border border-primary/30">
                <div className="w-1.5 h-1.5 bg-primary animate-pulse" />
                <span className="text-xs font-semibold text-primary uppercase tracking-wider">Present</span>
              </div>
            )}

            {/* Company */}
            <div className="flex items-center gap-2 mb-2 text-primary">
              <Briefcase size={14} />
              <span className="text-xs tracking-wider uppercase font-semibold opacity-90">
                {experience.company}
              </span>
            </div>

            {/* Role */}
            <h3 className="text-xl font-black text-foreground mb-4 group-hover:text-primary transition-colors duration-200 tracking-tight">
              {experience.role}
            </h3>

            {/* Meta */}
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground mb-5 uppercase tracking-wider font-medium">
              <div className="flex items-center gap-1.5">
                <Calendar size={11} />
                <span>
                  {formatDate(experience.start_date)} - {experience.end_date ? formatDate(experience.end_date) : 'Now'}
                </span>
              </div>
              {experience.location && (
                <div className="flex items-center gap-1.5">
                  <MapPin size={11} />
                  <span>{experience.location}</span>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="text-sm text-muted-foreground leading-relaxed border-t border-border pt-4 flex flex-col gap-2.5">
              {experience.description.split('\n').map((line, i) => {
                const trimmedLine = line.trim();
                if (!trimmedLine) return null;

                if (trimmedLine.match(/^[•\-*]\s*/)) {
                  return (
                    <div key={i} className="flex gap-2 items-start pl-1 opacity-90 hover:opacity-100 transition-opacity">
                      <span className="text-primary text-[8px] mt-[6px]">■</span>
                      <span>{trimmedLine.replace(/^[•\-*]\s*/, '')}</span>
                    </div>
                  );
                }

                return <p key={i} className="mb-1">{trimmedLine}</p>;
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

const ExperienceTimeline = memo(function ExperienceTimeline({ experiences }: ExperienceTimelineProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const timelineWrapRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!sectionRef.current || !timelineWrapRef.current) return;
      ensureGsapRegistered();

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Header reveal
        gsap.fromTo(
          '[data-exp-title]',
          { yPercent: 110 },
          {
            yPercent: 0,
            duration: 0.8,
            ease: 'expo.out',
            clearProps: 'transform',
            scrollTrigger: { trigger: sectionRef.current, start: 'top 86%', once: true },
          }
        );

        gsap.fromTo(
          '[data-exp-sub]',
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            delay: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: sectionRef.current, start: 'top 86%', once: true },
          }
        );

        // Scroll-scrubbed vertical emerald progress spine
        gsap.fromTo(
          '[data-exp-spine]',
          { scaleY: 0, transformOrigin: 'top center' },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: timelineWrapRef.current,
              start: 'top 72%',
              end: 'bottom 68%',
              scrub: 0.35,
            },
          }
        );

        // Alternating directional choreography per timeline row
        const rows = sectionRef.current?.querySelectorAll<HTMLElement>('[data-exp-row]');
        rows?.forEach((row) => {
          const side = row.dataset.side;
          const node = row.querySelector('[data-exp-node]');
          const card = row.querySelector('[data-exp-card]');
          const xOffset = side === 'left' ? -36 : 36;

          const rowTl = gsap.timeline({
            scrollTrigger: {
              trigger: row,
              start: 'top 88%',
              once: true,
            },
          });

          if (node) {
            rowTl.fromTo(
              node,
              { scale: 0, opacity: 0 },
              { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(2)', clearProps: 'transform,opacity' },
              0
            );
          }

          if (card) {
            rowTl.fromTo(
              card,
              { x: xOffset, opacity: 0 },
              { x: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' },
              0.08
            );
          }
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [experiences] }
  );

  return (
    <section ref={sectionRef} id="experience" className="py-24 md:py-32 relative overflow-hidden bg-background">
      <div className="container mx-auto px-6">
        <div className="mb-16">
          <div className="overflow-hidden">
            <h2 data-exp-title className="text-4xl md:text-6xl font-black tracking-tighter leading-tight">
              Career Milestones &amp; Industry Experience.
            </h2>
          </div>
          <p data-exp-sub className="text-muted-foreground text-base mt-3 max-w-xl">
            Professional journey across software engineering, server administration, and infrastructure management.
          </p>
        </div>

        <div ref={timelineWrapRef} className="relative max-w-5xl mx-auto">
          {/* Timeline line */}
          <div className="absolute left-0 md:left-1/2 top-0 bottom-0 w-px bg-border z-0" />
          <div
            data-exp-spine
            className="absolute left-0 md:left-1/2 top-0 bottom-0 w-px bg-primary z-10 will-change-transform"
          />

          <div className="space-y-8">
            {experiences.map((exp, index) => (
              <ExperienceCard key={index} experience={exp} index={index} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
});

export default ExperienceTimeline;
