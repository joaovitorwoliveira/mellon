import {
  buildStarterKitCanvasContent,
  buildStarterKitNoteContent,
  STARTER_KIT_FILES,
  STARTER_KIT_FOLDER_NAME,
  STARTER_KIT_WELCOME_MARKDOWN,
} from '../workspace-starter-kit.template';

describe('workspace starter kit template', () => {
  it('defines the myprojects folder and four starter files', () => {
    expect(STARTER_KIT_FOLDER_NAME).toBe('myprojects');
    expect(STARTER_KIT_FILES).toHaveLength(4);
    expect(STARTER_KIT_FILES.map((file) => file.name)).toEqual([
      'Welcome.md',
      'Quick capture.txt',
      'Board.canvas',
      'Getting started.note',
    ]);
  });

  it('keeps onboarding copy short and actionable', () => {
    expect(STARTER_KIT_WELCOME_MARKDOWN).toContain('⌘K');
    expect(STARTER_KIT_WELCOME_MARKDOWN.length).toBeLessThan(500);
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
