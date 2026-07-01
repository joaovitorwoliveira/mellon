import {
  buildStarterKitCanvasContent,
  STARTER_KIT_FILES,
  STARTER_KIT_FOLDER_NAME,
  STARTER_KIT_WELCOME_MARKDOWN,
} from '../workspace-starter-kit.template';

describe('workspace starter kit template', () => {
  it('defines the myprojects folder and three starter files', () => {
    expect(STARTER_KIT_FOLDER_NAME).toBe('myprojects');
    expect(STARTER_KIT_FILES).toHaveLength(3);
    expect(STARTER_KIT_FILES.map((file) => file.name)).toEqual([
      'Welcome.md',
      'Quick capture.txt',
      'Board.canvas',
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
});
