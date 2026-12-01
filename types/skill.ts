export type SkillLevel = 'expert' | 'intermediate' | 'beginner';

export interface Skill {
  name: string;
  level: SkillLevel;
  icon: string | null;
}

export interface SkillsByCategory {
  [category: string]: Skill[];
}

// API returns SkillsByCategory directly, no wrapper
export type SkillsResponse = SkillsByCategory;
