import { buildArchitectureCanvasContent } from './architecture-canvas';
import { canvasRect, canvasText } from './canvas-elements.helper';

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
- **Board.canvas** — visual board for sketching and connecting ideas
- **Architecture.canvas** — system-design components: database, cache, queue, and more
- **Quick capture.txt** — plain text for fast, unstructured notes
- This file is markdown — headings, lists, links, and code blocks

**Work as a team:**
Invite people by email from Settings → Members. Members can edit;
guests can only read.

This folder is yours to rename or delete.`;

export const STARTER_KIT_QUICK_CAPTURE_TEXT = `Quick capture

Jot ideas here before sorting them into markdown or a canvas.

- Try renaming this file from the editor menu
- Create new files from the + button in the tree`;

export function buildStarterKitCanvasContent() {
  return {
    elements: [
      canvasText('starter-title', 120, 60, 'Canvas boards', 28),
      canvasRect('starter-box-idea', 80, 140, 220, 80, {
        strokeColor: '#2f9e44',
        backgroundColor: '#d3f9d8',
      }),
      canvasText('starter-label-idea', 108, 168, 'Drag shapes'),
      canvasRect('starter-box-plan', 340, 140, 220, 80),
      canvasText('starter-label-plan', 368, 168, 'Connect ideas'),
      canvasText('starter-hint', 80, 260, 'Scroll to zoom · Space + drag to pan'),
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
    name: 'Quick capture.txt',
    type: 'TEXT',
    content: { text: STARTER_KIT_QUICK_CAPTURE_TEXT },
  },
  {
    name: 'Board.canvas',
    type: 'CANVAS',
    content: buildStarterKitCanvasContent(),
  },
  {
    name: 'Architecture.canvas',
    type: 'CANVAS',
    content: buildArchitectureCanvasContent(),
  },
  {
    name: 'Getting started.note',
    type: 'NOTE',
    content: buildStarterKitNoteContent(),
  },
];
