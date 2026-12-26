import fsp from 'fs/promises';
import path from 'path';
import zlib from 'zlib';
import { prisma } from '@/lib/prisma';

export interface BackupMeta {
  app: 'NEWSphere';
  formatVersion: 1;
  exportedAt: string;
  exportedBy: string;
  totalCollections: number;
  totalDocuments: number;
  counts: Record<string, number>;
}

export interface BackupExportData {
  meta: BackupMeta;
  collections: Record<string, unknown[]>;
}

export interface UploadFileEntry {
  absolutePath: string;
  archivePath: string;
  size: number;
  mtimeMs: number;
}

export interface BackupSummary {
  collections: Array<{ name: string; count: number }>;
  totalCollections: number;
  totalDocuments: number;
  uploads: {
    fileCount: number;
    totalBytes: number;
  };
  staticImages: {
    fileCount: number;
    totalBytes: number;
  };
  imageKitConfigured: boolean;
  generatedAt: string;
}

export type ZipEntry =
  | {
      name: string;
      content: Buffer;
      mtimeMs?: number;
      compress?: boolean;
    }
  | {
      name: string;
      filePath: string;
      size: number;
      mtimeMs?: number;
      compress?: boolean;
    };

export async function listNonSystemCollections(): Promise<string[]> {
  const names = new Set<string>();
  const raw = (await prisma.$runCommandRaw({
    listCollections: 1,
    nameOnly: true,
    cursor: { batchSize: 1000 },
  })) as {
    cursor?: {
      id?: unknown;
      firstBatch?: Array<{ name?: string }>;
    };
  };

  for (const item of raw?.cursor?.firstBatch ?? []) {
    if (item?.name && !item.name.startsWith('system.')) {
      names.add(item.name);
    }
  }

  return Array.from(names).sort((a, b) => a.localeCompare(b));
}

export async function exportAllMongoCollections(
  exportedBy?: string
): Promise<BackupExportData> {
  const collectionNames = await listNonSystemCollections();
  const collections: Record<string, unknown[]> = {};
  const counts: Record<string, number> = {};
  let totalDocuments = 0;

  for (const name of collectionNames) {
    const docs: unknown[] = [];
    // Use singleBatch + skip/limit pagination instead of getMore so Prisma's JSON
    // bridge never rounds 64-bit MongoDB cursor IDs past Number.MAX_SAFE_INTEGER.
    const pageSize = name === 'MediaLibrary' ? 5 : 25;
    let skip = 0;

    while (true) {
      const raw = (await prisma.$runCommandRaw({
        find: name,
        sort: { _id: 1 },
        skip,
        limit: pageSize,
        batchSize: pageSize,
        singleBatch: true,
      })) as {
        cursor?: {
          firstBatch?: unknown[];
        };
      };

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
  }

  return {
    meta: {
      app: 'NEWSphere',
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      exportedBy: exportedBy || 'admin',
      totalCollections: collectionNames.length,
      totalDocuments,
      counts,
    },
    collections,
  };
}

async function listDirectoryFiles(
  rootDir: string,
  archivePrefix: string
): Promise<UploadFileEntry[]> {
  const results: UploadFileEntry[] = [];

  async function walk(dir: string) {
    let entries;
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile()) {
        try {
          const stat = await fsp.stat(fullPath);
          const rel = path
            .relative(rootDir, fullPath)
            .split(path.sep)
            .join('/');
          results.push({
            absolutePath: fullPath,
            archivePath: `${archivePrefix}/${rel}`,
            size: stat.size,
            mtimeMs: stat.mtimeMs,
          });
        } catch {
          // Skip files that vanish or are unreadable mid-walk
        }
      }
    }
  }

  await walk(rootDir);
  return results.sort((a, b) => a.archivePath.localeCompare(b.archivePath));
}

export async function listUploadFiles(): Promise<UploadFileEntry[]> {
  return listDirectoryFiles(path.join(process.cwd(), 'public', 'uploads'), 'uploads');
}

export async function listStaticImageFiles(): Promise<UploadFileEntry[]> {
  return listDirectoryFiles(path.join(process.cwd(), 'public', 'images'), 'images');
}

export async function getBackupSummary(): Promise<BackupSummary> {
  const [collectionNames, uploadFiles, staticImageFiles] = await Promise.all([
    listNonSystemCollections(),
    listUploadFiles(),
    listStaticImageFiles(),
  ]);

  const collections = await Promise.all(
    collectionNames.map(async (name) => {
      try {
        const res = (await prisma.$runCommandRaw({
          count: name,
        })) as { n?: number };
        return {
          name,
          count: typeof res?.n === 'number' ? res.n : 0,
        };
      } catch {
        return { name, count: 0 };
      }
    })
  );

  const totalDocuments = collections.reduce((acc, c) => acc + c.count, 0);
  const uploadBytes = uploadFiles.reduce((acc, f) => acc + f.size, 0);
  const staticImageBytes = staticImageFiles.reduce((acc, f) => acc + f.size, 0);

  return {
    collections,
    totalCollections: collections.length,
    totalDocuments,
    uploads: {
      fileCount: uploadFiles.length,
      totalBytes: uploadBytes,
    },
    staticImages: {
      fileCount: staticImageFiles.length,
      totalBytes: staticImageBytes,
    },
    imageKitConfigured: Boolean(process.env.IMAGEKIT_PRIVATE_KEY),
    generatedAt: new Date().toISOString(),
  };
}

