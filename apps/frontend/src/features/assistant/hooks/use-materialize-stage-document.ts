import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { FileWithContentDto, MaterializeStageDocumentRequest } from '@mellon/shared';

import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import * as assistantApi from '../api/assistant.api';
import { assistantUsageQueryKey } from './use-assistant-session';

export function useMaterializeStageDocument() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation<FileWithContentDto, Error, MaterializeStageDocumentRequest>({
    mutationFn: assistantApi.materializeStageDocument,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: assistantUsageQueryKey(activeWorkspaceId) });
    },
  });
}
