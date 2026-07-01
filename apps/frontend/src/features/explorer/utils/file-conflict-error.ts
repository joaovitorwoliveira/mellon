import type { FileContentConflict } from '@mellon/shared';

export class FileConflictError extends Error {
  readonly conflict: FileContentConflict;

  constructor(conflict: FileContentConflict) {
    super('Content conflict');
    this.name = 'FileConflictError';
    this.conflict = conflict;
  }
}
