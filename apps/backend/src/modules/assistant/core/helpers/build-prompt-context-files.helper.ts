import type { FileType, JsonValue } from '@mellon/shared';
import { computeSearchText } from '@mellon/shared';

import type { PromptContextFile } from './assemble-prompt-messages.helper';

export type LoadedWorkspaceFile = {
  id: string;
  name: string;
  type: FileType;
  content: JsonValue;
};

export function mergeMentionedFileIds(
  existingIds: string[],
  newlyMentionedIds: string[],
): string[] {
  const merged = [...existingIds];
  const seen = new Set(existingIds);
  for (const id of newlyMentionedIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    merged.push(id);
  }
  return merged;
}

export function buildPromptContextFiles(input: {
  mentionedFiles: LoadedWorkspaceFile[];
  openFile: LoadedWorkspaceFile | null;
}): PromptContextFile[] {
  const files: PromptContextFile[] = [];
  const seen = new Set<string>();

  if (input.openFile) {
    seen.add(input.openFile.id);
    files.push({
      name: input.openFile.name,
      body: computeSearchText(input.openFile.type, input.openFile.content),
      kind: 'open',
    });
  }

  for (const file of input.mentionedFiles) {
    if (seen.has(file.id)) continue;
    seen.add(file.id);
    files.push({
      name: file.name,
      body: computeSearchText(file.type, file.content),
      kind: 'mention',
    });
  }

  return files;
}
