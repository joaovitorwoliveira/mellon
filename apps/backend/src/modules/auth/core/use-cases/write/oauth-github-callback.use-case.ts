import type { OAuthProvider, User } from '@prisma/client';

import type { Locale } from '@mellon/shared';
import { welcome } from '@mellon/shared';

import type { MailMessage } from '../../../../../mail/types';
import type { SignToken } from '../../../types';
import {
  downloadGitHubAvatar,
  exchangeGitHubCode,
  fetchGitHubProfile,
  type GitHubOAuthConfig,
} from '../../helpers/github-oauth.helper';
import { verifyOAuthState } from '../../helpers/oauth-state.helper';

export type OAuthGitHubCallbackDeps = {
  oauthSecret: string;
  github: GitHubOAuthConfig;
  repository: {
    findOAuthAccount: (
      provider: OAuthProvider,
      providerAccountId: string,
    ) => Promise<{ userId: string } | null>;
    findById: (id: string) => Promise<User | null>;
    findByEmail: (email: string) => Promise<User | null>;
    linkOAuthAccount: (input: {
      userId: string;
      provider: OAuthProvider;
      providerAccountId: string;
    }) => Promise<void>;
    createOAuthUser: (input: { email: string; name: string | null }) => Promise<User>;
    updateProfile: (id: string, data: { avatarKey?: string | null }) => Promise<User>;
  };
  storage: {
    putObject: (input: { key: string; body: Uint8Array; contentType: string }) => Promise<void>;
  };
  signToken: SignToken;
  sendMail: (message: MailMessage) => Promise<void>;
  frontendUrl: string;
  logError: (message: string, error?: unknown) => void;
};

export type OAuthGitHubCallbackInput = {
  code: string;
  state: string;
  cookieState?: string;
  locale: Locale;
};

export type OAuthGitHubCallbackResult = { ok: true; accessToken: string } | { ok: false };

export async function oauthGitHubCallbackUseCase(
  deps: OAuthGitHubCallbackDeps,
  input: OAuthGitHubCallbackInput,
): Promise<OAuthGitHubCallbackResult> {
  if (
    !input.cookieState ||
    input.cookieState !== input.state ||
    !verifyOAuthState(deps.oauthSecret, input.state)
  ) {
    deps.logError('GitHub OAuth callback rejected: state mismatch or expired');
    return { ok: false };
  }

  try {
    const accessToken = await exchangeGitHubCode(deps.github, input.code);
    const profile = await fetchGitHubProfile(accessToken);

    const existingOAuth = await deps.repository.findOAuthAccount(
      'GITHUB',
      profile.providerAccountId,
    );

    let user: User;
    if (existingOAuth) {
      const found = await deps.repository.findById(existingOAuth.userId);
      if (!found) {
        deps.logError(
          `GitHub OAuth callback failed: linked user ${existingOAuth.userId} no longer exists`,
        );
        return { ok: false };
      }
      user = found;
    } else {
      const existingUser = await deps.repository.findByEmail(profile.email);
      if (existingUser) {
        user = existingUser;
      } else {
        user = await deps.repository.createOAuthUser({
          email: profile.email,
          name: profile.name,
        });
        await sendWelcomeEmail(deps, user.email, input.locale);
      }

      await deps.repository.linkOAuthAccount({
        userId: user.id,
        provider: 'GITHUB',
        providerAccountId: profile.providerAccountId,
      });
    }

    if (!user.avatarKey && profile.avatarUrl) {
      await importGitHubAvatar(deps, user.id, profile.avatarUrl);
    }

    const token = deps.signToken({ sub: user.id, email: user.email });
    return { ok: true, accessToken: token };
  } catch (error) {
    deps.logError('GitHub OAuth callback failed', error);
    return { ok: false };
  }
}

async function sendWelcomeEmail(
  deps: OAuthGitHubCallbackDeps,
  email: string,
  locale: Locale,
): Promise<void> {
  const template = welcome(deps.frontendUrl, locale);
  try {
    await deps.sendMail({
      to: email,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
  } catch (error) {
    deps.logError(`Failed to send welcome email to ${email}`, error);
  }
}

const AVATAR_EXTENSION_BY_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
};

async function importGitHubAvatar(
  deps: OAuthGitHubCallbackDeps,
  userId: string,
  avatarUrl: string,
): Promise<void> {
  try {
    const avatar = await downloadGitHubAvatar(avatarUrl);
    const extension = AVATAR_EXTENSION_BY_MIME[avatar.contentType];
    if (!extension) {
      throw new Error(`Unexpected avatar content type: ${avatar.contentType}`);
    }

    const key = `avatars/${userId}/github-${Date.now()}.${extension}`;
    await deps.storage.putObject({
      key,
      body: avatar.body,
      contentType: avatar.contentType,
    });
    await deps.repository.updateProfile(userId, { avatarKey: key });
  } catch (error) {
    deps.logError('GitHub avatar import failed', error);
  }
}
