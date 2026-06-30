import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type {
  AuthResponse,
  AuthUser,
  PresignAvatarUploadResponse,
} from '@mellon/shared';
import { AuthService } from './auth.service';
import {
  ConfirmAvatarUploadDto,
  PresignAvatarUploadDto,
} from './dtos/avatar-upload.dto';
import { CurrentUser } from './current-user.decorator';
import { LoginDto } from './dtos/login.dto';
import { RegisterDto } from './dtos/register.dto';
import { UpdateProfileDto } from './dtos/update-profile.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import type { AuthenticatedUser } from './types';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto): Promise<AuthResponse> {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto): Promise<AuthResponse> {
    return this.authService.login(dto);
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
