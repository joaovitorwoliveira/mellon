import type { SkillId } from '@mellon/shared';

import type { TranslationKey } from '@/common/i18n';

export const ASSISTANT_SKILL_LABELS = {
  brainstorm: {
    name: 'assistant.skills.brainstorm.name',
    description: 'assistant.skills.brainstorm.description',
  },
  grill: {
    name: 'assistant.skills.grill.name',
    description: 'assistant.skills.grill.description',
  },
  spec: {
    name: 'assistant.skills.spec.name',
    description: 'assistant.skills.spec.description',
  },
  diagram: {
    name: 'assistant.skills.diagram.name',
    description: 'assistant.skills.diagram.description',
  },
} as const satisfies Record<SkillId, { name: TranslationKey; description: TranslationKey }>;
