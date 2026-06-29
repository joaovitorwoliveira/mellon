import { flatten } from '../lib/tree';
import { useWorkspace } from '../store/workspace.store';
import { ChevronRightIcon, MoreHorizontalIcon } from './icons';
import { FileTypeIcon } from './primitives';

const INDENT_BASE = 10;
const INDENT_STEP = 15;

export function FileTree() {
  const tree = useWorkspace((s) => s.tree);
  const expanded = useWorkspace((s) => s.expanded);
  const selected = useWorkspace((s) => s.selected);
  const toggleExpanded = useWorkspace((s) => s.toggleExpanded);
  const select = useWorkspace((s) => s.select);

  const rows = flatten(tree, expanded);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
      <div className="flex items-center justify-between px-2 py-[6px] pl-[10px]">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-text-muted">
          Files
        </span>
        <MoreHorizontalIcon size={14} className="text-text-muted" />
      </div>

      {rows.map((row) => {
        const isSelected = !row.isFolder && selected === row.id;
        const nameStrong = isSelected || row.isFolder;
        const iconColor = isSelected
          ? 'text-accent'
          : row.isFolder
            ? 'text-text-secondary'
            : 'text-text-muted';

        return (
          <div
            key={row.id}
            onClick={() => (row.isFolder ? toggleExpanded(row.id) : select(row.id))}
            style={{ paddingLeft: INDENT_BASE + row.depth * INDENT_STEP }}
            className={`relative flex h-[30px] cursor-pointer items-center gap-[6px] rounded-[6px] pr-2 ${
              isSelected ? 'bg-accent-subtle' : 'hover:bg-bg-elevated'
            }`}
          >
            {isSelected && (
              <div className="absolute bottom-[7px] left-[2px] top-[7px] w-[2px] rounded-[2px] bg-accent" />
            )}

            <span className="flex h-4 w-4 flex-none items-center justify-center">
              {row.isFolder && (
                <ChevronRightIcon
                  size={13}
                  className={`text-text-muted transition-transform duration-150 ${
                    row.open ? 'rotate-90' : ''
                  }`}
                />
              )}
            </span>

            <span className={`flex h-4 w-4 flex-none items-center justify-center ${iconColor}`}>
              <FileTypeIcon type={row.type} />
            </span>

            <span
              className={`min-w-0 flex-1 truncate text-[13px] ${
                nameStrong ? 'font-medium text-text-primary' : 'text-text-secondary'
              }`}
            >
              {row.name}
            </span>
          </div>
        );
      })}
    </div>
  );
}
