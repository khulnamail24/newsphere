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

function getDefaultOutputPath() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
  return path.join(process.cwd(), 'backup', `newsphere-db-${stamp}.json.gz`);
}

async function listNonSystemCollections(prisma) {
  const names = new Set();
  const raw = await prisma.$runCommandRaw({
    listCollections: 1,
    nameOnly: true,
    cursor: { batchSize: 1000 },
  });

  for (const item of raw?.cursor?.firstBatch ?? []) {
    if (item?.name && !item.name.startsWith('system.')) {
      names.add(item.name);
    }
  }

  return Array.from(names).sort((a, b) => a.localeCompare(b));
}

async function main() {
  loadEnvIfNeeded();

  if (!process.env.DATABASE_URL) {
    console.error('Error: DATABASE_URL is not set and could not be read from .env');
    process.exit(1);
  }

  const outputPath = process.argv[2]
    ? path.resolve(process.argv[2])
    : getDefaultOutputPath();

  const prisma = new PrismaClient();
  try {
    console.error('[export-db] Connecting to MongoDB...');
    const collectionNames = await listNonSystemCollections(prisma);
    const collections = {};
    const counts = {};
    let totalDocuments = 0;

    for (const name of collectionNames) {
      const docs = [];
      // Use singleBatch + skip/limit pagination instead of getMore so Prisma's JSON
      // bridge never rounds 64-bit MongoDB cursor IDs past Number.MAX_SAFE_INTEGER.
      const pageSize = name === 'MediaLibrary' ? 5 : 25;
      let skip = 0;

      while (true) {
        const raw = await prisma.$runCommandRaw({
          find: name,
          sort: { _id: 1 },
          skip,
          limit: pageSize,
          batchSize: pageSize,
          singleBatch: true,
        });

        const batch = raw?.cursor?.firstBatch;
        if (!Array.isArray(batch) || batch.length === 0) {
          break;
        }

        docs.push(...batch);
        if (batch.length < pageSize) {
          break;
        }
        skip += batch.length;
      }

      collections[name] = docs;
      counts[name] = docs.length;
      totalDocuments += docs.length;
      console.error(`[export-db]   ${name}: ${docs.length} docs`);
    }

    const payload = {
      meta: {
        app: 'NEWSphere',
        formatVersion: 1,
        exportedAt: new Date().toISOString(),
        exportedBy: 'cli-export-db',
        totalCollections: collectionNames.length,
        totalDocuments,
        counts,
      },
      collections,
    };

    await fsp.mkdir(path.dirname(outputPath), { recursive: true });
    const jsonBuffer = Buffer.from(JSON.stringify(payload), 'utf8');

    if (outputPath.toLowerCase().endsWith('.gz')) {
      const gzBuffer = zlib.gzipSync(jsonBuffer, { level: 6 });
      await fsp.writeFile(outputPath, gzBuffer);
      console.error(
        `[export-db] Saved ${totalDocuments} docs (${collectionNames.length} collections) -> ${outputPath} (${(gzBuffer.length / 1024).toFixed(1)} KB gzipped)`
      );
    } else {
      await fsp.writeFile(outputPath, jsonBuffer);
      console.error(
        `[export-db] Saved ${totalDocuments} docs (${collectionNames.length} collections) -> ${outputPath} (${(jsonBuffer.length / 1024).toFixed(1)} KB)`
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('[export-db] FAILED:', err);
  process.exit(1);
});
