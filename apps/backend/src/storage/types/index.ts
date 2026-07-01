export type UploadScope = 'AVATAR' | 'CANVAS_FILE';

export type PresignedUpload = {
  url: string;
  expiresInSeconds: number;
};

export type ObjectHead = {
  contentType: string;
  contentLength: number;
};

export type StoredObject = {
  key: string;
  lastModified: Date;
};
