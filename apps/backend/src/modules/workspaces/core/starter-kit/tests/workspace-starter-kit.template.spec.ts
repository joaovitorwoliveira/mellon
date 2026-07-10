import { buildArchitectureCanvasContent } from '../architecture-canvas';
import {
  buildStarterKitCanvasContent,
  buildStarterKitNoteContent,
  getWorkspaceStarterKit,
  STARTER_KIT_FILES,
  STARTER_KIT_FOLDER_NAME,
  STARTER_KIT_FOLDER_NAME_PT_BR,
  STARTER_KIT_WELCOME_MARKDOWN,
} from '../workspace-starter-kit.template';

describe('workspace starter kit template', () => {
  it('defines the Getting started folder and three starter files', () => {
    expect(STARTER_KIT_FOLDER_NAME).toBe('Getting started');
    expect(STARTER_KIT_FILES).toHaveLength(3);
    expect(STARTER_KIT_FILES.map((file) => file.name)).toEqual([
      'Welcome.md',
      'Board.canvas',
      'Getting started.note',
    ]);
  });

  it('defines a Portuguese starter kit for pt-BR workspaces', () => {
    const kit = getWorkspaceStarterKit('pt-BR');
    expect(kit.folderName).toBe(STARTER_KIT_FOLDER_NAME_PT_BR);
    expect(kit.files.map((file) => file.name)).toEqual([
      'Bem-vindo.md',
      'Quadro.canvas',
      'Primeiros passos.note',
    ]);
  });

  it('keeps onboarding copy actionable and platform-neutral', () => {
    expect(STARTER_KIT_WELCOME_MARKDOWN).toContain('Ctrl/⌘ K');
    expect(STARTER_KIT_WELCOME_MARKDOWN).toContain('Board.canvas');
    expect(STARTER_KIT_WELCOME_MARKDOWN).toContain('Getting started.note');
    expect(STARTER_KIT_WELCOME_MARKDOWN).toContain('library');
    expect(STARTER_KIT_WELCOME_MARKDOWN).toContain('Settings → Members');
    expect(STARTER_KIT_WELCOME_MARKDOWN).not.toContain('Architecture.canvas');
    expect(STARTER_KIT_WELCOME_MARKDOWN).not.toContain('Quick capture.txt');
    expect(STARTER_KIT_WELCOME_MARKDOWN.length).toBeLessThan(1000);
  });

  it('builds a board canvas with library hint and three action boxes', () => {
    const canvas = buildStarterKitCanvasContent();
    expect(canvas.files).toEqual({});

    const types = canvas.elements.map((el) => (el as { type: string }).type);
    expect(types.filter((type) => type === 'rectangle')).toHaveLength(3);
    expect(types.filter((type) => type === 'arrow')).toHaveLength(1);

    const texts = canvas.elements
      .filter((el) => (el as { type: string }).type === 'text')
      .map((el) => (el as { text: string }).text);
    expect(texts).toEqual(
      expect.arrayContaining([
        'Canvas board',
        'Drag shapes',
        'Connect ideas',
        'System design',
        'Library',
      ]),
    );
  });

  it('keeps the architecture canvas template available for reuse', () => {
    type LooseCanvasElement = {
      id: string;
      type: string;
      groupIds: string[];
    };

    const canvas = buildArchitectureCanvasContent();
    expect(canvas.files).toEqual({});

    const elements = canvas.elements as unknown as LooseCanvasElement[];
    const grouped = elements.filter((el) => el.groupIds.length > 0);
    const groupIds = new Set(grouped.map((el) => el.groupIds[0]));
    expect(groupIds.size).toBe(12);

    const ids = elements.map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('builds a minimal note payload', () => {
    const note = buildStarterKitNoteContent();
    expect(note.schemaVersion).toBe(1);
    expect(note.blocks.length).toBeGreaterThan(0);
    expect(note.assets).toEqual({});
  });
});
