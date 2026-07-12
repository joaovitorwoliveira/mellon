-- CreateEnum
CREATE TYPE "WritebackPrStatus" AS ENUM ('OPEN', 'MERGED');

-- AlterTable
ALTER TABLE "SyncedFileState" ADD COLUMN     "writebackPrId" UUID,
ADD COLUMN     "writebackContentVersion" INTEGER;

-- CreateTable
CREATE TABLE "WritebackPr" (
    "id" UUID NOT NULL,
    "bindingId" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "headBranch" TEXT NOT NULL,
    "htmlUrl" TEXT NOT NULL,
    "baseSha" TEXT NOT NULL,
    "status" "WritebackPrStatus" NOT NULL DEFAULT 'OPEN',
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "WritebackPr_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WritebackPr_bindingId_number_key" ON "WritebackPr"("bindingId", "number");

-- CreateIndex
CREATE INDEX "WritebackPr_status_idx" ON "WritebackPr"("status");

-- AddForeignKey
ALTER TABLE "SyncedFileState" ADD CONSTRAINT "SyncedFileState_writebackPrId_fkey" FOREIGN KEY ("writebackPrId") REFERENCES "WritebackPr"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WritebackPr" ADD CONSTRAINT "WritebackPr_bindingId_fkey" FOREIGN KEY ("bindingId") REFERENCES "SyncedFolderBinding"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WritebackPr" ADD CONSTRAINT "WritebackPr_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
