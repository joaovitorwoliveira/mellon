const ADDED_SECTION_TITLE = 'Added';
const EDITED_SECTION_TITLE = 'Edited';
const DELETED_SECTION_TITLE = 'Deleted';

export type WritebackPrBodyGroups = {
  added: string[];
  edited: string[];
  deleted: string[];
};

export function buildWritebackPrBody(groups: WritebackPrBodyGroups): string {
  const sections = [
    formatSection(ADDED_SECTION_TITLE, groups.added),
    formatSection(EDITED_SECTION_TITLE, groups.edited),
    formatSection(DELETED_SECTION_TITLE, groups.deleted),
  ].filter((section): section is string => section !== null);

  return sections.join('\n\n');
}

function formatSection(title: string, repoPaths: string[]): string | null {
  if (repoPaths.length === 0) {
    return null;
  }
  const lines = repoPaths.map((repoPath) => `- ${repoPath}`);
  return [`**${title}**`, ...lines].join('\n');
}
