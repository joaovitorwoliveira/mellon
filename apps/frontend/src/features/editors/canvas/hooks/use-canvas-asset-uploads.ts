import type { BinaryFileData, BinaryFiles } from '@excalidraw/excalidraw/types';
import { useCallback, useEffect, useRef } from 'react';

import type { CanvasFileRef, JsonValue } from '@mellon/shared';

import { useErrorMessage } from '@/common/hooks/use-error-message';
import { useTranslation } from '@/common/i18n';
import { toast } from '@/common/store/toast.store';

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
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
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
      const persistedRefs = seedUploadRefsFromContent(initialContentRef.current);

      for (const [assetId, fileData] of Object.entries(files)) {
        if (uploadMapRef.current.has(assetId)) continue;
        const persisted = persistedRefs[assetId];
        if (persisted) {
          uploadMapRef.current.set(assetId, { status: 'done', ref: persisted });
          continue;
        }

        uploadMapRef.current.set(assetId, { status: 'uploading' });

        void (async () => {
          try {
            const blob = await binaryFileToBlob(fileData);
            const confirmed = await uploadCanvasAsset(
              mellonFileId,
              assetId,
              blob,
              fileData.mimeType,
            );
            uploadMapRef.current.set(assetId, {
              status: 'done',
              ref: {
                id: confirmed.id,
                mimeType: confirmed.mimeType,
                key: confirmed.key,
              },
            });
          } catch (error) {
            uploadMapRef.current.set(assetId, { status: 'error' });
            toast.error(errorMessage(error) ?? t('editors.canvas.uploadFailed'));
          } finally {
            onUploadSettledRef.current?.();
          }
        })();
      }
    },
    [mellonFileId, errorMessage, t],
  );

  const getResolvedFileRefs = useCallback((): Record<string, CanvasFileRef> => {
    const result = seedUploadRefsFromContent(initialContentRef.current);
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
