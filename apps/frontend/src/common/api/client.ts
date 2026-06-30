import { getAuthToken } from '@/features/auth/utils/auth-token';
import { getActiveWorkspaceId } from '@/features/workspaces/utils/active-workspace-persistence';

const DEFAULT_API_URL = 'http://localhost:3000';
const API_BASE_URL = import.meta.env.VITE_API_URL ?? DEFAULT_API_URL;
const NO_CONTENT = 204;

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const workspaceId = getActiveWorkspaceId();
  if (workspaceId) headers['X-Workspace-Id'] = workspaceId;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) throw new ApiError(response.status, await extractError(response));
  if (response.status === NO_CONTENT) return undefined as T;
  return (await response.json()) as T;
}

async function extractError(response: Response): Promise<string> {
  if (response.status === 413) {
    return 'Upload is too large. Try a smaller image.';
  }

  const fallback = `Request failed with status ${response.status}`;
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return fallback;

  const data = (await response.json()) as { message?: unknown };
  if (typeof data.message === 'string') return data.message;
  if (Array.isArray(data.message)) return data.message.join(', ');
  return fallback;
}

export const apiClient = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};
