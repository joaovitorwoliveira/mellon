import {
  CanvasIcon,
  FileMdIcon,
  FileTxtIcon,
  FolderIcon,
  NoteIcon,
} from '@/common/components/icons';
import { MellonLogo } from '@/common/components/MellonLogo';
import { Button } from '@/common/components/ui';
import { userDisplayName } from '@/common/utils/user-display';
import { useAuth } from '@/features/auth/store/auth.store';
import { FileTypeIcon } from '@/features/explorer/components/FileTypeIcon';
import { useCreateTreeNode, useTree } from '@/features/explorer/hooks/use-tree';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import type { FileKind } from '@/features/explorer/types/tree.types';
import { allFiles } from '@/features/explorer/utils/tree';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';

const QUICK_ACTIONS: {
  kind: FileKind | 'folder';
  label: string;
  Icon: typeof FileMdIcon;
}[] = [
  { kind: 'md', label: '+ Markdown', Icon: FileMdIcon },
  { kind: 'note', label: '+ Note', Icon: NoteIcon },
  { kind: 'txt', label: '+ Text', Icon: FileTxtIcon },
  { kind: 'canvas', label: '+ Canvas', Icon: CanvasIcon },
  { kind: 'folder', label: '+ Folder', Icon: FolderIcon },
];

export function EmptyState() {
  const { data: tree = [] } = useTree();
  const createTreeNode = useCreateTreeNode();
  const select = useNavigation((s) => s.select);
  const theme = useAppPrefs((s) => s.theme);
  const user = useAuth((s) => s.user);

  const recents = allFiles(tree)
    .slice(0, 5)
    .map(({ node }) => node);

  const displayName = userDisplayName(user);

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
      <div className="mb-[22px] flex h-[56px] w-[56px] items-center justify-center overflow-hidden rounded-[14px] border border-border-subtle bg-bg-surface">
        <MellonLogo size={56} theme={theme} />
      </div>
      <div className="mb-2 text-[19px] font-semibold tracking-[-0.02em]">
        Welcome back, {displayName}
      </div>
      <div className="mb-[30px] max-w-[340px] text-[13.5px] leading-relaxed text-text-secondary">
        A quiet place for your notes, drafts, and canvases. Pick up where you left off, or start
        something new.
      </div>

      <div className="mb-10 flex flex-wrap justify-center gap-2">
        {QUICK_ACTIONS.map(({ kind, label, Icon }) => (
          <Button
            key={kind}
            variant="secondary"
            size="sm"
            onClick={() => void createTreeNode(kind)}
            className="gap-[7px]"
          >
            <Icon size={14} className="text-text-secondary" />
            {label}
          </Button>
        ))}
      </div>

      {recents.length > 0 && (
        <div className="w-[340px] text-left">
          <div className="mb-2 pl-[2px] font-mono text-[10px] font-medium uppercase tracking-widest text-text-muted">
            Recent
          </div>
          {recents.map((node) => (
            <Button
              key={node.id}
              variant="ghost"
              onClick={() => select(node.id)}
              className="h-[36px] w-full justify-start gap-[10px] px-[10px]"
            >
              <span className="flex flex-none items-center text-text-muted">
                <FileTypeIcon type={node.type} />
              </span>
              <span className="flex-1 text-left text-[13px] text-text-secondary">{node.name}</span>
              <span className="text-[11px] font-normal text-text-muted">{node.edited}</span>
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
