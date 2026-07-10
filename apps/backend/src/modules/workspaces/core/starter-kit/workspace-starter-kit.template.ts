import { DEFAULT_LOCALE, type Locale } from '@mellon/shared';

import { canvasArrow, canvasRect, canvasText } from './canvas-elements.helper';

export const STARTER_KIT_FOLDER_NAME = 'Getting started';
export const STARTER_KIT_FOLDER_NAME_PT_BR = 'Primeiros passos';

export const STARTER_KIT_FOLDER_NAMES = [
  STARTER_KIT_FOLDER_NAME,
  STARTER_KIT_FOLDER_NAME_PT_BR,
] as const;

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

const STARTER_KIT_WELCOME_MARKDOWN_PT_BR = `# Bem-vindo ao Mellon

Seu workspace reúne notas, documentos e quadros em uma árvore de pastas.
Navegue pelas pastas na barra lateral, abra arquivos para editar — as alterações
são salvas automaticamente — e pressione **Ctrl/⌘ K** para ir a qualquer lugar.

**Os arquivos nesta pasta mostram o que cada formato pode fazer:**
- **Primeiros passos.note** — documento em blocos com comandos /, checklists e toggles
- **Quadro.canvas** — quadro visual; abra a biblioteca (canto superior direito) para componentes de design de sistema
- Este arquivo é markdown — títulos, listas, links e blocos de código

**Trabalhe em equipe:**
Convide pessoas por e-mail em Configurações → Membros. Membros podem editar;
convidados só podem ler.

Esta pasta é sua para renomear ou excluir.`;

const STARTER_KIT_CANVAS_LABELS = {
  en: {
    title: 'Canvas board',
    dragShapes: 'Drag shapes',
    connectIdeas: 'Connect ideas',
    systemDesign: 'System design',
    library: 'Library',
    hint: 'Scroll to zoom · Space + drag to pan',
  },
  'pt-BR': {
    title: 'Quadro visual',
    dragShapes: 'Arraste formas',
    connectIdeas: 'Conecte ideias',
    systemDesign: 'Design de sistema',
    library: 'Biblioteca',
    hint: 'Role para zoom · Espaço + arrastar para mover',
  },
} as const;

const STARTER_KIT_NOTE_LABELS = {
  en: {
    heading: 'Block docs',
    paragraph: 'Type / for slash commands — headings, lists, toggles, code, and more.',
    checklist: 'Try a checklist item',
    toggleHeading: 'Toggle section',
    toggleContent: 'Content hidden behind a toggle heading.',
  },
  'pt-BR': {
    heading: 'Documentos em blocos',
    paragraph: 'Digite / para comandos — títulos, listas, toggles, código e mais.',
    checklist: 'Experimente um item de checklist',
    toggleHeading: 'Seção recolhível',
    toggleContent: 'Conteúdo oculto atrás de um título recolhível.',
  },
} as const;

export function buildStarterKitCanvasContent(locale: Locale = DEFAULT_LOCALE) {
  const labels =
    locale === 'pt-BR' ? STARTER_KIT_CANVAS_LABELS['pt-BR'] : STARTER_KIT_CANVAS_LABELS.en;

  return {
    elements: [
      canvasText('starter-title', -40, -140, labels.title, 28),
      canvasRect('starter-box-shapes', -300, -20, 200, 80, {
        strokeColor: '#2f9e44',
        backgroundColor: '#d3f9d8',
      }),
      canvasText('starter-label-shapes', -268, 8, labels.dragShapes),
      canvasRect('starter-box-ideas', -60, -20, 200, 80),
      canvasText('starter-label-ideas', -28, 8, labels.connectIdeas),
      canvasRect('starter-box-design', 180, -20, 200, 80, {
        strokeColor: '#e8590c',
        backgroundColor: '#ffe8cc',
      }),
      canvasText('starter-label-design', 208, 8, labels.systemDesign),
      canvasArrow('starter-library-arrow', 360, -50, 720, -320),
      canvasText('starter-library-hint', 440, -220, labels.library, 18),
      canvasText('starter-hint', -300, 100, labels.hint, 16),
    ],
    appState: { viewBackgroundColor: '#ffffff' },
    files: {},
  };
}

export function buildStarterKitNoteContent(locale: Locale = DEFAULT_LOCALE) {
  const labels = locale === 'pt-BR' ? STARTER_KIT_NOTE_LABELS['pt-BR'] : STARTER_KIT_NOTE_LABELS.en;

  return {
    schemaVersion: 1 as const,
    blocks: [
      {
        type: 'heading',
        props: { level: 1 },
        content: labels.heading,
      },
      {
        type: 'paragraph',
        content: labels.paragraph,
      },
      {
        type: 'checkListItem',
        props: { checked: false },
        content: labels.checklist,
      },
      {
        type: 'heading',
        props: { level: 2, isToggleable: true },
        content: labels.toggleHeading,
        children: [
          {
            type: 'paragraph',
            content: labels.toggleContent,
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

const STARTER_KIT_FILES_PT_BR: StarterKitFileTemplate[] = [
  {
    name: 'Bem-vindo.md',
    type: 'MARKDOWN',
    content: { markdown: STARTER_KIT_WELCOME_MARKDOWN_PT_BR },
  },
  {
    name: 'Quadro.canvas',
    type: 'CANVAS',
    content: buildStarterKitCanvasContent('pt-BR'),
  },
  {
    name: 'Primeiros passos.note',
    type: 'NOTE',
    content: buildStarterKitNoteContent('pt-BR'),
  },
];

export type WorkspaceStarterKit = {
  folderName: string;
  files: StarterKitFileTemplate[];
};

export function getWorkspaceStarterKit(locale: Locale = DEFAULT_LOCALE): WorkspaceStarterKit {
  if (locale === 'pt-BR') {
    return {
      folderName: STARTER_KIT_FOLDER_NAME_PT_BR,
      files: STARTER_KIT_FILES_PT_BR,
    };
  }

  return {
    folderName: STARTER_KIT_FOLDER_NAME,
    files: STARTER_KIT_FILES,
  };
}
