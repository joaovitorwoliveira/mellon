import type { FilesService } from '../../files/files.service';
import { CanvasSessionService } from '../canvas-session.service';

describe('CanvasSessionService', () => {
  function makeService() {
    const filesService = {
      getFile: jest.fn().mockResolvedValue({
        type: 'CANVAS',
        contentVersion: 1,
        content: {
          elements: [{ id: 'existing', version: 1, versionNonce: 1 }],
          files: {},
          appState: { viewBackgroundColor: '#fff' },
        },
      }),
      flushCanvasContent: jest.fn().mockResolvedValue({ contentVersion: 2 }),
      createPresignedGetUrl: jest.fn().mockResolvedValue('https://cdn.example/asset'),
    } as unknown as FilesService;
    return { service: new CanvasSessionService(filesService), filesService };
  }

  it('sanitizes invalid commit payloads before merging', async () => {
    const { service, filesService } = makeService();
    await service.join('workspace-1', 'file-1', 'socket-1');

    const update = await service.commit(
      'file-1',
      [{ id: 'ok', version: 1, versionNonce: 1 }, { broken: true }, null] as never,
      {
        good: { id: 'good', mimeType: 'image/png', key: 'k1' },
        bad: { mimeType: 1 },
      },
      'user-1',
    );

    expect(update.elements).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'ok' }),
        expect.objectContaining({ id: 'existing' }),
      ]),
    );
    expect(update.files).toEqual({
      good: { id: 'good', mimeType: 'image/png', key: 'k1', url: 'https://cdn.example/asset' },
    });
    expect(filesService.createPresignedGetUrl).toHaveBeenCalledWith('k1');
    await service.leave('file-1', 'socket-1');
  });

  it('excludes the last leaving socket from the flush event', async () => {
    const { service, filesService } = makeService();
    await service.join('workspace-1', 'file-1', 'socket-1');
    await service.commit(
      'file-1',
      [{ id: 'ok', version: 2, versionNonce: 1 }],
      undefined,
      'user-1',
    );

    await service.leave('file-1', 'socket-1');

    expect(filesService.flushCanvasContent).toHaveBeenCalledWith(
      'workspace-1',
      'file-1',
      expect.any(Object),
      'user-1',
      ['socket-1'],
    );
  });
});
