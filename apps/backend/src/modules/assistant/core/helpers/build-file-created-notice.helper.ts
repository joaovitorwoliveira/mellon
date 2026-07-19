import type { Locale } from '@mellon/shared';

export function buildFileCreatedNotice(
  locale: Locale,
  fileName: string,
  folderId: string | null,
): string {
  if (locale === 'pt-BR') {
    return folderId === null
      ? `Criei o arquivo ${fileName} na raiz do workspace.`
      : `Criei o arquivo ${fileName} na pasta selecionada.`;
  }

  return folderId === null
    ? `Created ${fileName} in the workspace root.`
    : `Created ${fileName} in the selected folder.`;
}
