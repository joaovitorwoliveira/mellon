import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type {
  AuthResponse,
  AuthUser,
  PresignAvatarUploadResponse,
} from '@mellon/shared';
import { StorageService } from '../../storage/storage.service';
import { AuthRepository } from './auth.repository';
import {
  hashPassword,
  verifyPassword,
} from './core/helpers/hash-password.helper';
import { getMeUseCase } from './core/use-cases/read/get-me.use-case';
import { confirmAvatarUploadUseCase } from './core/use-cases/write/confirm-avatar-upload.use-case';
import { loginUseCase } from './core/use-cases/write/login.use-case';
import { presignAvatarUploadUseCase } from './core/use-cases/write/presign-avatar-upload.use-case';
import { registerUseCase } from './core/use-cases/write/register.use-case';
import { updateMeUseCase } from './core/use-cases/write/update-me.use-case';
import type { ConfirmAvatarUploadDto } from './dtos/avatar-upload.dto';
import type { PresignAvatarUploadDto } from './dtos/avatar-upload.dto';
import type { LoginDto } from './dtos/login.dto';
import type { RegisterDto } from './dtos/register.dto';
import type { UpdateProfileDto } from './dtos/update-profile.dto';
import type { JwtPayload } from './types';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly repository: AuthRepository,
    private readonly jwtService: JwtService,
    private readonly storage: StorageService,
  ) {}

  private readonly signToken = (payload: JwtPayload): string =>
    this.jwtService.sign(payload);

  private readonly resolveAvatarUrl = (
    key: string | null,
  ): Promise<string | null> =>
    key ? this.storage.createPresignedGetUrl(key) : Promise.resolve(null);

  private readonly logDeleteFailure = (key: string, error: unknown): void => {
    this.logger.warn(`Failed to delete object ${key}`, error);
  };

  register(dto: RegisterDto): Promise<AuthResponse> {
    return registerUseCase(
      {
        repository: this.repository,
        hashPassword,
        signToken: this.signToken,
        resolveAvatarUrl: this.resolveAvatarUrl,
      },
      dto,
    );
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

  presignAvatarUpload(
    userId: string,
    dto: PresignAvatarUploadDto,
  ): Promise<PresignAvatarUploadResponse> {
    return presignAvatarUploadUseCase({ storage: this.storage }, userId, dto);
  }

  confirmAvatarUpload(
    userId: string,
    dto: ConfirmAvatarUploadDto,
  ): Promise<AuthUser> {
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
}
