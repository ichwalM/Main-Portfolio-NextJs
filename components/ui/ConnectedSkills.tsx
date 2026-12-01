'use client';

import { motion } from 'framer-motion';
import { Code2 } from 'lucide-react';
import Image from 'next/image';
import type { Skill } from '@/types/skill';
import { staggerContainer, staggerItem } from '@/lib/animations/variants';
import { memo } from 'react';
import SkillLevelBadge from './SkillLevelBadge';

interface ConnectedSkillsProps {
  skills: Skill[];
}

const ConnectedSkills = memo(function AllSkillsGrid({ skills }: ConnectedSkillsProps) {
  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 w-full"
    >
      {skills.map((skill, index) => (
        <motion.div
          key={`${skill.name}-${index}`}
          variants={staggerItem}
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
        </motion.div>
      ))}
    </motion.div>
  );
});

export default ConnectedSkills;
