import { useCallback, useEffect, useRef } from 'react';

import type { JsonValue, NoteAssetRef } from '@mellon/shared';

import { uploadFileAsset } from '../../shared/api/assets.api';
import { seedNoteAssetsFromContent } from '../utils/note-content';

type UploadEntry = {
  status: 'uploading' | 'done' | 'error';
  ref?: NoteAssetRef;
  url?: string;
};

export function useNoteAssetUploads(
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
    const refs = seedNoteAssetsFromContent(initialContentRef.current);
    const hydrated = initialContentRef.current as Record<string, unknown>;
    const rawAssets =
      hydrated.assets && typeof hydrated.assets === 'object' && !Array.isArray(hydrated.assets)
        ? (hydrated.assets as Record<string, { url?: string }>)
        : {};
    uploadMapRef.current = new Map(
      Object.entries(refs).map(([id, ref]) => [
        id,
        { status: 'done' as const, ref, url: rawAssets[id]?.url },
      ]),
    );
  }, [mellonFileId]);

  const trackUploadedAsset = useCallback((assetId: string, ref: NoteAssetRef, url: string) => {
    uploadMapRef.current.set(assetId, { status: 'done', ref, url });
    onUploadSettledRef.current?.();
  }, []);

  const uploadImage = useCallback(
    async (assetId: string, file: File): Promise<string> => {
      const persisted = seedNoteAssetsFromContent(initialContentRef.current);
      const existing = uploadMapRef.current.get(assetId);
      if (existing?.status === 'done' && existing.url) {
        return existing.url;
      }
      if (persisted[assetId] && existing?.url) {
        return existing.url;
      }

      uploadMapRef.current.set(assetId, { status: 'uploading' });

      try {
        const confirmed = await uploadFileAsset(mellonFileId, assetId, file, file.type);
        uploadMapRef.current.set(assetId, {
          status: 'done',
          ref: {
            id: confirmed.id,
            mimeType: confirmed.mimeType,
            key: confirmed.key,
          },
          url: confirmed.url,
        });
        onUploadSettledRef.current?.();
        return confirmed.url;
      } catch (error) {
        uploadMapRef.current.set(assetId, { status: 'error' });
        throw new Error('Image upload failed', { cause: error });
      }
    },
    [mellonFileId],
  );

  const getResolvedAssets = useCallback((): Record<string, NoteAssetRef> => {
    const result = seedNoteAssetsFromContent(initialContentRef.current);
    for (const [id, entry] of uploadMapRef.current) {
      if (entry.status === 'done' && entry.ref) {
        result[id] = entry.ref;
      }
    }
    return result;
  }, []);

  const getUrlToAssetId = useCallback((): Record<string, string> => {
    const result: Record<string, string> = {};
    for (const [id, entry] of uploadMapRef.current) {
      if (entry.status === 'done' && entry.url) {
        result[entry.url] = id;
      }
    }
    return result;
  }, []);

  return {
    uploadImage,
    trackUploadedAsset,
    getResolvedAssets,
    getUrlToAssetId,
  };
}
