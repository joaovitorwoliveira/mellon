import { PLAN_LIMIT_ERROR_CODE } from '@mellon/shared';

import { getActiveWorkspaceId } from '@/common/utils/active-workspace-persistence';
import { getAuthToken } from '@/common/utils/auth-token';

const DEFAULT_API_URL = 'http://localhost:3000';
export const API_BASE_URL = import.meta.env.VITE_API_URL ?? DEFAULT_API_URL;
const NO_CONTENT = 204;

type SocketIdProvider = () => string | undefined;

let socketIdProvider: SocketIdProvider = () => undefined;

export function setSocketIdProvider(provider: SocketIdProvider): void {
  socketIdProvider = provider;
}

export class ApiError extends Error {
  readonly status: number;
  readonly body?: unknown;
  readonly code?: string;

  constructor(status: number, message: string, body?: unknown, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
    this.code = code;
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const workspaceId = getActiveWorkspaceId();
  if (workspaceId) headers['X-Workspace-Id'] = workspaceId;
  const socketId = socketIdProvider();
  if (socketId) headers['X-Socket-Id'] = socketId;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    const body = await parseErrorBody(response);
    throw new ApiError(
      response.status,
      formatErrorMessage(response.status, body),
      body,
      extractErrorCode(body),
    );
  }
  if (response.status === NO_CONTENT) return undefined as T;
  return (await response.json()) as T;
}

async function parseErrorBody(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return undefined;
  return response.json();
}

function formatErrorMessage(status: number, data: unknown): string {
  if (status === 413) {
    return 'Upload is too large. Try a smaller image.';
  }

  const fallback = `Request failed with status ${status}`;
  if (!data || typeof data !== 'object') return fallback;

  const record = data as { message?: unknown };
  if (typeof record.message === 'string') return record.message;
  if (Array.isArray(record.message)) return record.message.join(', ');
  return fallback;
}

function extractErrorCode(data: unknown): string | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const record = data as { code?: unknown };
  return typeof record.code === 'string' ? record.code : undefined;
}

export function isPlanLimitError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.code === PLAN_LIMIT_ERROR_CODE;
}

export const apiClient = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};
