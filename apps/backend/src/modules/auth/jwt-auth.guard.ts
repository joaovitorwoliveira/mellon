import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/** Rejects requests without a valid bearer JWT. */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
