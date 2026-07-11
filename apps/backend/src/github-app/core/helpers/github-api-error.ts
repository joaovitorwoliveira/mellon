const BODY_EXCERPT_MAX_LENGTH = 500;

export class GithubApiError extends Error {
  constructor(
    readonly status: number,
    readonly bodyExcerpt: string,
  ) {
    super(`GitHub API request failed with HTTP ${status}: ${bodyExcerpt}`);
    this.name = 'GithubApiError';
  }
}

export function excerptResponseBody(body: string): string {
  return body.slice(0, BODY_EXCERPT_MAX_LENGTH);
}
