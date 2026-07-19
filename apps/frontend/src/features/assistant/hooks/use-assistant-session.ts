import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { AssistantSessionDto, AssistantUsageDto } from '@mellon/shared';

import { useActiveWorkspace } from '@/features/workspaces/store/active-workspace.store';

import * as assistantApi from '../api/assistant.api';

export function assistantSessionQueryKey(workspaceId: string | null) {
  return ['assistant-session', workspaceId] as const;
}

export function assistantUsageQueryKey(workspaceId: string | null) {
  return ['assistant-usage', workspaceId] as const;
}

export function useAssistantSession() {
  const { activeWorkspaceId } = useActiveWorkspace();

  return useQuery<AssistantSessionDto>({
    queryKey: assistantSessionQueryKey(activeWorkspaceId),
    queryFn: assistantApi.getAssistantSession,
    enabled: !!activeWorkspaceId,
  });
}

export function useAssistantUsage() {
  const { activeWorkspaceId } = useActiveWorkspace();

  return useQuery<AssistantUsageDto>({
    queryKey: assistantUsageQueryKey(activeWorkspaceId),
    queryFn: assistantApi.getAssistantUsage,
    enabled: !!activeWorkspaceId,
  });
}

export function useClearAssistantSession() {
  const qc = useQueryClient();
  const { activeWorkspaceId } = useActiveWorkspace();

  return useMutation({
    mutationFn: assistantApi.clearAssistantSession,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: assistantSessionQueryKey(activeWorkspaceId) });
      void qc.invalidateQueries({ queryKey: assistantUsageQueryKey(activeWorkspaceId) });
    },
  });
}
