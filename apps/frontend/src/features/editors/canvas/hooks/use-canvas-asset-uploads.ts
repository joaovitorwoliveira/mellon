import type { BinaryFileData, BinaryFiles } from '@excalidraw/excalidraw/types';
import { useCallback, useEffect, useRef } from 'react';

import type { CanvasFileRef, JsonValue } from '@mellon/shared';

import { uploadCanvasAsset } from '../api/assets.api';
import { seedUploadRefsFromContent } from '../utils/canvas-content';

type UploadEntry = {
  status: 'uploading' | 'done' | 'error';
  ref?: CanvasFileRef;
};

async function binaryFileToBlob(file: BinaryFileData): Promise<Blob> {
  const response = await fetch(file.dataURL);
  return response.blob();
}

export function useCanvasAssetUploads(
  mellonFileId: string,
  initialContent: JsonValue,
  onUploadSettled?: () => void,
) {
  const uploadMapRef = useRef<Map<string, UploadEntry>>(new Map());
  const onUploadSettledRef = useRef(onUploadSettled);
  onUploadSettledRef.current = onUploadSettled;
  const initialContentRef = useRef(initialContent);
  initialContentRef.current = initialContent;

  useEffect(() => {
    const refs = seedUploadRefsFromContent(initialContentRef.current);
    uploadMapRef.current = new Map(
      Object.keys(refs).map((id) => [id, { status: 'done' as const, ref: refs[id] }]),
    );
  }, [mellonFileId]);

  const trackFiles = useCallback(
    (files: BinaryFiles) => {
      for (const [excalidrawFileId, fileData] of Object.entries(files)) {
        if (uploadMapRef.current.has(excalidrawFileId)) continue;

        uploadMapRef.current.set(excalidrawFileId, { status: 'uploading' });

        void (async () => {
          try {
            const blob = await binaryFileToBlob(fileData);
            const confirmed = await uploadCanvasAsset(
              mellonFileId,
              excalidrawFileId,
              blob,
              fileData.mimeType,
            );
            uploadMapRef.current.set(excalidrawFileId, {
              status: 'done',
              ref: {
                id: confirmed.id,
                mimeType: confirmed.mimeType,
                key: confirmed.key,
              },
            });
          } catch {
            uploadMapRef.current.set(excalidrawFileId, { status: 'error' });
          } finally {
            onUploadSettledRef.current?.();
          }
        })();
      }
    },
    [mellonFileId],
  );

  const getResolvedFileRefs = useCallback((): Record<string, CanvasFileRef> => {
    const result: Record<string, CanvasFileRef> = {};
    for (const [id, entry] of uploadMapRef.current) {
      if (entry.status === 'done' && entry.ref) {
        result[id] = entry.ref;
      }
    }
    return result;
  }, []);

  return {
    trackFiles,
    getResolvedFileRefs,
  };
}
