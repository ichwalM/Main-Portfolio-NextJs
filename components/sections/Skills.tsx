'use client';

import { motion } from 'framer-motion';
import { useState, useRef, memo } from 'react';
import { Code2 } from 'lucide-react';
import Image from 'next/image';
import type { Skill, SkillsByCategory } from '@/types/skill';
import { staggerContainer, staggerItem } from '@/lib/animations/variants';
import ConnectedSkills from '@/components/ui/ConnectedSkills';
import SkillLevelBadge from '@/components/ui/SkillLevelBadge';
import { useGSAP } from '@gsap/react';
import { ensureGsapRegistered, gsap } from '@/lib/animations/gsap';

interface SkillsProps {
  skills: SkillsByCategory;
}

const SkillCard = memo(function SkillCard({ skill }: { skill: Skill }) {
  return (
    <motion.div
      variants={staggerItem}
      className="group relative border border-border bg-card p-6 transition-colors hover:border-primary/40"
    >
      <div className="mb-4 flex items-center gap-3">
        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center border border-border bg-surface">
          {skill.icon ? (
            <Image src={skill.icon} alt="" fill loading="lazy" sizes="36px" className="object-contain p-1.5" />
          ) : (
            <Code2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          )}
        </div>
        <h3 className="text-base font-bold group-hover:text-primary">{skill.name}</h3>
      </div>
      <SkillLevelBadge level={skill.level} />
      <div className="absolute inset-y-0 left-0 w-0.5 bg-primary opacity-0 transition-opacity group-hover:opacity-100" />
    </motion.div>
  );
});

const Skills = memo(function Skills({ skills }: SkillsProps) {
  const categories = Object.keys(skills);
  const displayCategories = ['All Skills', ...categories];
  const [activeCategory, setActiveCategory] = useState(displayCategories[0]);
  const sectionRef = useRef<HTMLElement>(null);

  const activeSkills = skills[activeCategory] || [];
  const allSkills = Object.values(skills).flat();

  useGSAP(
    () => {
      if (!sectionRef.current) return;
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

        tl.fromTo(
          '[data-skills-title]',
          { yPercent: 110 },
          { yPercent: 0, duration: 0.8, ease: 'expo.out', clearProps: 'transform' },
          0
        )
          .fromTo(
            '[data-skills-sub]',
            { y: 16, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity' },
            0.12
          )
          .fromTo(
            '[data-skills-tabs]',
            { y: 14, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity' },
            0.18
          )
          .fromTo(
            '[data-skills-stage]',
            { y: 24, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' },
            0.26
          );
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section ref={sectionRef} id="skills" className="py-24 md:py-32 relative overflow-hidden bg-background">
      <div className="container mx-auto px-6">
        <div className="mb-14">
          <div className="overflow-hidden">
            <h2 data-skills-title className="text-4xl md:text-6xl font-black tracking-tighter leading-tight mb-3">
              Technical Stack &amp; Domain Expertise.
            </h2>
          </div>
          <p data-skills-sub className="text-muted-foreground text-base max-w-xl">
            Languages, frameworks, and infrastructure tools utilized in production environments.
          </p>
        </div>

        {/* Category Tabs */}
        <div data-skills-tabs className="flex flex-wrap gap-2 mb-16 border-b border-border pb-4">
          {displayCategories.map((category, index) => (
            <motion.button
              key={category}
              onClick={() => setActiveCategory(category)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              whileTap={{ scale: 0.97 }}
              className={`relative px-5 py-2.5 font-bold text-xs tracking-[0.1em] uppercase transition-all duration-200 cursor-pointer ${
                activeCategory === category
                  ? 'bg-primary text-white'
                  : 'text-muted-foreground hover:text-foreground border border-border hover:border-foreground/30'
              }`}
            >
              {category}
              {activeCategory === category && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/30"
                  transition={{ type: 'spring', bounce: 0.15, duration: 0.4 }}
                />
              )}
            </motion.button>
          ))}
        </div>

        {/* Dynamic Content */}
        <div data-skills-stage className="min-h-[500px] w-full">
          {activeCategory === 'All Skills' ? (
            <motion.div
              key="graph"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              <ConnectedSkills skills={allSkills} />
            </motion.div>
          ) : (
            <motion.div
              key={activeCategory}
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full"
            >
              {activeSkills.map((skill) => (
                <SkillCard key={skill.name} skill={skill} />
              ))}
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
});

export default Skills;
