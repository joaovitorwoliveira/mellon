import type { DevDocTemplateId } from '@mellon/shared';

import type { TranslationKey } from '@/common/i18n';

const TEMPLATE_LABEL_KEYS: Record<DevDocTemplateId, TranslationKey> = {
  adr: 'explorer.templates.adr.label',
  rfc: 'explorer.templates.rfc.label',
  'design-doc': 'explorer.templates.designDoc.label',
  postmortem: 'explorer.templates.postmortem.label',
};

const TEMPLATE_DESCRIPTION_KEYS: Record<DevDocTemplateId, TranslationKey> = {
  adr: 'explorer.templates.adr.description',
  rfc: 'explorer.templates.rfc.description',
  'design-doc': 'explorer.templates.designDoc.description',
  postmortem: 'explorer.templates.postmortem.description',
};

export function devDocTemplateLabelKey(id: DevDocTemplateId): TranslationKey {
  return TEMPLATE_LABEL_KEYS[id];
}

export function devDocTemplateDescriptionKey(id: DevDocTemplateId): TranslationKey {
  return TEMPLATE_DESCRIPTION_KEYS[id];
}
