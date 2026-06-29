import { breadcrumb } from '../utils/tree';
import { useWorkspace } from '../store/workspace.store';
import type { FileNode } from '../types/workspace.types';
import { useTree } from '@/features/tree/hooks/use-tree';
import { ChevronRightIcon, MoreVerticalIcon } from './icons';
import { IconButton } from './primitives';

export function EditorHeader({
  file,
  edited,
}: {
  file: FileNode;
  edited: string;
}) {
  const { data: tree = [] } = useTree();
  const segments = breadcrumb(tree, file.id);

  const meta =
    file.type === 'md' ? `${file.words} words · edited ${edited}` : `edited ${edited}`;

  return (
    <div className="flex h-[48px] flex-none items-center justify-between border-b border-border-subtle px-[22px]">
      <div className="flex min-w-0 items-center gap-[5px]">
        {segments.map((name, i) => {
          const last = i === segments.length - 1;
          return (
            <span key={i} className="flex items-center gap-[5px]">
              <span
                className={`whitespace-nowrap text-[13px] ${
                  last ? 'font-medium text-text-primary' : 'text-text-muted'
                }`}
              >
                {name}
              </span>
              {!last && (
                <ChevronRightIcon
                  size={13}
                  strokeWidth={1.7}
                  className="flex-none text-text-muted"
                />
              )}
            </span>
          );
        })}
      </div>
      <div className="flex flex-none items-center gap-[14px]">
        <span className="text-[11.5px] tabular-nums text-text-muted">{meta}</span>
        <IconButton className="h-[28px] w-[28px]" aria-label="More">
          <MoreVerticalIcon size={16} />
        </IconButton>
      </div>
    </div>
  );
}
