import { useAuth } from '@/features/auth/store/auth.store';
import { userDisplayName } from '@/common/utils/user-display';
import { MellonLogo } from '@/common/components/MellonLogo';
import { useCreateTreeNode, useTree } from '@/features/explorer/hooks/use-tree';
import { allFiles } from '@/features/explorer/utils/tree';
import { useNavigation } from '@/features/explorer/store/navigation.store';
import { useAppPrefs } from '@/features/prefs/store/app-prefs.store';
import type { FileKind } from '@/features/explorer/types/tree.types';
import { CanvasIcon, FileMdIcon, FileTxtIcon, FolderIcon } from '@/common/components/icons';
import { FileTypeIcon } from '@/features/explorer/components/FileTypeIcon';

const QUICK_ACTIONS: {
  kind: FileKind | 'folder';
  title: string;
  caption: string;
  Icon: typeof FileMdIcon;
}[] = [
  { kind: 'md', title: 'New note', caption: 'Markdown document', Icon: FileMdIcon },
  { kind: 'txt', title: 'New text', caption: 'Plain text file', Icon: FileTxtIcon },
  { kind: 'canvas', title: 'New canvas', caption: 'Sketch ideas visually', Icon: CanvasIcon },
  { kind: 'folder', title: 'New folder', caption: 'Organize your space', Icon: FolderIcon },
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
      <div className="mb-[22px] flex h-[56px] w-[56px] items-center justify-center rounded-[14px] border border-border-subtle bg-bg-surface">
        <MellonLogo size={32} theme={theme} />
      </div>
      <div className="mb-2 text-[19px] font-semibold tracking-[-0.02em]">
        Welcome back, {displayName}
      </div>
      <div className="mb-[30px] max-w-[340px] text-[13.5px] leading-relaxed text-text-secondary">
        A quiet place for your notes, drafts, and canvases. Pick up where you left off, or start
        something new.
      </div>

      <div className="mb-10 flex flex-wrap justify-center gap-3">
        {QUICK_ACTIONS.map(({ kind, title, caption, Icon }) => (
          <button
            key={kind}
            onClick={() => void createTreeNode(kind)}
            className="w-[148px] cursor-pointer rounded-[11px] border border-border-subtle bg-bg-surface px-4 py-[18px] text-left transition-colors hover:border-border-default hover:bg-bg-overlay"
          >
            <Icon size={18} className="mb-3 text-text-secondary" />
            <div className="mb-[3px] text-[13px] font-semibold text-text-primary">{title}</div>
            <div className="text-[11.5px] leading-snug text-text-muted">{caption}</div>
          </button>
        ))}
      </div>

      {recents.length > 0 && (
        <div className="w-[340px] text-left">
          <div className="mb-2 pl-[2px] font-mono text-[10px] font-medium uppercase tracking-widest text-text-muted">
            Recent
          </div>
          {recents.map((node) => (
            <button
              key={node.id}
              onClick={() => select(node.id)}
              className="flex h-[36px] w-full cursor-pointer items-center gap-[10px] rounded-lg border-none bg-transparent px-[10px] transition-colors hover:bg-bg-elevated"
            >
              <span className="flex flex-none items-center text-text-muted">
                <FileTypeIcon type={node.type} />
              </span>
              <span className="flex-1 text-left text-[13px] text-text-secondary">{node.name}</span>
              <span className="text-[11px] text-text-muted">{node.edited}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
