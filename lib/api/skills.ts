import { apiClient } from './client';
import type { Skill, SkillLevel, SkillsResponse } from '@/types/skill';

type ApiSkill = Omit<Skill, 'level'> & { level?: SkillLevel | null; proficiency?: number };

function getLevel({ level, proficiency = 0 }: ApiSkill): SkillLevel {
  if (level === 'expert' || level === 'intermediate' || level === 'beginner') return level;
  if (proficiency >= 90) return 'expert';
  if (proficiency >= 50) return 'intermediate';
  return 'beginner';
}

export async function getSkills(): Promise<SkillsResponse> {
  const categories = await apiClient<Record<string, ApiSkill[]>>('/skills', { revalidate: 60 });

  return Object.fromEntries(
    Object.entries(categories).map(([category, skills]) => [
      category,
      skills.map((skill) => ({ name: skill.name, icon: skill.icon, level: getLevel(skill) })),
    ]),
  );
}
