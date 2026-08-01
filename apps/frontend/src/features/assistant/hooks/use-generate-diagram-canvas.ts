import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { FileWithContentDto, GenerateDiagramCanvasRequest } from '@mellon/shared';

import { useTranslation } from '@/common/i18n';
import { fileQueryKey, treeQueryKey } from '@/features/explorer/hooks/use-tree';
import type { TreeNode } from '@/features/explorer/types/tree.types';
import { insertFileNode } from '@/features/explorer/utils/tree-cache';
import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import * as assistantApi from '../api/assistant.api';
import { assistantSessionQueryKey, assistantUsageQueryKey } from './use-assistant-session';

export function useGenerateDiagramCanvas() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();
  const { locale } = useTranslation();

  return useMutation<FileWithContentDto, Error, GenerateDiagramCanvasRequest>({
    mutationFn: assistantApi.generateDiagramCanvas,
    onSuccess: (file) => {
      qc.setQueryData<TreeNode[]>(treeQueryKey(activeWorkspaceId), (prev) =>
        insertFileNode(prev ?? [], file, locale),
      );
      qc.setQueryData(fileQueryKey(activeWorkspaceId, file.id), file);
      void qc.invalidateQueries({ queryKey: assistantSessionQueryKey(activeWorkspaceId) });
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: assistantUsageQueryKey(activeWorkspaceId) });
    },
  });
}