// IEEE 802.3 CRC-32 lookup table (compatible with all Node 20.x versions)
const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosDateTime(mtimeMs?: number): { dosTime: number; dosDate: number } {
  const date = new Date(mtimeMs ?? Date.now());
  const year = Math.max(1980, Math.min(2107, date.getFullYear()));
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);

  const dosTime = (hours << 11) | (minutes << 5) | seconds;
  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  return { dosTime: dosTime & 0xffff, dosDate: dosDate & 0xffff };
}

const COMPRESSIBLE_EXTS = new Set([
  '.json',
  '.txt',
  '.svg',
  '.md',
  '.html',
  '.htm',
  '.css',
  '.js',
  '.mjs',
  '.xml',
  '.csv',
]);

function shouldCompressEntry(name: string, explicit?: boolean): boolean {
  if (typeof explicit === 'boolean') return explicit;
  const ext = path.extname(name).toLowerCase();
  return COMPRESSIBLE_EXTS.has(ext);
}

export function createZipWebStream(entries: ZipEntry[]): ReadableStream<Uint8Array> {
  let cancelled = false;

  const emitZip = async (controller: ReadableStreamDefaultController<Uint8Array>) => {
    const centralDirParts: Buffer[] = [];
    let offset = 0;

    for (const entry of entries) {
      if (cancelled) return;

      const normalizedName = entry.name.replace(/\\/g, '/').replace(/^\/+/, '');
      const nameBuf = Buffer.from(normalizedName, 'utf8');
      const rawData =
        'content' in entry ? entry.content : await fsp.readFile(entry.filePath);

      const uncompressedSize = rawData.length;
      const fileCrc = crc32(rawData);
      const { dosTime, dosDate } = toDosDateTime(entry.mtimeMs);

      let method = 0; // STORE
      let payload = rawData;

      if (shouldCompressEntry(normalizedName, entry.compress) && rawData.length > 0) {
        const deflated = zlib.deflateRawSync(rawData, { level: 6 });
        if (deflated.length < rawData.length) {
          method = 8; // DEFLATE
          payload = deflated;
        }
      }

      const compressedSize = payload.length;

      // Local file header (30 bytes + filename)
      const localHeader = Buffer.alloc(30);
      localHeader.writeUInt32LE(0x04034b50, 0); // signature
      localHeader.writeUInt16LE(20, 4); // version needed to extract (2.0)
      localHeader.writeUInt16LE(0x0800, 6); // general purpose bit flag (UTF-8 filename)
      localHeader.writeUInt16LE(method, 8); // compression method
      localHeader.writeUInt16LE(dosTime, 10); // last mod file time
      localHeader.writeUInt16LE(dosDate, 12); // last mod file date
      localHeader.writeUInt32LE(fileCrc, 14); // crc-32
      localHeader.writeUInt32LE(compressedSize, 18); // compressed size
      localHeader.writeUInt32LE(uncompressedSize, 22); // uncompressed size
      localHeader.writeUInt16LE(nameBuf.length, 26); // file name length
      localHeader.writeUInt16LE(0, 28); // extra field length

      if (cancelled) return;
      controller.enqueue(new Uint8Array(localHeader));
      controller.enqueue(new Uint8Array(nameBuf));
      if (payload.length > 0) {
        controller.enqueue(new Uint8Array(payload));
      }

      // Central directory file header (46 bytes + filename)
      const centralHeader = Buffer.alloc(46);
      centralHeader.writeUInt32LE(0x02014b50, 0); // signature
      centralHeader.writeUInt16LE(20, 4); // version made by
      centralHeader.writeUInt16LE(20, 6); // version needed to extract
      centralHeader.writeUInt16LE(0x0800, 8); // general purpose bit flag (UTF-8 filename)
      centralHeader.writeUInt16LE(method, 10); // compression method
      centralHeader.writeUInt16LE(dosTime, 12); // last mod file time
      centralHeader.writeUInt16LE(dosDate, 14); // last mod file date
      centralHeader.writeUInt32LE(fileCrc, 16); // crc-32
      centralHeader.writeUInt32LE(compressedSize, 20); // compressed size
      centralHeader.writeUInt32LE(uncompressedSize, 24); // uncompressed size
      centralHeader.writeUInt16LE(nameBuf.length, 28); // file name length
      centralHeader.writeUInt16LE(0, 30); // extra field length
      centralHeader.writeUInt16LE(0, 32); // file comment length
      centralHeader.writeUInt16LE(0, 34); // disk number start
      centralHeader.writeUInt16LE(0, 36); // internal file attributes
      centralHeader.writeUInt32LE(0, 38); // external file attributes
      centralHeader.writeUInt32LE(offset, 42); // relative offset of local header

      centralDirParts.push(centralHeader, nameBuf);
      offset += localHeader.length + nameBuf.length + payload.length;
    }

    if (cancelled) return;

    const centralDirOffset = offset;
    let centralDirSize = 0;
    for (const part of centralDirParts) {
      centralDirSize += part.length;
      controller.enqueue(new Uint8Array(part));
    }

    // End of central directory record (22 bytes)
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0); // signature
    eocd.writeUInt16LE(0, 4); // number of this disk
    eocd.writeUInt16LE(0, 6); // disk where central directory starts
    eocd.writeUInt16LE(entries.length, 8); // total entries on this disk
    eocd.writeUInt16LE(entries.length, 10); // total entries in central directory
    eocd.writeUInt32LE(centralDirSize, 12); // size of central directory
    eocd.writeUInt32LE(centralDirOffset, 16); // offset of start of central directory
    eocd.writeUInt16LE(0, 20); // comment length

    controller.enqueue(new Uint8Array(eocd));
    controller.close();
  };

  return new ReadableStream<Uint8Array>({
    start(controller) {
      void emitZip(controller).catch((err) => {
        if (!cancelled) {
          controller.error(err);
        }
      });
    },
    cancel() {
      cancelled = true;
    },
  });
}

