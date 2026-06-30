import {
  buildAvatarKey,
  buildCanvasAssetKey,
  extensionFromContentType,
} from '../object-key.helper';

describe('object-key.helper', () => {
  it('maps content types to extensions', () => {
    expect(extensionFromContentType('image/png')).toBe('png');
    expect(extensionFromContentType('image/jpeg')).toBe('jpg');
  });

  it('builds avatar keys under the user namespace', () => {
    const key = buildAvatarKey('user-1', 'image/png');
    expect(key).toMatch(/^avatars\/user-1\/[0-9a-f-]+\.png$/);
  });

  it('builds canvas asset keys under the workspace/file namespace', () => {
    const key = buildCanvasAssetKey(
      'workspace-1',
      'file-1',
      'excalidraw-1',
      'image/webp',
    );
    expect(key).toMatch(
      /^workspaces\/workspace-1\/files\/file-1\/excalidraw-1-[0-9a-f-]+\.webp$/,
    );
  });
});
