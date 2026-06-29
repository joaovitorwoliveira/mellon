import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthResponse, AuthUser } from '@mellon/shared';
import { AuthRepository } from './auth.repository';
import {
  hashPassword,
  verifyPassword,
} from './core/helpers/hash-password.helper';
import { getMeUseCase } from './core/use-cases/read/get-me.use-case';
import { loginUseCase } from './core/use-cases/write/login.use-case';
import { registerUseCase } from './core/use-cases/write/register.use-case';
import type { LoginDto } from './dtos/login.dto';
import type { RegisterDto } from './dtos/register.dto';
import type { JwtPayload } from './types';

/** Declares the module's methods; each delegates its logic to a use-case,
 * passing the repository and helpers as explicit dependencies. */
@Injectable()
export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly jwtService: JwtService,
  ) {}

  private readonly signToken = (payload: JwtPayload): string =>
    this.jwtService.sign(payload);

  register(dto: RegisterDto): Promise<AuthResponse> {
    return registerUseCase(
      { repository: this.repository, hashPassword, signToken: this.signToken },
      dto,
    );
  }

  login(dto: LoginDto): Promise<AuthResponse> {
    return loginUseCase(
      {
        repository: this.repository,
        verifyPassword,
        signToken: this.signToken,
      },
      dto,
    );
  }

  getMe(userId: string): Promise<AuthUser> {
    return getMeUseCase({ repository: this.repository }, userId);
  }
}
