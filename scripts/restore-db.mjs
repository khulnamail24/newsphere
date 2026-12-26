import fs from 'fs';
import fsp from 'fs/promises';
import path from 'path';
import zlib from 'zlib';
import { PrismaClient } from '@prisma/client';

function loadEnvIfNeeded() {
  if (process.env.DATABASE_URL) return;
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function printUsage() {
  console.error('Usage: node scripts/restore-db.mjs <path-to-backup.json-or-.json.gz> [--confirm]');
  console.error('  Without --confirm, runs a safe dry-run preview without modifying MongoDB.');
}

async function main() {
  const args = process.argv.slice(2);
  const confirm = args.includes('--confirm');
  const inputArg = args.find((a) => !a.startsWith('--'));

  if (!inputArg) {
    printUsage();
    process.exit(1);
  }

  const inputPath = path.resolve(inputArg);
  if (!fs.existsSync(inputPath)) {
    console.error(`[restore-db] Error: File not found: ${inputPath}`);
    process.exit(1);
  }

  const rawBuf = await fsp.readFile(inputPath);
  const isGzip =
    inputPath.toLowerCase().endsWith('.gz') ||
    (rawBuf.length >= 2 && rawBuf[0] === 0x1f && rawBuf[1] === 0x8b);

  const jsonBuf = isGzip ? zlib.gunzipSync(rawBuf) : rawBuf;
  const data = JSON.parse(jsonBuf.toString('utf8'));

  if (!data || typeof data !== 'object' || !data.collections || typeof data.collections !== 'object') {
    console.error('[restore-db] Error: Invalid backup JSON format (missing "collections" object).');
    process.exit(1);
  }

  const collectionNames = Object.keys(data.collections);
  let totalDocs = 0;

  console.log('============================================================');
  console.log('NEWSphere Database Restore Preview');
  console.log('============================================================');
  if (data.meta) {
    console.log(`App               : ${data.meta.app || 'NEWSphere'}`);
    console.log(`Format Version    : ${data.meta.formatVersion ?? 'unknown'}`);
    console.log(`Exported At       : ${data.meta.exportedAt || 'unknown'}`);
    console.log(`Exported By       : ${data.meta.exportedBy || 'unknown'}`);
  }
  console.log(`Source File       : ${inputPath}`);
  console.log(`Mode              : ${confirm ? 'LIVE RESTORE (upsert by _id)' : 'DRY RUN (no changes will be made)'}`);
  console.log('------------------------------------------------------------');
  for (const name of collectionNames) {
    const docs = Array.isArray(data.collections[name]) ? data.collections[name] : [];
    totalDocs += docs.length;
    console.log(`  - ${name}: ${docs.length} documents`);
  }
  console.log('------------------------------------------------------------');
  console.log(`Total Collections : ${collectionNames.length}`);
  console.log(`Total Documents   : ${totalDocs}`);
  console.log('============================================================');

  if (!confirm) {
    console.log('\nDry run complete. No database records were modified.');
    console.log('To apply this restore, re-run with --confirm:');
    console.log(`  node scripts/restore-db.mjs "${inputArg}" --confirm`);
    return;
  }

  loadEnvIfNeeded();
  if (!process.env.DATABASE_URL) {
    console.error('[restore-db] Error: DATABASE_URL is not set and could not be read from .env');
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    let restoredTotal = 0;
    let skippedNoId = 0;

    for (const name of collectionNames) {
      const docs = Array.isArray(data.collections[name]) ? data.collections[name] : [];
      if (docs.length === 0) continue;

      let colRestored = 0;
      for (const doc of docs) {
        if (!doc || typeof doc !== 'object' || !('_id' in doc)) {
          skippedNoId += 1;
          continue;
        }

        // Update one document at a time so large Base64 docs never hit MongoDB's 16MB command limit
        await prisma.$runCommandRaw({
          update: name,
          updates: [
            {
              q: { _id: doc._id },
              u: doc,
              upsert: true,
            },
          ],
        });
        colRestored += 1;
        restoredTotal += 1;
      }
      console.log(`[restore-db] Restored ${name}: ${colRestored}/${docs.length}`);
    }

    console.log(`\n[restore-db] Complete! Upserted ${restoredTotal} documents across ${collectionNames.length} collections.`);
    if (skippedNoId > 0) {
      console.log(`[restore-db] Skipped ${skippedNoId} document(s) missing _id.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('[restore-db] FAILED:', err);
  process.exit(1);
});
