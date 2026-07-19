#!/usr/bin/env node
// Parses packages/shared/src/skills/definitions/*.md into a committed TS
// catalogue. Run via `pnpm --filter @mellon/shared generate:skills`, or
// automatically as part of `build`. No runtime frontmatter dependency
// (e.g. gray-matter) is used on purpose: the parser here only ever runs at
// build time, and its output must stay a plain TS import for tsc / Vite /
// ts-jest to consume identically.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const DEFINITIONS_DIR = join(SCRIPT_DIR, '..', 'src', 'skills', 'definitions');
const OUTPUT_FILE = join(SCRIPT_DIR, '..', 'src', 'skills', 'generated', 'skill-catalogue.ts');
const ATTRIBUTION_FILE_NAME = 'ATTRIBUTION.md';

const FRONTMATTER_DELIMITER = '---';
const REQUIRED_FRONTMATTER_KEYS = ['id', 'name', 'description', 'stage'];
const ID_PATTERN = /^[a-z][a-z0-9-]*$/;

function fail(message) {
  console.error(`[generate-skills] ${message}`);
  process.exit(1);
}

function stripMatchingQuotes(value) {
  const isDoubleQuoted = value.startsWith('"') && value.endsWith('"') && value.length >= 2;
  const isSingleQuoted = value.startsWith("'") && value.endsWith("'") && value.length >= 2;
  if (isDoubleQuoted || isSingleQuoted) {
    return value.slice(1, -1);
  }
  return value;
}

function parseFrontmatterFields(frontmatterLines, fileName) {
  const fields = {};
  for (const line of frontmatterLines) {
    if (line.trim() === '') continue;

    const separatorIndex = line.indexOf(':');
    if (separatorIndex === -1) {
      fail(`${fileName}: malformed frontmatter line "${line}" (expected "key: value").`);
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = stripMatchingQuotes(line.slice(separatorIndex + 1).trim());
    fields[key] = value;
  }
  return fields;
}

function validateFrontmatterKeys(fields, fileName) {
  const actualKeys = Object.keys(fields).sort();
  const expectedKeys = [...REQUIRED_FRONTMATTER_KEYS].sort();

  const missing = expectedKeys.filter((key) => !actualKeys.includes(key));
  if (missing.length > 0) {
    fail(`${fileName}: frontmatter is missing required key(s): ${missing.join(', ')}.`);
  }

  const unexpected = actualKeys.filter((key) => !expectedKeys.includes(key));
  if (unexpected.length > 0) {
    fail(`${fileName}: frontmatter has unexpected key(s): ${unexpected.join(', ')}.`);
  }

  for (const key of REQUIRED_FRONTMATTER_KEYS) {
    if (fields[key].length === 0) {
      fail(`${fileName}: frontmatter key "${key}" must not be empty.`);
    }
  }
}

function parseSkillFile(fileName, raw) {
  const lines = raw.split('\n');

  if (lines[0]?.trim() !== FRONTMATTER_DELIMITER) {
    fail(`${fileName}: expected frontmatter to start with "---" on the first line.`);
  }

  const closingIndex = lines.findIndex(
    (line, index) => index > 0 && line.trim() === FRONTMATTER_DELIMITER,
  );
  if (closingIndex === -1) {
    fail(`${fileName}: frontmatter is missing a closing "---".`);
  }

  const fields = parseFrontmatterFields(lines.slice(1, closingIndex), fileName);
  validateFrontmatterKeys(fields, fileName);

  const idFromFileName = fileName.replace(/\.md$/, '');
  if (!ID_PATTERN.test(fields.id)) {
    fail(`${fileName}: id "${fields.id}" must be lowercase kebab-case.`);
  }
  if (fields.id !== idFromFileName) {
    fail(
      `${fileName}: frontmatter id "${fields.id}" must match the file name "${idFromFileName}".`,
    );
  }

  const systemPrompt = lines
    .slice(closingIndex + 1)
    .join('\n')
    .replace(/^\n+/, '')
    .trimEnd();

  if (systemPrompt.length === 0) {
    fail(`${fileName}: markdown body (system prompt) must not be empty.`);
  }

  return {
    id: fields.id,
    name: fields.name,
    description: fields.description,
    stage: fields.stage,
    systemPrompt,
  };
}

function escapeSingleQuoted(value) {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function escapeTemplateLiteral(value) {
  return value.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
}

function renderSkillEntry(skill) {
  return `  {
    id: '${skill.id}',
    name: '${escapeSingleQuoted(skill.name)}',
    description: '${escapeSingleQuoted(skill.description)}',
    stage: '${escapeSingleQuoted(skill.stage)}',
    systemPrompt: \`${escapeTemplateLiteral(skill.systemPrompt)}\`,
  }`;
}

function main() {
  const fileNames = readdirSync(DEFINITIONS_DIR)
    .filter((name) => name.endsWith('.md'))
    .filter((name) => name !== ATTRIBUTION_FILE_NAME)
    .sort();

  if (fileNames.length === 0) {
    fail(`No skill definitions found in ${DEFINITIONS_DIR}.`);
  }

  const skills = fileNames.map((fileName) => {
    const raw = readFileSync(join(DEFINITIONS_DIR, fileName), 'utf8');
    return parseSkillFile(fileName, raw);
  });

  const ids = skills.map((skill) => skill.id);
  const duplicateId = ids.find((id, index) => ids.indexOf(id) !== index);
  if (duplicateId) {
    fail(`Duplicate skill id "${duplicateId}" across definitions.`);
  }

  const entries = skills.map(renderSkillEntry).join(',\n');

  const output = `// AUTO-GENERATED by packages/shared/scripts/generate-skills.mjs.
// Do not edit by hand — edit the source markdown in src/skills/definitions/
// and run \`pnpm --filter @mellon/shared generate:skills\`.

export const GENERATED_SKILLS = [
${entries},
] as const;

export type GeneratedSkill = (typeof GENERATED_SKILLS)[number];
export type GeneratedSkillId = GeneratedSkill['id'];
export type GeneratedSkillStage = GeneratedSkill['stage'];
`;

  writeFileSync(OUTPUT_FILE, output);
  const repoRoot = join(SCRIPT_DIR, '..', '..', '..');
  execFileSync(
    'pnpm',
    ['exec', 'prettier', '--config', '.prettierrc.json', '--write', OUTPUT_FILE],
    { cwd: repoRoot, stdio: 'inherit' },
  );
  console.log(`[generate-skills] wrote ${skills.length} skill(s) to ${OUTPUT_FILE}`);
}

main();
