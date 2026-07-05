-- AlterEnum
ALTER TYPE "VerificationTokenPurpose" ADD VALUE 'EMAIL_VERIFY';

-- Grandfather accounts created before email verification existed so they are
-- not locked out behind a verification email that was never sent.
UPDATE "User" SET "emailVerifiedAt" = now() WHERE "emailVerifiedAt" IS NULL;
