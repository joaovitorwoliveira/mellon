import { IsEmail } from 'class-validator';
import type { InviteMemberRequest } from '@mellon/shared';

export class InviteMemberDto implements InviteMemberRequest {
  @IsEmail()
  email!: string;
}
