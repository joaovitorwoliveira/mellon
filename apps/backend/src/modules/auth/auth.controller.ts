import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';

import type { AuthResponse, AuthUser, Locale, PresignAvatarUploadResponse } from '@mellon/shared';

import { RequestLocale } from '../../common/decorators/request-locale.decorator';
import { AuthService } from './auth.service';
import {
  buildOAuthStateClearCookie,
  buildOAuthStateSetCookie,
  readOAuthStateCookie,
} from './core/helpers/oauth-cookie.helper';
import { CurrentUser } from './current-user.decorator';
import { ConfirmAvatarUploadDto, PresignAvatarUploadDto } from './dtos/avatar-upload.dto';
import { ConfirmEmailChangeDto } from './dtos/confirm-email-change.dto';
import { ForgotPasswordDto } from './dtos/forgot-password.dto';
import { LoginDto } from './dtos/login.dto';
import { RegisterDto } from './dtos/register.dto';
import { RequestEmailChangeDto } from './dtos/request-email-change.dto';
import { ResetPasswordDto } from './dtos/reset-password.dto';
import { SetPasswordDto } from './dtos/set-password.dto';
import { UpdateProfileDto } from './dtos/update-profile.dto';
import { VerifyEmailDto } from './dtos/verify-email.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import type { AuthenticatedUser } from './types';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  register(@Body() dto: RegisterDto, @RequestLocale() locale: Locale): Promise<AuthResponse> {
    return this.authService.register(dto, locale);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  login(@Body() dto: LoginDto): Promise<AuthResponse> {
    return this.authService.login(dto);
  }

  @Get('github')
  githubStart(@Res() res: Response): void {
    const { state, authorizeUrl } = this.authService.startGitHubOAuth();
    res.setHeader('Set-Cookie', buildOAuthStateSetCookie(state));
    res.redirect(302, authorizeUrl);
  }

  @Get('github/callback')
  async githubCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Req() req: Request,
    @Res() res: Response,
    @RequestLocale() locale: Locale,
  ): Promise<void> {
    const cookieState = readOAuthStateCookie(req.headers.cookie);
    const result = await this.authService.handleGitHubCallback({
      code,
      state,
      cookieState,
      locale,
    });
    res.setHeader('Set-Cookie', buildOAuthStateClearCookie());

    if (!result.ok) {
      res.redirect(302, this.authService.oauthFailureRedirectUrl());
      return;
    }

    res.redirect(302, this.authService.oauthSuccessRedirectUrl(result.accessToken));
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthenticatedUser): Promise<AuthUser> {
    return this.authService.getMe(user.userId);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
  ): Promise<AuthUser> {
    return this.authService.updateMe(user.userId, dto);
  }

  @Post('me/email-change')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  requestEmailChange(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RequestEmailChangeDto,
    @RequestLocale() locale: Locale,
  ): Promise<void> {
    return this.authService.requestEmailChange(user.userId, dto, locale);
  }

  @Post('email-change/confirm')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  confirmEmailChange(@Body() dto: ConfirmEmailChangeDto): Promise<AuthUser> {
    return this.authService.confirmEmailChange(dto.token);
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  verifyEmail(@Body() dto: VerifyEmailDto): Promise<AuthUser> {
    return this.authService.verifyEmail(dto.token);
  }

  @Post('verify-email/resend')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 3, ttl: 300_000 } })
  resendVerificationEmail(
    @CurrentUser() user: AuthenticatedUser,
    @RequestLocale() locale: Locale,
  ): Promise<void> {
    return this.authService.resendVerificationEmail(user.userId, locale);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  forgotPassword(@Body() dto: ForgotPasswordDto, @RequestLocale() locale: Locale): Promise<void> {
    return this.authService.forgotPassword(dto, locale);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  resetPassword(@Body() dto: ResetPasswordDto): Promise<void> {
    return this.authService.resetPassword(dto);
  }

  @Post('me/password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  setPassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SetPasswordDto,
  ): Promise<AuthUser> {
    return this.authService.setPassword(user.userId, dto);
  }

  @Post('me/avatar/presign')
  @UseGuards(JwtAuthGuard)
  presignAvatarUpload(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PresignAvatarUploadDto,
  ): Promise<PresignAvatarUploadResponse> {
    return this.authService.presignAvatarUpload(user.userId, dto);
  }

  @Post('me/avatar/confirm')
  @UseGuards(JwtAuthGuard)
  confirmAvatarUpload(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ConfirmAvatarUploadDto,
  ): Promise<AuthUser> {
    return this.authService.confirmAvatarUpload(user.userId, dto);
  }
}
