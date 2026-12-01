import type { SkillLevel } from '@/types/skill';

const labels: Record<SkillLevel, string> = {
  expert: 'Expert',
  intermediate: 'Intermediate',
  beginner: 'Beginner',
};

export default function SkillLevelBadge({ level }: { level: SkillLevel }) {
  return (
    <span className="max-w-full break-words border border-border bg-muted px-2 py-1 text-center text-xs font-semibold text-foreground">
      {labels[level]}
    </span>
  );
}
