import { account } from '../data/settings';
import { useWorkspace } from '../store/workspace.store';
import { FileTree } from './FileTree';
import { MoonIcon, PlusIcon, SearchIcon, SunIcon } from './icons';
import { IconButton } from './primitives';

function WorkspaceSwitcher() {
  const goHome = useWorkspace((s) => s.goHome);

  return (
    <div className="flex items-center gap-[10px] py-[13px] pl-[14px] pr-3">
      <button
        onClick={goHome}
        className="-m-1 flex flex-1 cursor-pointer items-center gap-[10px] rounded-lg border-none bg-transparent p-1 text-left"
      >
        <div className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-[7px] border border-border-default bg-bg-elevated">
          <div className="h-[10px] w-[10px] rounded-[3px] bg-accent" />
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold leading-tight tracking-[-0.01em] text-text-primary">
            Personal
          </div>
          <div className="text-[11px] leading-tight text-text-muted">Workspace</div>
        </div>
      </button>
      <IconButton className="h-[28px] w-[28px] flex-none" aria-label="New">
        <PlusIcon size={16} />
      </IconButton>
    </div>
  );
}

function SearchBox() {
  const openPalette = useWorkspace((s) => s.openPalette);

  return (
    <div className="px-3 pb-3 pt-[2px]">
      <button
        onClick={openPalette}
        className="flex h-[32px] w-full cursor-pointer items-center gap-2 rounded-lg border border-border-default bg-bg-base px-[10px] transition-colors hover:border-border-default"
      >
        <SearchIcon size={14} className="flex-none text-text-muted" />
        <span className="flex-1 text-left text-[12.5px] text-text-muted">Search</span>
        <span className="rounded-[4px] border border-border-default px-[5px] py-px font-mono text-[10px] text-text-muted">
          ⌘K
        </span>
      </button>
    </div>
  );
}

function SidebarFooter() {
  const theme = useWorkspace((s) => s.theme);
  const toggleTheme = useWorkspace((s) => s.toggleTheme);

  return (
    <div className="flex items-center gap-[9px] border-t border-border-subtle px-3 py-[10px]">
      <div className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full border border-border-default bg-bg-elevated text-[11px] font-semibold text-text-secondary">
        {account.initial}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[12px] font-medium leading-tight text-text-primary">
          {account.displayName}
        </div>
        <div className="text-[10.5px] leading-tight text-text-muted">{account.plan}</div>
      </div>
      <IconButton
        onClick={toggleTheme}
        className="h-[28px] w-[28px]"
        aria-label="Toggle theme"
      >
        {theme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
      </IconButton>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="flex w-[264px] flex-none flex-col border-r border-border-subtle bg-bg-surface">
      <WorkspaceSwitcher />
      <SearchBox />
      <FileTree />
      <SidebarFooter />
    </aside>
  );
}
