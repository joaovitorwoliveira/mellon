import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
} from '@aws-sdk/client-s3';

// Smoke test for the configured S3/R2 bucket: writes a 1x1 PNG, reads it back,
// lists the test prefix, then deletes it. Runs server-side, so it bypasses CORS
// (CORS only affects browser uploads). Useful to validate credentials before deploy.
//
// Usage: node scripts/s3-smoke-test.mjs [path-to-env-file]
// Defaults to apps/backend/.env.production.

const scriptDir = dirname(fileURLToPath(import.meta.url));
const envPath = process.argv[2]
  ? resolve(process.argv[2])
  : resolve(scriptDir, '..', '.env.production');

const TEST_PREFIX = 'test/';

// 1x1 transparent PNG.
const PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

function loadEnv(path) {
  const env = {};
  for (const raw of readFileSync(path, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
  return env;
}

function requireVar(env, key) {
  const value = env[key];
  if (!value) {
    throw new Error(`${key} is not set in ${envPath}`);
  }
  return value;
}

async function main() {
  const env = loadEnv(envPath);
  const bucket = requireVar(env, 'S3_BUCKET');
  const key = `${TEST_PREFIX}s3-smoke-${Date.now()}.png`;

  const s3 = new S3Client({
    endpoint: requireVar(env, 'S3_ENDPOINT'),
    region: env.S3_REGION || 'auto',
    credentials: {
      accessKeyId: requireVar(env, 'S3_ACCESS_KEY'),
      secretAccessKey: requireVar(env, 'S3_SECRET_KEY'),
    },
    forcePathStyle: env.S3_FORCE_PATH_STYLE === 'true',
  });

  console.log(`env=${envPath}`);
  console.log(`endpoint=${env.S3_ENDPOINT}`);
  console.log(`bucket=${bucket}  accessKey=${env.S3_ACCESS_KEY.slice(0, 6)}...\n`);

  console.log(`PUT    ${key}`);
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: PNG_BYTES,
      ContentType: 'image/png',
    }),
  );
  console.log('  ok write');

  console.log(`GET    ${key}`);
  const got = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  const body = Buffer.from(await got.Body.transformToByteArray());
  const match = body.equals(PNG_BYTES);
  console.log(
    `  ok read  bytes=${body.length}  contentType=${got.ContentType}  roundtripMatch=${match}`,
  );
  if (!match) {
    throw new Error('roundtrip mismatch: read bytes differ from written bytes');
  }

  console.log(`LIST   ${TEST_PREFIX}`);
  const list = await s3.send(
    new ListObjectsV2Command({ Bucket: bucket, Prefix: TEST_PREFIX }),
  );
  console.log(`  ${list.KeyCount ?? 0} object(s) under ${TEST_PREFIX}`);

  console.log(`DELETE ${key}`);
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  console.log('  ok delete');

  console.log('\nS3 read/write OK');
}

main().catch((err) => {
  console.error('\nS3 SMOKE TEST FAILED:');
  console.error(`  ${err.name}: ${err.message}`);
  if (err.$metadata) console.error(`  http=${err.$metadata.httpStatusCode}`);
  process.exit(1);
});
