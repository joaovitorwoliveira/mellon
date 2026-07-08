export const FILE_TYPES = ['MARKDOWN', 'TEXT', 'CANVAS', 'NOTE'] as const;

export const ALLOWED_FILE_EXTENSIONS = ['.md', '.txt', '.canvas', '.note'] as const;

export const FILE_NAME_HINT = 'File names must end with .md, .txt, .canvas, or .note';

export const DUPLICATE_NAME_HINT = 'An item with this name already exists in this folder.';
