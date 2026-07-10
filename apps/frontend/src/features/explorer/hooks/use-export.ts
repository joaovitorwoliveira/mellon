import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';
import {
  canvasContentFromJson,
  extractHydratedCanvasFiles,
  hydrateCanvasFiles,
} from '@/features/editors/canvas/utils/canvas-content';
import { markdownFromContent } from '@/features/editors/markdown/utils/markdown-content';
import { noteEnvelopeJson } from '@/features/editors/note/utils/note-content';
import { textFromContent } from '@/features/editors/text/utils/text-content';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import * as filesApi from '../api/files.api';
import type { FileKind } from '../types/tree.types';
import {
  buildZipBlob,
  collectZipEntries,
  excalidrawJson,
  exportDownloadName,
  textExportPayload,
  triggerDownload,
} from '../utils/export-files';
import { fileQueryKey, useTree } from './use-tree';

export function useExportFile() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useCallback(
    async (fileId: string, fileName: string, fileType: FileKind) => {
      try {
        const file = await qc.ensureQueryData({
          queryKey: fileQueryKey(activeWorkspaceId, fileId),
          queryFn: () => filesApi.getFile(fileId),
        });

        if (fileType === 'md') {
          const { blob, downloadName } = textExportPayload(
            file.name,
            markdownFromContent(file.content),
            'markdown',
          );
          triggerDownload(blob, downloadName);
          return;
        }

        if (fileType === 'txt') {
          const { blob, downloadName } = textExportPayload(
            file.name,
            textFromContent(file.content),
            'text',
          );
          triggerDownload(blob, downloadName);
          return;
        }

        if (fileType === 'note') {
          const blob = new Blob([noteEnvelopeJson(file.content)], {
            type: 'application/json',
          });
          triggerDownload(blob, fileName);
          return;
        }

        const refs = extractHydratedCanvasFiles(file.content);
        const hydrated = await hydrateCanvasFiles(refs);
        const excalidrawFiles: Record<string, unknown> = {};
        for (const [id, data] of Object.entries(hydrated)) {
          excalidrawFiles[id] = {
            mimeType: data.mimeType,
            id: data.id,
            dataURL: data.dataURL,
            created: data.created,
          };
        }
        const { elements, appState } = canvasContentFromJson(file.content);
        const json = excalidrawJson(elements, appState, excalidrawFiles);
        const blob = new Blob([json], { type: 'application/json' });
        triggerDownload(blob, exportDownloadName(fileName));
      } catch (err) {
        toast.error(errorMessage(err) ?? t('explorer.export.downloadFailed'));
      }
    },
    [activeWorkspaceId, qc, errorMessage, t],
  );
}

export function useExportZip() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const { data: tree = [] } = useTree();

  return useCallback(
    async (folderId: string | null, zipName: string) => {
      try {
        const entries = collectZipEntries(tree, folderId);
        if (entries.length === 0) {
          toast.error(t('explorer.export.nothingToExport'));
          return;
        }
        const blob = await buildZipBlob(entries);
        triggerDownload(blob, `${zipName}.zip`);
      } catch (err) {
        toast.error(errorMessage(err) ?? t('explorer.export.zipFailed'));
      }
    },
    [tree, errorMessage, t],
  );
}
