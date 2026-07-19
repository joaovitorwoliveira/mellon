import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
  DEFAULT_SKILL_ID,
  getNextKickoffSkillId,
  getSkill,
  KICKOFF_STAGE_SKILL_IDS,
  SKILL_IDS,
  SKILLS,
} from './index.js';

const DEFINITIONS_DIR = join(dirname(fileURLToPath(import.meta.url)), 'definitions');
const ATTRIBUTION_FILE_NAME = 'ATTRIBUTION.md';

function definitionIds(): string[] {
  return readdirSync(DEFINITIONS_DIR)
    .filter((name) => name.endsWith('.md'))
    .filter((name) => name !== ATTRIBUTION_FILE_NAME)
    .map((name) => name.replace(/\.md$/, ''))
    .sort();
}

describe('skill catalogue', () => {
  it('has one entry per definition file, matched by id', () => {
    expect([...SKILL_IDS].sort()).toEqual(definitionIds());
  });

  it('parses every skill with a non-empty name, description, stage, and system prompt', () => {
    for (const id of SKILL_IDS) {
      const skill = SKILLS[id];
      expect(skill.id).toBe(id);
      expect(skill.name.length).toBeGreaterThan(0);
      expect(skill.description.length).toBeGreaterThan(0);
      expect(skill.stage.length).toBeGreaterThan(0);
      expect(skill.systemPrompt.trim().length).toBeGreaterThan(0);
    }
  });

  it('gives each skill a distinct stage and system prompt', () => {
    const stages = SKILL_IDS.map((id) => SKILLS[id].stage);
    const prompts = SKILL_IDS.map((id) => SKILLS[id].systemPrompt);
    expect(new Set(stages).size).toBe(stages.length);
    expect(new Set(prompts).size).toBe(prompts.length);
  });

  it('does not leak language instructions into the system prompt bodies', () => {
    for (const id of SKILL_IDS) {
      expect(SKILLS[id].systemPrompt.toLowerCase()).not.toContain('respond in');
    }
  });

  it('defaults to a real skill', () => {
    expect(SKILL_IDS).toContain(DEFAULT_SKILL_ID);
  });

  it('getSkill returns the skill for a known id and null for an unknown one', () => {
    expect(getSkill('brainstorm')?.id).toBe('brainstorm');
    expect(getSkill('does-not-exist')).toBeNull();
  });

  it('orders kickoff stages brainstorm → grill → spec → diagram', () => {
    expect([...KICKOFF_STAGE_SKILL_IDS]).toEqual(['brainstorm', 'grill', 'spec', 'diagram']);
    expect(getNextKickoffSkillId('brainstorm')).toBe('grill');
    expect(getNextKickoffSkillId('grill')).toBe('spec');
    expect(getNextKickoffSkillId('spec')).toBe('diagram');
    expect(getNextKickoffSkillId('diagram')).toBeNull();
    expect(getNextKickoffSkillId('unknown')).toBeNull();
  });
});
