import { createOAuthState } from '../../helpers/oauth-state.helper';
import {
  buildGitHubAuthorizeUrl,
  type GitHubOAuthConfig,
} from '../../helpers/github-oauth.helper';

export type OAuthGitHubStartDeps = {
  oauthSecret: string;
  github: GitHubOAuthConfig;
};

export type OAuthGitHubStartResult = {
  state: string;
  authorizeUrl: string;
};

export function oauthGitHubStartUseCase(
  deps: OAuthGitHubStartDeps,
): OAuthGitHubStartResult {
  const state = createOAuthState(deps.oauthSecret);
  return {
    state,
    authorizeUrl: buildGitHubAuthorizeUrl(deps.github, state),
  };
}
