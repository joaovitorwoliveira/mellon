import { SearchIcon } from '@/common/components/icons';
import { IconButton, Tooltip } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';
import { TreeCreateActions } from '@/features/explorer/components/TreeCreateActions';
import { useTree } from '@/features/explorer/hooks/use-tree';
import { countFilesInTree } from '@/features/explorer/utils/file-count';
import { usePaidPlanInterestDialog } from '@/features/feedback/hooks/use-paid-plan-interest-dialog';
import { useOverlays } from '@/features/shell/store/overlays.store';
import { useEntitlements } from '@/features/workspaces/hooks/use-entitlements';
import { useWorkspaceCanEdit } from '@/features/workspaces/hooks/use-workspace-can-edit';

import { SidebarFooter } from './SidebarFooter';

export function SidebarRail() {
  const { t } = useTranslation();
  const openPalette = useOverlays((s) => s.openPalette);
  const canEdit = useWorkspaceCanEdit();
  const { data: tree = [] } = useTree();
  const { workspace } = useEntitlements();
  const paidPlanDialog = usePaidPlanInterestDialog();

  const fileCount = countFilesInTree(tree);
  const maxFiles = workspace.maxFilesPerWorkspace;
  const atFileCap = fileCount >= maxFiles;

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-2 py-2">
      <Tooltip label={t('shell.sidebar.search')} side="right">
        <IconButton
          onClick={openPalette}
          className="h-[36px] w-[36px]"
          aria-label={t('shell.sidebar.search')}
        >
          <SearchIcon size={15} />
        </IconButton>
      </Tooltip>

      {canEdit && (
        <TreeCreateActions
          atFileCap={atFileCap}
          maxFiles={maxFiles}
          onNeedMore={() => paidPlanDialog.show('workspace files')}
          buttonClassName="h-[36px] w-[36px]"
          iconSize={15}
          tooltipSide="right"
          menuPlacement="right-start"
          orientation="vertical"
        />
      )}

      <div className="flex-1" />
      <SidebarFooter collapsed />
      {paidPlanDialog.dialog}
    </div>
  );
}
