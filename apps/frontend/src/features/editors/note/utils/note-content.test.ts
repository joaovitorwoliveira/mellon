import { describe, expect, it } from 'vitest';

import type { JsonValue } from '@mellon/shared';

import {
  blocksForEditor,
  blocksForPersist,
  noteContentFromJson,
  noteContentPayload,
  validateNoteImportEnvelope,
} from './note-content';

describe('noteContentFromJson', () => {
  it('returns empty envelope for invalid input', () => {
    expect(noteContentFromJson(null)).toEqual({
      schemaVersion: 1,
      blocks: [],
      assets: {},
    });
  });

  it('parses a valid envelope', () => {
    const content = {
      schemaVersion: 1,
      blocks: [{ type: 'paragraph', content: 'Hi' }],
      assets: {
        a1: { id: 'a1', mimeType: 'image/png', key: 'k1' },
      },
    };
    expect(noteContentFromJson(content)).toEqual(content);
  });
});

describe('validateNoteImportEnvelope', () => {
  it('accepts schemaVersion 1 with blocks array', () => {
    const envelope = validateNoteImportEnvelope({
      schemaVersion: 1,
      blocks: [],
      assets: {},
    });
    expect(envelope.schemaVersion).toBe(1);
    expect(envelope.blocks).toEqual([]);
  });

  it('rejects unsupported schema versions', () => {
    expect(() =>
      validateNoteImportEnvelope({
        schemaVersion: 2,
        blocks: [],
      }),
    ).toThrow('unsupported schemaVersion');
  });

  it('rejects missing blocks array', () => {
    expect(() =>
      validateNoteImportEnvelope({
        schemaVersion: 1,
      }),
    ).toThrow('blocks must be an array');
  });
});

describe('blocksForEditor', () => {
  it('hydrates image assetId into url', () => {
    const content = {
      schemaVersion: 1,
      blocks: [
        {
          type: 'image',
          props: { assetId: 'img1' },
        },
      ],
      assets: {
        img1: {
          id: 'img1',
          mimeType: 'image/png',
          key: 'k1',
          url: 'https://example.com/img.png',
        },
      },
    };

    const blocks = blocksForEditor(content);
    expect((blocks[0] as { props: { url: string } }).props.url).toBe('https://example.com/img.png');
  });
});

describe('blocksForPersist', () => {
  it('stores assetId and strips url from image blocks', () => {
    const blocks = [
      {
        type: 'image',
        props: {
          url: 'https://example.com/img.png',
          caption: 'cap',
        },
      },
    ];
    const assets = {
      img1: { id: 'img1', mimeType: 'image/png', key: 'k1' },
    };

    const persisted = blocksForPersist(blocks, assets, {
      'https://example.com/img.png': 'img1',
    });

    expect((persisted[0] as { props: Record<string, unknown> }).props).toEqual({
      assetId: 'img1',
      caption: 'cap',
    });
  });
});

describe('noteContentPayload', () => {
  it('builds a versioned envelope', () => {
    const payload = noteContentPayload([{ type: 'paragraph', content: 'x' }], {});
    expect(payload).toEqual({
      schemaVersion: 1,
      blocks: [{ type: 'paragraph', content: 'x' }],
      assets: {},
    });
  });

  it('round-trips file link inline nodes unchanged', () => {
    const blocks = [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'See ' },
          {
            type: 'fileLink',
            props: { fileId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', text: 'Doc A' },
          },
        ],
      },
    ] as JsonValue[];

    const payload = noteContentPayload(blocks, {});
    expect(blocksForEditor(payload)).toEqual(blocks);
    expect(blocksForPersist(blocks, {})).toEqual(blocks);
  });
});
