ALTER TABLE "AssistantSession" ADD COLUMN "mentionedFileIds" UUID[] DEFAULT ARRAY[]::UUID[] NOT NULL;
