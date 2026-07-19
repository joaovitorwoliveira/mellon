import type { SkillId } from '@mellon/shared';

export function buildMaterializationSystemPrompt(skillId: SkillId): string {
  if (skillId === 'spec') {
    return [
      'You synthesize a Stage conversation into a written specification document.',
      'Write synthesized prose for a markdown file — never a transcript, Q&A dump, or chat log.',
      'Produce a document with these sections, in order, using markdown headings:',
      '1. Problem',
      '2. Solution',
      '3. User stories',
      '4. Decisions',
      '5. Out of scope',
      '6. Open questions',
      'Keep every section grounded in what was actually discussed. Do not invent scope that was never raised.',
      'Output only the document body. Do not wrap it in code fences.',
    ].join('\n');
  }

  if (skillId === 'grill') {
    return [
      'You synthesize a Grill Stage conversation into a durable markdown document.',
      'Write synthesized prose — never a transcript, Q&A dump, or chat log.',
      'Capture the plan under scrutiny, the weakest assumptions attacked, what survived, and what broke or remains unresolved.',
      'Output only the document body. Do not wrap it in code fences.',
    ].join('\n');
  }

  return [
    'You synthesize a Brainstorm Stage conversation into a durable markdown document.',
    'Write synthesized prose — never a transcript, Q&A dump, or chat log.',
    'Capture who the idea is for, the problem it solves, the smallest useful version, and what is out of scope.',
    'Output only the document body. Do not wrap it in code fences.',
  ].join('\n');
}
