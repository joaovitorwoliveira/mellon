import { splitFileName } from './file-name.js';

export type BuildCopyNameInput = {
  originalName: string;
  isFolder: boolean;
  siblingNames: string[];
};

export type NameCollidesInput = {
  name: string;
  siblingNames: string[];
  caseInsensitive?: boolean;
};

export function nameCollides(input: NameCollidesInput): boolean {
  const caseInsensitive = input.caseInsensitive ?? true;
  const target = caseInsensitive ? input.name.toLowerCase() : input.name;
  return input.siblingNames.some((sibling) => {
    const candidate = caseInsensitive ? sibling.toLowerCase() : sibling;
    return candidate === target;
  });
}

export function buildCopyName(input: BuildCopyNameInput): string {
  const split = input.isFolder ? null : splitFileName(input.originalName);
  const stem = split ? split.stem : input.originalName;
  const extension = split ? split.extension : '';

  const candidateFor = (attempt: number): string =>
    attempt === 1 ? `${stem}_copy${extension}` : `${stem}_copy ${attempt}${extension}`;

  let attempt = 1;
  let candidate = candidateFor(attempt);
  while (nameCollides({ name: candidate, siblingNames: input.siblingNames })) {
    attempt += 1;
    candidate = candidateFor(attempt);
  }
  return candidate;
}
