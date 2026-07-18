DO $$
DECLARE
  rec RECORD;
  base_name TEXT;
  target_name TEXT;
  stem TEXT;
  ext TEXT;
  counter INT;
  candidate TEXT;
  sibling_names TEXT[];
  new_content JSONB;
  new_search_text TEXT;
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'FileType' AND e.enumlabel = 'TEXT'
  ) THEN
    RETURN;
  END IF;

  FOR rec IN
    SELECT f.id, f.name, f."folderId", f."workspaceId", f.content
    FROM "File" f
    WHERE f.type = 'TEXT'::"FileType"
    ORDER BY f."sortOrder", f."createdAt", f.id
  LOOP
    IF rec.name ~* '\.txt$' THEN
      base_name := regexp_replace(rec.name, '\.txt$', '.md', 'i');
    ELSE
      base_name := rec.name || '.md';
    END IF;

    SELECT coalesce(array_agg(lower(name)), ARRAY[]::TEXT[])
    INTO sibling_names
    FROM "File"
    WHERE "workspaceId" = rec."workspaceId"
      AND "folderId" IS NOT DISTINCT FROM rec."folderId"
      AND id <> rec.id;

    target_name := base_name;
    IF lower(target_name) = ANY(sibling_names) THEN
      stem := left(base_name, length(base_name) - 3);
      ext := '.md';
      counter := 1;
      LOOP
        candidate := stem || ' (' || counter || ')' || ext;
        EXIT WHEN NOT (lower(candidate) = ANY(sibling_names));
        counter := counter + 1;
      END LOOP;
      target_name := candidate;
      RAISE NOTICE 'TEXT migration collision rename: % -> % (file id %)', rec.name, target_name, rec.id;
    END IF;

    new_content := jsonb_build_object('markdown', coalesce(rec.content->>'text', ''));
    new_search_text := coalesce(rec.content->>'text', '');

    UPDATE "File"
    SET
      name = target_name,
      type = 'MARKDOWN'::"FileType",
      content = new_content,
      "searchText" = new_search_text
    WHERE id = rec.id;
  END LOOP;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'FileType' AND e.enumlabel = 'TEXT'
  ) THEN
    CREATE TYPE "FileType_new" AS ENUM ('MARKDOWN', 'CANVAS', 'NOTE');
    ALTER TABLE "File" ALTER COLUMN "type" TYPE "FileType_new" USING ("type"::text::"FileType_new");
    DROP TYPE "FileType";
    ALTER TYPE "FileType_new" RENAME TO "FileType";
  END IF;
END $$;
