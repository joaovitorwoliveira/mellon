import type { ReactNode } from 'react';

function plainTextFromChildren(children: ReactNode): string {
  if (typeof children === 'string') return children;
  if (typeof children === 'number') return String(children);
  if (Array.isArray(children)) return children.map(plainTextFromChildren).join('');
  return '';
}

export function markdownFileLinkFallbackText(children: ReactNode, fileId: string): string {
  const text = plainTextFromChildren(children).trim();
  return text || fileId;
}
