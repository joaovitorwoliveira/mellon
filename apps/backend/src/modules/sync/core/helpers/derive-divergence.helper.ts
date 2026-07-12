import type { DivergenceKind } from '@prisma/client';

const DIVERGENCE_NONE: DivergenceKind = 'NONE';
const DIVERGENCE_EDITED: DivergenceKind = 'EDITED';

export type DeriveEffectiveDivergenceInput = {
  storedDivergence: DivergenceKind;
  contentVersion: number;
  syncedContentVersion: number;
};

export function deriveEffectiveDivergence(input: DeriveEffectiveDivergenceInput): DivergenceKind {
  if (input.storedDivergence !== DIVERGENCE_NONE) {
    return input.storedDivergence;
  }
  if (input.contentVersion > input.syncedContentVersion) {
    return DIVERGENCE_EDITED;
  }
  return DIVERGENCE_NONE;
}
