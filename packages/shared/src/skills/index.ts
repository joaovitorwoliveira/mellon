import { GENERATED_SKILLS } from './generated/skill-catalogue.js';

export type SkillId = (typeof GENERATED_SKILLS)[number]['id'];
export type SkillStage = (typeof GENERATED_SKILLS)[number]['stage'];

export type Skill = {
  id: SkillId;
  name: string;
  description: string;
  stage: SkillStage;
  systemPrompt: string;
};

export const SKILL_IDS: readonly SkillId[] = GENERATED_SKILLS.map((skill) => skill.id);

export const SKILLS: Record<SkillId, Skill> = Object.fromEntries(
  GENERATED_SKILLS.map((skill) => [skill.id, skill]),
) as Record<SkillId, Skill>;

export const DEFAULT_SKILL_ID: SkillId = 'brainstorm';

export const DOCUMENT_STAGE_SKILL_IDS = [
  'brainstorm',
  'grill',
  'spec',
] as const satisfies readonly SkillId[];

export type DocumentStageSkillId = (typeof DOCUMENT_STAGE_SKILL_IDS)[number];

export const KICKOFF_STAGE_SKILL_IDS = [
  'brainstorm',
  'grill',
  'spec',
  'diagram',
] as const satisfies readonly SkillId[];

export type KickoffStageSkillId = (typeof KICKOFF_STAGE_SKILL_IDS)[number];

function isSkillId(id: string): id is SkillId {
  return (SKILL_IDS as readonly string[]).includes(id);
}

export function getSkill(id: string): Skill | null {
  if (!isSkillId(id)) {
    return null;
  }
  return SKILLS[id];
}

export function isDocumentStageSkillId(id: string): id is DocumentStageSkillId {
  return (DOCUMENT_STAGE_SKILL_IDS as readonly string[]).includes(id);
}

export function getNextKickoffSkillId(skillId: string): SkillId | null {
  const index = (KICKOFF_STAGE_SKILL_IDS as readonly string[]).indexOf(skillId);
  if (index < 0) {
    return null;
  }
  return KICKOFF_STAGE_SKILL_IDS[index + 1] ?? null;
}
