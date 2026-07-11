import { useCallback } from 'react';

import type { CanvasFileRef, JsonValue } from '@mellon/shared';

import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import { uploadCanvasAsset } from '@/features/editors/canvas/api/assets.api';
import { markdownContentPayload } from '@/features/editors/markdown/utils/markdown-content';
import { textContentPayload } from '@/features/editors/text/utils/text-content';

import { useNavigation } from '../store/navigation.store';
import { kindToFileType } from '../utils/build-tree';
import type { ImportDropEntry } from '../utils/import-files';
import {
  findChildFolderId,
  importFileName,
  parseExcalidrawImport,
  parseNoteImport,
  relativeDirname,
  resolveCollision,
  siblingFileNames,
} from '../utils/import-files';
import { folderPathIds } from '../utils/tree';
import { useCreateFile, useCreateFolder, useTree, useUpdateFileContent } from './use-tree';

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl);
  return response.blob();
}

export function useImportFiles() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const { data: tree = [] } = useTree();
  const createFile = useCreateFile();
  const createFolder = useCreateFolder();
  const updateContent = useUpdateFileContent();
  const select = useNavigation((s) => s.select);
  const expandFolders = useNavigation((s) => s.expandFolders);

  return useCallback(
    async (entries: ImportDropEntry[], folderId: string | null) => {
      if (entries.length === 0) {
        toast.error(t('explorer.import.noSupportedFiles'));
        return;
      }

      const folderCache = new Map<string, string | null>([['', folderId]]);
      const siblingCache = new Map<string | null, Set<string>>();

      const getSiblings = (targetFolderId: string | null) => {
        let siblings = siblingCache.get(targetFolderId);
        if (!siblings) {
          siblings = siblingFileNames(tree, targetFolderId);
          siblingCache.set(targetFolderId, siblings);
        }
        return siblings;
      };

      const ensureFolderPath = async (relativeDir: string): Promise<string | null> => {
        if (!relativeDir) return folderId;
        const cached = folderCache.get(relativeDir);
        if (cached !== undefined) return cached;

        const parts = relativeDir.split('/').filter(Boolean);
        let path = '';
        let parentId = folderId;

        for (const part of parts) {
          path = path ? `${path}/${part}` : part;
          const hit = folderCache.get(path);
          if (hit !== undefined) {
            parentId = hit;
            continue;
          }

          const existing = findChildFolderId(tree, parentId, part);
          if (existing) {
            folderCache.set(path, existing);
            parentId = existing;
            continue;
          }

          const created = await createFolder.mutateAsync({ name: part, parentId });
          folderCache.set(path, created.id);
          parentId = created.id;
        }

        return parentId;
      };

      let lastImportedId: string | null = null;
      let successCount = 0;

      const sorted = [...entries].sort((a, b) => a.relativePath.localeCompare(b.relativePath));

      for (const { file, relativePath } of sorted) {
        const baseName = importFileName(file.name);
        if (!baseName) continue;

        const relativeDir = relativeDirname(relativePath);
        const targetFolderId = await ensureFolderPath(relativeDir);
        const siblings = getSiblings(targetFolderId);
        const name = resolveCollision(baseName, siblings);
        siblings.add(name.toLowerCase());

        try {
          const lower = file.name.toLowerCase();

          if (lower.endsWith('.excalidraw')) {
            const raw = await file.text();
            const { elements, appState, pendingAssets } = parseExcalidrawImport(raw);

            const created = await createFile.mutateAsync({
              name,
              type: 'CANVAS',
              folderId: targetFolderId,
              content: { elements, appState, files: {} } as JsonValue,
            });

            const refs: Record<string, CanvasFileRef> = {};
            let failedAssets = 0;

            for (const asset of pendingAssets) {
              try {
                const blob = await dataUrlToBlob(asset.dataURL);
                const confirmed = await uploadCanvasAsset(
                  created.id,
                  asset.id,
                  blob,
                  asset.mimeType,
                );
                refs[asset.id] = {
                  id: confirmed.id,
                  mimeType: confirmed.mimeType,
                  key: confirmed.key,
                };
              } catch {
                failedAssets++;
              }
            }

            if (Object.keys(refs).length > 0) {
              await updateContent.mutateAsync({
                id: created.id,
                content: { elements, appState, files: refs } as JsonValue,
                expectedContentVersion: created.contentVersion,
              });
            }

            if (failedAssets > 0) {
              toast.error(t('explorer.import.someImagesFailed', { name }));
            }

            lastImportedId = created.id;
            successCount++;
            continue;
          }

          if (lower.endsWith('.note')) {
            const raw = await file.text();
            const envelope = parseNoteImport(raw);

            const created = await createFile.mutateAsync({
              name,
              type: 'NOTE',
              folderId: targetFolderId,
              content: envelope as JsonValue,
            });

            lastImportedId = created.id;
            successCount++;
            continue;
          }

          const text = await file.text();
          const isMd = lower.endsWith('.md');
          const created = await createFile.mutateAsync({
            name,
            type: kindToFileType(isMd ? 'md' : 'txt'),
            folderId: targetFolderId,
            content: isMd ? markdownContentPayload(text) : textContentPayload(text),
          });

          lastImportedId = created.id;
          successCount++;
        } catch (err) {
          toast.error(errorMessage(err) ?? t('explorer.import.importFailed', { name: file.name }));
        }
      }

      if (successCount > 0) {
        toast.success(t('explorer.import.filesImported', { count: successCount }));
        if (folderId) expandFolders(folderPathIds(tree, folderId));
        if (lastImportedId) select(lastImportedId);
      }
    },
    [createFile, createFolder, errorMessage, expandFolders, select, t, tree, updateContent],
  );
}
