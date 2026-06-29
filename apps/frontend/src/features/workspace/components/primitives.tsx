import type { ButtonHTMLAttributes, ReactNode } from 'react';

import type { NodeKind } from '../types/workspace.types';
import { CanvasIcon, FileMdIcon, FileTxtIcon, FolderIcon } from './icons';

/** Ghost icon button — transparent at rest, lifts to elevated on hover. */
export function IconButton({
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`flex items-center justify-center rounded-[7px] border-none bg-transparent text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-secondary ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/** Monospace keycap, e.g. ⌘K / esc. */
export function Kbd({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex min-w-[22px] items-center justify-center rounded-[4px] border border-border-default px-[5px] font-mono text-[10px] text-text-muted">
      {children}
    </span>
  );
}

/** The glyph for a node kind, sharing one switch so every surface stays in sync. */
export function FileTypeIcon({
  type,
  size = 15,
  className,
}: {
  type: NodeKind;
  size?: number;
  className?: string;
}) {
  switch (type) {
    case 'folder':
      return <FolderIcon size={size} className={className} />;
    case 'md':
      return <FileMdIcon size={size} className={className} />;
    case 'txt':
      return <FileTxtIcon size={size} className={className} />;
    case 'canvas':
      return <CanvasIcon size={size} className={className} />;
  }
}
