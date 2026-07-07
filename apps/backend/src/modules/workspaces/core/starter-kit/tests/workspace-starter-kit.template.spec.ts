import {
  buildStarterKitCanvasContent,
  buildStarterKitNoteContent,
  STARTER_KIT_FILES,
  STARTER_KIT_FOLDER_NAME,
  STARTER_KIT_WELCOME_MARKDOWN,
} from '../workspace-starter-kit.template';

describe('workspace starter kit template', () => {
  it('defines the Getting started folder and four starter files', () => {
    expect(STARTER_KIT_FOLDER_NAME).toBe('Getting started');
    expect(STARTER_KIT_FILES).toHaveLength(4);
    expect(STARTER_KIT_FILES.map((file) => file.name)).toEqual([
      'Welcome.md',
      'Quick capture.txt',
      'Board.canvas',
      'Getting started.note',
    ]);
  });

  it('keeps onboarding copy actionable and platform-neutral', () => {
    expect(STARTER_KIT_WELCOME_MARKDOWN).toContain('Ctrl/⌘ K');
    expect(STARTER_KIT_WELCOME_MARKDOWN).toContain('Board.canvas');
    expect(STARTER_KIT_WELCOME_MARKDOWN).toContain('Getting started.note');
    expect(STARTER_KIT_WELCOME_MARKDOWN).toContain('Quick capture.txt');
    expect(STARTER_KIT_WELCOME_MARKDOWN).toContain('Settings → Members');
    expect(STARTER_KIT_WELCOME_MARKDOWN.length).toBeLessThan(1000);
  });

  it('builds a minimal canvas payload', () => {
    const canvas = buildStarterKitCanvasContent();
    expect(canvas.elements.length).toBeGreaterThan(0);
    expect(canvas.files).toEqual({});
  });

  it('builds a minimal note payload', () => {
    const note = buildStarterKitNoteContent();
    expect(note.schemaVersion).toBe(1);
    expect(note.blocks.length).toBeGreaterThan(0);
    expect(note.assets).toEqual({});
  });
});
