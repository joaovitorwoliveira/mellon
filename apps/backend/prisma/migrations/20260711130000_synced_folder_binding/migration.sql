-- CreateEnum
CREATE TYPE "DivergenceKind" AS ENUM ('NONE', 'EDITED', 'ADDED', 'DELETED', 'BEHIND');

-- CreateTable
CREATE TABLE "SyncedFolderBinding" (
    "id" UUID NOT NULL,
    "repoConnectionId" UUID NOT NULL,
    "folderId" UUID NOT NULL,
    "repoPath" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "SyncedFolderBinding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SyncedFileState" (
    "id" UUID NOT NULL,
    "bindingId" UUID NOT NULL,
    "fileId" UUID NOT NULL,
    "repoPath" TEXT NOT NULL,
    "tipSha" TEXT NOT NULL,
    "divergence" "DivergenceKind" NOT NULL DEFAULT 'NONE',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "SyncedFileState_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SyncedFolderBinding_folderId_key" ON "SyncedFolderBinding"("folderId");

-- CreateIndex
CREATE INDEX "SyncedFolderBinding_repoConnectionId_idx" ON "SyncedFolderBinding"("repoConnectionId");

-- CreateIndex
CREATE UNIQUE INDEX "SyncedFileState_fileId_key" ON "SyncedFileState"("fileId");

-- CreateIndex
CREATE UNIQUE INDEX "SyncedFileState_bindingId_repoPath_key" ON "SyncedFileState"("bindingId", "repoPath");

-- AddForeignKey
ALTER TABLE "SyncedFolderBinding" ADD CONSTRAINT "SyncedFolderBinding_repoConnectionId_fkey" FOREIGN KEY ("repoConnectionId") REFERENCES "RepoConnection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SyncedFolderBinding" ADD CONSTRAINT "SyncedFolderBinding_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "Folder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SyncedFileState" ADD CONSTRAINT "SyncedFileState_bindingId_fkey" FOREIGN KEY ("bindingId") REFERENCES "SyncedFolderBinding"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SyncedFileState" ADD CONSTRAINT "SyncedFileState_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "File"("id") ON DELETE CASCADE ON UPDATE CASCADE;
