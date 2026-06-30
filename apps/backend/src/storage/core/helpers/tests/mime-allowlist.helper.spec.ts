import { BadRequestException } from '@nestjs/common';
import {
  allowedMimesForScope,
  maxBytesForScope,
  validateUpload,
} from '../mime-allowlist.helper';

describe('mime-allowlist.helper', () => {
  it('allows avatar mime types within size limit', () => {
    expect(() => validateUpload('AVATAR', 'image/png', 1024)).not.toThrow();
  });

  it('rejects unsupported avatar mime types', () => {
    expect(() => validateUpload('AVATAR', 'image/gif', 1024)).toThrow(
      BadRequestException,
    );
  });

  it('rejects canvas files over the limit', () => {
    expect(() =>
      validateUpload(
        'CANVAS_FILE',
        'image/png',
        maxBytesForScope('CANVAS_FILE') + 1,
      ),
    ).toThrow(BadRequestException);
  });

  it('allows svg for canvas assets', () => {
    expect(allowedMimesForScope('CANVAS_FILE').has('image/svg+xml')).toBe(true);
  });
});
