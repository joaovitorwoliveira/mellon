-- CreateEnum
CREATE TYPE "RepoConnectionStatus" AS ENUM ('ACTIVE', 'ERROR');

-- CreateTable
CREATE TABLE "RepoConnection" (
    "id" UUID NOT NULL,
    "workspaceId" UUID NOT NULL,
    "installationId" INTEGER NOT NULL,
    "accountLogin" TEXT NOT NULL,
    "repoFullName" TEXT NOT NULL,
    "branch" TEXT NOT NULL,
    "status" "RepoConnectionStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "RepoConnection_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RepoConnection_workspaceId_idx" ON "RepoConnection"("workspaceId");

-- CreateIndex
CREATE INDEX "RepoConnection_installationId_idx" ON "RepoConnection"("installationId");

-- CreateIndex
CREATE UNIQUE INDEX "RepoConnection_workspaceId_repoFullName_key" ON "RepoConnection"("workspaceId", "repoFullName");

-- AddForeignKey
ALTER TABLE "RepoConnection" ADD CONSTRAINT "RepoConnection_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
