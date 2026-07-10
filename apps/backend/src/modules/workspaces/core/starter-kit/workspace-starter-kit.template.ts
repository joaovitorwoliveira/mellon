import { canvasArrow, canvasRect, canvasText } from './canvas-elements.helper';

export const STARTER_KIT_FOLDER_NAME = 'Getting started';

export type StarterKitFileTemplate = {
  name: string;
  type: 'TEXT' | 'MARKDOWN' | 'CANVAS' | 'NOTE';
  content: object;
};

export const STARTER_KIT_WELCOME_MARKDOWN = `# Welcome to Mellon

Your workspace holds notes, docs, and canvases in a nested folder tree.
Browse folders in the sidebar, open files to edit — changes save
automatically — and press **Ctrl/⌘ K** to jump anywhere quickly.

**The files in this folder show what each format can do:**
- **Getting started.note** — block doc with slash commands, checklists, and toggles
- **Board.canvas** — visual board; open the library (top right) for system-design components
- This file is markdown — headings, lists, links, and code blocks

**Work as a team:**
Invite people by email from Settings → Members. Members can edit;
guests can only read.

This folder is yours to rename or delete.`;

export function buildStarterKitCanvasContent() {
  return {
    elements: [
      canvasText('starter-title', -40, -140, 'Canvas board', 28),
      canvasRect('starter-box-shapes', -300, -20, 200, 80, {
        strokeColor: '#2f9e44',
        backgroundColor: '#d3f9d8',
      }),
      canvasText('starter-label-shapes', -268, 8, 'Drag shapes'),
      canvasRect('starter-box-ideas', -60, -20, 200, 80),
      canvasText('starter-label-ideas', -28, 8, 'Connect ideas'),
      canvasRect('starter-box-design', 180, -20, 200, 80, {
        strokeColor: '#e8590c',
        backgroundColor: '#ffe8cc',
      }),
      canvasText('starter-label-design', 208, 8, 'System design'),
      canvasArrow('starter-library-arrow', 360, -50, 720, -320),
      canvasText('starter-library-hint', 440, -220, 'Library', 18),
      canvasText('starter-hint', -300, 100, 'Scroll to zoom · Space + drag to pan', 16),
    ],
    appState: { viewBackgroundColor: '#ffffff' },
    files: {},
  };
}

export function buildStarterKitNoteContent() {
  return {
    schemaVersion: 1 as const,
    blocks: [
      {
        type: 'heading',
        props: { level: 1 },
        content: 'Block docs',
      },
      {
        type: 'paragraph',
        content: 'Type / for slash commands — headings, lists, toggles, code, and more.',
      },
      {
        type: 'checkListItem',
        props: { checked: false },
        content: 'Try a checklist item',
      },
      {
        type: 'heading',
        props: { level: 2, isToggleable: true },
        content: 'Toggle section',
        children: [
          {
            type: 'paragraph',
            content: 'Content hidden behind a toggle heading.',
          },
        ],
      },
      {
        type: 'codeBlock',
        props: { language: 'typescript' },
        content: "const hello = 'Mellon';",
      },
    ],
    assets: {},
  };
}

export const STARTER_KIT_FILES: StarterKitFileTemplate[] = [
  {
    name: 'Welcome.md',
    type: 'MARKDOWN',
    content: { markdown: STARTER_KIT_WELCOME_MARKDOWN },
  },
  {
    name: 'Board.canvas',
    type: 'CANVAS',
    content: buildStarterKitCanvasContent(),
  },
  {
    name: 'Getting started.note',
    type: 'NOTE',
    content: buildStarterKitNoteContent(),
  },
];
