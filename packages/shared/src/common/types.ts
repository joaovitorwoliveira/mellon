export type Id = string;

export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export type UserRole = 'USER' | 'ADMIN';
export type UserPlan = 'FREE' | 'PAID';
export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'REVOKED';
