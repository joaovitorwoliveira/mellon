import { canvasRect, canvasText } from './canvas-elements.helper';

export const STARTER_KIT_FOLDER_NAME = 'myprojects';

export type StarterKitFileTemplate = {
  name: string;
  type: 'TEXT' | 'MARKDOWN' | 'CANVAS' | 'NOTE';
  content: object;
};

export const STARTER_KIT_WELCOME_MARKDOWN = `# Welcome to Mellon

Your workspace holds notes, docs, and canvases in a nested folder tree.

**To get oriented:**
- Browse folders in the sidebar
- Open files to edit — changes save automatically
- Press **⌘K** to jump anywhere quickly

This \`myprojects\` folder is yours to rename or delete.`;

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
    name: 'Getting started.note',
    type: 'NOTE',
    content: buildStarterKitNoteContent(),
  },
];
