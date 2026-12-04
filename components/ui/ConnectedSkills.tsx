'use client';

import { Code2 } from 'lucide-react';
import Image from 'next/image';
import type { Skill } from '@/types/skill';
import { memo, useRef } from 'react';
import SkillLevelBadge from './SkillLevelBadge';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, gsap } from '@/lib/animations/gsap';

interface ConnectedSkillsProps {
  skills: Skill[];
}

const ConnectedSkills = memo(function AllSkillsGrid({ skills }: ConnectedSkillsProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!gridRef.current) return;
      ensureGsapRegistered();

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-skill-tile]',
          { y: 18, scale: 0.94, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.48,
            stagger: { amount: 0.42, from: 'start' },
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: gridRef.current,
              start: 'top 84%',
              once: true,
            },
          }
        );
      });

      return () => mm.revert();
    },
    { scope: gridRef, dependencies: [skills.length] }
  );

  return (
    <div
      ref={gridRef}
      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 w-full"
    >
      {skills.map((skill, index) => (
        <div
          key={`${skill.name}-${index}`}
          data-skill-tile
          className="group border border-border hover:border-primary/40 bg-card transition-all duration-200 p-4 flex flex-col items-center gap-3 relative"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
            {skill.icon ? (
              <Image src={skill.icon} alt="" fill loading="lazy" sizes="40px" className="object-contain" />
            ) : (
              <Code2 className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            )}
          </div>
          <span className="text-center text-xs font-bold leading-tight transition-colors group-hover:text-primary">
            {skill.name}
          </span>
          <SkillLevelBadge level={skill.level} />

          {/* Left accent */}
          <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
        </div>
      ))}
    </div>
  );
});

export default ConnectedSkills;