export function buildRestoreReadme(meta: BackupMeta): string {
  const countLines = Object.entries(meta.counts)
    .map(([name, count]) => `  - ${name}: ${count}`)
    .join('\n');

  return [
    '============================================================',
    'NEWSphere Backup Archive (.zip) — Restore Instructions',
    '============================================================',
    `Exported At       : ${meta.exportedAt}`,
    `Exported By       : ${meta.exportedBy}`,
    `Format Version    : ${meta.formatVersion}`,
    `Total Collections : ${meta.totalCollections}`,
    `Total Documents   : ${meta.totalDocuments}`,
    '',
    'Collection Counts:',
    countLines || '  (none)',
    '',
    'Archive Contents:',
    '  - database.json       : Full MongoDB collections dump (includes Base64/MediaLibrary images)',
    '  - uploads/            : Server-uploaded news photos (public/uploads/)',
    '  - images/             : Static site, logo, ad & gallery images (public/images/)',
    '  - README-RESTORE.txt  : This file',
    '',
    'NOTE (Security):',
    '  .env secrets and Nginx configs are intentionally NOT included in browser',
    '  downloads from the Admin Dashboard. Use scripts\\backup-from-vps.bat on your',
    '  Windows PC to take a complete VPS backup including .env and Nginx config.',
    '',
    '------------------------------------------------------------',
    'How to Restore (English):',
    '------------------------------------------------------------',
    '1. Extract this .zip file:',
    '     Windows: Right-click -> Extract All...',
    '     Linux  : unzip newsphere-full-backup-XXXX.zip',
    '',
    '2. Preview database restore (dry run, safe):',
    '     node scripts/restore-db.mjs database.json',
    '',
    '3. Actually restore database records (upsert by _id):',
    '     node scripts/restore-db.mjs database.json --confirm',
    '',
    '4. Restore uploaded media files (if uploads/ folder exists):',
    '     cp -r uploads/* /var/www/newsphere/public/uploads/',
    '',
    '5. Restore static images (if needed):',
    '     cp -r images/* /var/www/newsphere/public/images/',
    '',
    '------------------------------------------------------------',
    'রিস্টোর করার নিয়ম (বাংলা):',
    '------------------------------------------------------------',
    '১. .zip ফাইলটি আনজিপ করুন:',
    '     Windows: রাইট-ক্লিক -> Extract All...',
    '     Linux  : unzip newsphere-full-backup-XXXX.zip',
    '',
    '২. ডেটাবেস রিস্টোর করার আগে চেক করুন (ড্রাই-রান, কোনো ডেটা পরিবর্তন হবে না):',
    '     node scripts/restore-db.mjs database.json',
    '',
    '৩. ডেটাবেস রিস্টোর নিশ্চিত করুন:',
    '     node scripts/restore-db.mjs database.json --confirm',
    '',
    '৪. আপলোড করা ছবি থাকলে uploads/ ফোল্ডারটি কপি করুন:',
    '     cp -r uploads/* /var/www/newsphere/public/uploads/',
    '',
    '৫. স্ট্যাটিক ছবি ও লোগো রিস্টোর করতে চাইলে images/ ফোল্ডারটি কপি করুন:',
    '     cp -r images/* /var/www/newsphere/public/images/',
    '============================================================',
    '',
  ].join('\n');
}
