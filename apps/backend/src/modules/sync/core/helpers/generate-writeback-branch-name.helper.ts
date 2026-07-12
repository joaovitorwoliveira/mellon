const BRANCH_PREFIX = 'mellon-writeback';

export type GenerateWritebackBranchNameInput = {
  bindingId: string;
  timestampMs: number;
  randomSuffix: string;
};

export function generateWritebackBranchName(input: GenerateWritebackBranchNameInput): string {
  return `${BRANCH_PREFIX}/${input.bindingId}/${input.timestampMs}-${input.randomSuffix}`;
}
