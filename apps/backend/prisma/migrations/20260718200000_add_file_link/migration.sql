CREATE TABLE "FileLink" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "sourceFileId" UUID NOT NULL,
    "targetFileId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FileLink_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FileLink_sourceFileId_targetFileId_key" ON "FileLink"("sourceFileId", "targetFileId");

CREATE INDEX "FileLink_workspaceId_targetFileId_idx" ON "FileLink"("workspaceId", "targetFileId");

ALTER TABLE "FileLink" ADD CONSTRAINT "FileLink_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FileLink" ADD CONSTRAINT "FileLink_sourceFileId_fkey" FOREIGN KEY ("sourceFileId") REFERENCES "File"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FileLink" ADD CONSTRAINT "FileLink_targetFileId_fkey" FOREIGN KEY ("targetFileId") REFERENCES "File"("id") ON DELETE CASCADE ON UPDATE CASCADE;
