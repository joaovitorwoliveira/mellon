import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import type {
  AuthResponse,
  AuthUser,
  Locale,
  PresignAvatarUploadResponse,
  UserPlan,
} from '@mellon/shared';

import { MailService } from '../../mail/mail.service';
import { StorageService } from '../../storage/storage.service';
import { AuthRepository } from './auth.repository';
import {
  readFrontendUrl,
  readGitHubOAuthConfig,
  readOAuthSecret,
} from './core/helpers/auth-config.helper';
import { hashPassword, verifyPassword } from './core/helpers/hash-password.helper';
import { getMeUseCase } from './core/use-cases/read/get-me.use-case';
import { confirmAvatarUploadUseCase } from './core/use-cases/write/confirm-avatar-upload.use-case';
import { confirmEmailChangeUseCase } from './core/use-cases/write/confirm-email-change.use-case';
import { forgotPasswordUseCase } from './core/use-cases/write/forgot-password.use-case';
import { loginUseCase } from './core/use-cases/write/login.use-case';
import {
  oauthGitHubCallbackUseCase,
  type OAuthGitHubCallbackInput,
  type OAuthGitHubCallbackResult,
} from './core/use-cases/write/oauth-github-callback.use-case';
import { oauthGitHubStartUseCase } from './core/use-cases/write/oauth-github-start.use-case';
import { presignAvatarUploadUseCase } from './core/use-cases/write/presign-avatar-upload.use-case';
import { registerUseCase } from './core/use-cases/write/register.use-case';
import { requestEmailChangeUseCase } from './core/use-cases/write/request-email-change.use-case';
import { resendVerificationEmailUseCase } from './core/use-cases/write/resend-verification-email.use-case';
import { resetPasswordUseCase } from './core/use-cases/write/reset-password.use-case';
import { setPasswordUseCase } from './core/use-cases/write/set-password.use-case';
import { updateMeUseCase } from './core/use-cases/write/update-me.use-case';
import { verifyEmailUseCase } from './core/use-cases/write/verify-email.use-case';
import type { ConfirmAvatarUploadDto, PresignAvatarUploadDto } from './dtos/avatar-upload.dto';
import type { ForgotPasswordDto } from './dtos/forgot-password.dto';
import type { LoginDto } from './dtos/login.dto';
import type { RegisterDto } from './dtos/register.dto';
import type { RequestEmailChangeDto } from './dtos/request-email-change.dto';
import type { ResetPasswordDto } from './dtos/reset-password.dto';
import type { SetPasswordDto } from './dtos/set-password.dto';
import type { UpdateProfileDto } from './dtos/update-profile.dto';
import type { JwtPayload } from './types';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly frontendUrl: string;
  private readonly oauthSecret: string;
  private readonly githubConfig: ReturnType<typeof readGitHubOAuthConfig>;

  constructor(
    private readonly repository: AuthRepository,
    private readonly jwtService: JwtService,
    private readonly storage: StorageService,
    private readonly mail: MailService,
    config: ConfigService,
  ) {
    this.frontendUrl = readFrontendUrl(config);
    this.oauthSecret = readOAuthSecret(config);
    this.githubConfig = readGitHubOAuthConfig(config);
  }

  private readonly signToken = (payload: JwtPayload): string => this.jwtService.sign(payload);

  private readonly resolveAvatarUrl = (key: string | null): Promise<string | null> =>
    key ? this.storage.createPresignedGetUrl(key) : Promise.resolve(null);

  private readonly logDeleteFailure = (key: string, error: unknown): void => {
    this.logger.warn(`Failed to delete object ${key}`, error);
  };

  register(dto: RegisterDto, locale: Locale): Promise<AuthResponse> {
    return registerUseCase(
      {
        repository: this.repository,
        hashPassword,
        signToken: this.signToken,
        resolveAvatarUrl: this.resolveAvatarUrl,
        sendMail: (message) => this.mail.send(message),
        frontendUrl: this.frontendUrl,
        logMailFailure: (message, error) =>
          this.logger.error(message, error instanceof Error ? error.stack : error),
      },
      dto,
      locale,
    );
  }

  verifyEmail(token: string): Promise<AuthUser> {
    return verifyEmailUseCase(
      {
        repository: this.repository,
        resolveAvatarUrl: this.resolveAvatarUrl,
      },
      token,
    );
  }

  resendVerificationEmail(userId: string, locale: Locale): Promise<void> {
    return resendVerificationEmailUseCase(
      {
        repository: this.repository,
        sendMail: (message) => this.mail.send(message),
        frontendUrl: this.frontendUrl,
      },
      userId,
      locale,
    );
  }

  async isEmailVerified(userId: string): Promise<boolean> {
    const user = await this.repository.findById(userId);
    return user !== null && user.emailVerifiedAt !== null;
  }

  login(dto: LoginDto): Promise<AuthResponse> {
    return loginUseCase(
      {
        repository: this.repository,
        verifyPassword,
        signToken: this.signToken,
        resolveAvatarUrl: this.resolveAvatarUrl,
      },
      dto,
    );
  }

  startGitHubOAuth() {
    return oauthGitHubStartUseCase({
      oauthSecret: this.oauthSecret,
      github: this.githubConfig,
    });
  }

  handleGitHubCallback(input: OAuthGitHubCallbackInput): Promise<OAuthGitHubCallbackResult> {
    return oauthGitHubCallbackUseCase(
      {
        oauthSecret: this.oauthSecret,
        github: this.githubConfig,
        repository: this.repository,
        storage: this.storage,
        signToken: this.signToken,
        sendMail: (message) => this.mail.send(message),
        frontendUrl: this.frontendUrl,
        logError: (message, error) =>
          this.logger.error(message, error instanceof Error ? error.stack : error),
      },
      input,
    );
  }

  oauthSuccessRedirectUrl(accessToken: string): string {
    return `${this.frontendUrl}/auth/callback#token=${accessToken}`;
  }

  oauthFailureRedirectUrl(): string {
    return `${this.frontendUrl}/login?error=oauth_failed`;
  }

  getMe(userId: string): Promise<AuthUser> {
    return getMeUseCase(
      { repository: this.repository, resolveAvatarUrl: this.resolveAvatarUrl },
      userId,
    );
  }

  updateMe(userId: string, dto: UpdateProfileDto): Promise<AuthUser> {
    return updateMeUseCase(
      {
        repository: this.repository,
        resolveAvatarUrl: this.resolveAvatarUrl,
        storage: this.storage,
        logDeleteFailure: this.logDeleteFailure,
      },
      userId,
      dto,
    );
  }

  requestEmailChange(userId: string, dto: RequestEmailChangeDto, locale: Locale): Promise<void> {
    return requestEmailChangeUseCase(
      {
        repository: this.repository,
        verifyPassword,
        sendMail: (message) => this.mail.send(message),
        frontendUrl: this.frontendUrl,
      },
      {
        userId,
        newEmail: dto.newEmail,
        currentPassword: dto.currentPassword,
        locale,
      },
    );
  }

  confirmEmailChange(token: string): Promise<AuthUser> {
    return confirmEmailChangeUseCase(
      {
        repository: this.repository,
        resolveAvatarUrl: this.resolveAvatarUrl,
      },
      token,
    );
  }

  forgotPassword(dto: ForgotPasswordDto, locale: Locale): Promise<void> {
    return forgotPasswordUseCase(
      {
        repository: this.repository,
        sendMail: (message) => this.mail.send(message),
        frontendUrl: this.frontendUrl,
      },
      { email: dto.email, locale },
    );
  }

  resetPassword(dto: ResetPasswordDto): Promise<void> {
    return resetPasswordUseCase(
      {
        repository: this.repository,
        hashPassword,
      },
      dto,
    );
  }

  setPassword(userId: string, dto: SetPasswordDto): Promise<AuthUser> {
    return setPasswordUseCase(
      {
        repository: this.repository,
        verifyPassword,
        hashPassword,
        resolveAvatarUrl: this.resolveAvatarUrl,
      },
      {
        userId,
        currentPassword: dto.currentPassword,
        newPassword: dto.newPassword,
      },
    );
  }

  presignAvatarUpload(
    userId: string,
    dto: PresignAvatarUploadDto,
  ): Promise<PresignAvatarUploadResponse> {
    return presignAvatarUploadUseCase({ storage: this.storage }, userId, dto);
  }

  confirmAvatarUpload(userId: string, dto: ConfirmAvatarUploadDto): Promise<AuthUser> {
    return confirmAvatarUploadUseCase(
      {
        repository: this.repository,
        storage: this.storage,
        logDeleteFailure: this.logDeleteFailure,
      },
      userId,
      dto,
    );
  }

  async findUserIdByEmail(email: string): Promise<string | null> {
    const user = await this.repository.findByEmail(email.toLowerCase());
    return user?.id ?? null;
  }

  async findRoleById(userId: string): Promise<'ADMIN' | 'USER' | null> {
    const user = await this.repository.findById(userId);
    return user?.role ?? null;
  }

  async findPlanById(userId: string): Promise<UserPlan | null> {
    const user = await this.repository.findById(userId);
    return user?.plan ?? null;
  }

  async findPlansByIds(userIds: string[]): Promise<Map<string, UserPlan>> {
    const rows = await this.repository.findPlansByIds(userIds);
    return new Map(rows.map((row) => [row.id, row.plan]));
  }
}
