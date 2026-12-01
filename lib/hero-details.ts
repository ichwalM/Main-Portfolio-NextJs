import type { About } from '@/types/about';
import type { Certificate } from '@/types/certificate';
import type { Experience } from '@/types/experience';
import type { Project } from '@/types/project';

export type HeroCardId = 'full-stack' | 'devops' | 'cloud-ai' | 'education';

export interface HeroDetail {
  title: string;
  summary?: string;
  href?: string;
  external?: boolean;
}

interface HeroSources {
  projects: Project[];
  experiences: Experience[];
  certificates: Certificate[];
  about: About | null;
}

const webStack = /\b(laravel|react|next[.\s-]*js|typescript)\b/i;
const infrastructure = /\b(devops|sysadmin|infrastructure|infrastruktur|servers?|ci\s*\/\s*cd|docker|system administrator|kubernetes)\b/i;
const cloud = /\b(cloud|gcp|aws|azure|gemini|vertex\s+ai)\b/i;

function techStack(project: Project): string[] {
  return Array.isArray(project.tech_stack)
    ? project.tech_stack
    : (project.tech_stack ?? '').split(',').map((tech) => tech.trim()).filter(Boolean);
}

function projectDetail(project: Project): HeroDetail {
  return {
    title: project.title,
    summary: techStack(project).join(' · '),
    href: `/projects/${project.slug}`,
  };
}

function dateValue(date?: string | null): number {
  return (date && Date.parse(date)) || 0;
}

export function getHeroDetails({ projects, experiences, certificates, about }: HeroSources): Record<HeroCardId, HeroDetail[]> {
  const university = about?.about_univ?.trim();
  const gpa = String(about?.GPA ?? '').trim();
  const cloudItems = [
    ...projects.filter((project) => techStack(project).some((tech) => cloud.test(tech))).map((project) => ({
      date: project.published_at,
      detail: projectDetail(project),
    })),
    ...certificates.filter(({ title, issuer }) => cloud.test(`${title} ${issuer}`)).map((certificate) => ({
      date: certificate.issue_date,
      detail: {
        title: certificate.title,
        summary: certificate.issuer,
        href: certificate.credential_url || undefined,
        external: Boolean(certificate.credential_url),
      },
    })),
  ];

  return {
    'full-stack': projects.filter((project) => techStack(project).some((tech) => webStack.test(tech)))
      .slice(0, 3).map(projectDetail),
    devops: experiences.filter(({ role, description }) => infrastructure.test(`${role} ${description}`))
      .slice(0, 3).map(({ role, company }) => ({ title: role, summary: company })),
    'cloud-ai': cloudItems.sort((a, b) => dateValue(b.date) - dateValue(a.date)).slice(0, 3).map(({ detail }) => detail),
    education: [
      ...(university ? [{ title: 'University', summary: university }] : []),
      ...(gpa ? [{ title: 'GPA', summary: gpa }] : []),
    ],
  };
}
