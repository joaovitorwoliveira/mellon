import { CanvasSessionNotLoadedError, InMemoryCanvasSessionStore } from '../canvas-session.store';

describe('InMemoryCanvasSessionStore', () => {
  async function createStore(): Promise<InMemoryCanvasSessionStore> {
    const store = new InMemoryCanvasSessionStore();
    await store.ensureLoaded('file-1', () =>
      Promise.resolve({
        workspaceId: 'workspace-1',
        elements: [
          { id: 'existing', version: 1, versionNonce: 1 },
          { id: 'deleted', version: 2, versionNonce: 1, isDeleted: true, fileId: 'asset-1' },
        ],
        files: { 'asset-1': { id: 'asset-1', mimeType: 'image/png', key: 'asset-key' } },
        contentVersion: 1,
      }),
    );
    return store;
  }

  it('merges commits and retains deletion tombstones', async () => {
    const store = await createStore();

    const session = store.applyCommit(
      'file-1',
      [
        { id: 'existing', version: 2, versionNonce: 1 },
        { id: 'added', version: 1, versionNonce: 1 },
      ],
      { 'asset-2': { id: 'asset-2', mimeType: 'image/png', key: 'asset-key-2' } },
      'user-1',
    );

    expect(session.elements).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'existing', version: 2 }),
        expect.objectContaining({ id: 'added' }),
        expect.objectContaining({ id: 'deleted', isDeleted: true }),
      ]),
    );
    expect(Object.keys(session.files).sort()).toEqual(['asset-1', 'asset-2']);
    expect(session.dirty).toBe(true);
    expect(session.firstDirtyAt).toEqual(expect.any(Number));
  });

  it('keeps a newer session element over a stale commit', async () => {
    const store = await createStore();
    store.applyCommit('file-1', [{ id: 'existing', version: 3, versionNonce: 1 }]);

    const session = store.applyCommit('file-1', [{ id: 'existing', version: 2, versionNonce: 1 }]);

    expect(session.elements.find((element) => element.id === 'existing')).toMatchObject({
      version: 3,
    });
  });

  it('marks only unchanged revisions as flushed', async () => {
    const store = await createStore();
    store.applyCommit('file-1', [{ id: 'existing', version: 2, versionNonce: 1 }]);
    const firstRevision = store.get('file-1')!.revision;
    store.applyCommit('file-1', [{ id: 'existing', version: 3, versionNonce: 1 }]);

    store.markFlushed('file-1', firstRevision, 2);

    expect(store.get('file-1')).toMatchObject({ dirty: true, contentVersion: 2 });
  });

  it('returns false when adding a participant to a missing session', () => {
    const store = new InMemoryCanvasSessionStore();
    expect(store.addParticipant('missing', 'socket-1')).toBe(false);
  });

  it('throws CanvasSessionNotLoadedError when committing to a missing session', () => {
    const store = new InMemoryCanvasSessionStore();
    expect(() => store.applyCommit('missing', [])).toThrow(CanvasSessionNotLoadedError);
  });
});
