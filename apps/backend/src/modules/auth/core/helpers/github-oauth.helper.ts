import { validateUpload } from '../../../../storage/core/helpers/mime-allowlist.helper';

export type GitHubOAuthConfig = {
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
};

export type GitHubProfile = {
  providerAccountId: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
};

export type GitHubAvatar = {
  body: Uint8Array;
  contentType: string;
};

type GitHubUserResponse = {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string | null;
};

type GitHubEmailResponse = {
  email: string;
  primary: boolean;
  verified: boolean;
};

type GitHubTokenResponse = {
  access_token?: string;
  error?: string;
  error_description?: string;
};

export function buildGitHubAuthorizeUrl(
  config: GitHubOAuthConfig,
  state: string,
): string {
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.callbackUrl,
    scope: 'read:user user:email',
    state,
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export async function exchangeGitHubCode(
  config: GitHubOAuthConfig,
  code: string,
): Promise<string> {
  const response = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      redirect_uri: config.callbackUrl,
    }),
  });

  const body = (await response.json()) as GitHubTokenResponse;
  if (!response.ok || !body.access_token) {
    const detail =
      body.error_description ?? body.error ?? `HTTP ${response.status}`;
    throw new Error(`GitHub token exchange failed: ${detail}`);
  }

  return body.access_token;
}

export async function fetchGitHubProfile(
  accessToken: string,
): Promise<GitHubProfile> {
  const [userResponse, emailsResponse] = await Promise.all([
    fetch('https://api.github.com/user', {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${accessToken}`,
      },
    }),
    fetch('https://api.github.com/user/emails', {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${accessToken}`,
      },
    }),
  ]);

  if (!userResponse.ok) {
    throw new Error(`GitHub user fetch failed: HTTP ${userResponse.status}`);
  }
  if (!emailsResponse.ok) {
    throw new Error(
      `GitHub emails fetch failed: HTTP ${emailsResponse.status}`,
    );
  }

  const user = (await userResponse.json()) as GitHubUserResponse;
  const emails = (await emailsResponse.json()) as GitHubEmailResponse[];
  const verifiedEmail =
    emails.find((entry) => entry.primary && entry.verified)?.email ??
    emails.find((entry) => entry.verified)?.email;

  if (!verifiedEmail) {
    throw new Error('GitHub account has no verified email');
  }

  return {
    providerAccountId: String(user.id),
    email: verifiedEmail.toLowerCase(),
    name: user.name ?? user.login,
    avatarUrl: user.avatar_url,
  };
}

export async function downloadGitHubAvatar(
  avatarUrl: string,
): Promise<GitHubAvatar> {
  const response = await fetch(avatarUrl);
  if (!response.ok) {
    throw new Error(`GitHub avatar fetch failed: HTTP ${response.status}`);
  }

  const contentType = response.headers
    .get('content-type')
    ?.split(';')[0]
    ?.trim()
    .toLowerCase();
  if (!contentType) {
    throw new Error('GitHub avatar response has no content type');
  }

  const body = new Uint8Array(await response.arrayBuffer());
  validateUpload('AVATAR', contentType, body.byteLength);

  return { body, contentType };
}
