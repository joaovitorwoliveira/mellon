import { parsePushEvent } from '../parse-push-event.helper';

describe('parsePushEvent', () => {
  it('extracts installation id, repo full name and branch from a push payload', () => {
    const payload = {
      ref: 'refs/heads/main',
      repository: { full_name: 'acme/docs' },
      installation: { id: 42 },
    };

    expect(parsePushEvent(payload)).toEqual({
      installationId: 42,
      repoFullName: 'acme/docs',
      branch: 'main',
    });
  });

  it('keeps slashes in a nested branch name', () => {
    const payload = {
      ref: 'refs/heads/feature/docs',
      repository: { full_name: 'acme/docs' },
      installation: { id: 7 },
    };

    expect(parsePushEvent(payload)?.branch).toBe('feature/docs');
  });

  it('returns null when the ref is not a branch ref', () => {
    const payload = {
      ref: 'refs/tags/v1.0.0',
      repository: { full_name: 'acme/docs' },
      installation: { id: 42 },
    };

    expect(parsePushEvent(payload)).toBeNull();
  });

  it('returns null when required fields are missing', () => {
    expect(parsePushEvent({ ref: 'refs/heads/main', installation: { id: 1 } })).toBeNull();
    expect(
      parsePushEvent({ ref: 'refs/heads/main', repository: { full_name: 'acme/docs' } }),
    ).toBeNull();
  });

  it('returns null for non-object payloads', () => {
    expect(parsePushEvent(null)).toBeNull();
    expect(parsePushEvent('nope')).toBeNull();
  });
});
