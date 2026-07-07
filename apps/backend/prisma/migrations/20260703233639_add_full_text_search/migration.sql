-- AlterTable
ALTER TABLE "File" ADD COLUMN "searchText" TEXT;

-- AlterTable: generated column, kept in sync by Postgres whenever searchText changes
ALTER TABLE "File" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (to_tsvector('english', coalesce("searchText", ''))) STORED;

-- CreateIndex
CREATE INDEX "File_searchVector_idx" ON "File" USING GIN ("searchVector");
