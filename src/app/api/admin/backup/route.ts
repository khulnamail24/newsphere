import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  buildRestoreReadme,
  createZipWebStream,
  exportAllMongoCollections,
  getBackupSummary,
  listStaticImageFiles,
  listUploadFiles,
  type ZipEntry,
} from '@/lib/backup-archive';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function getDhakaTimestamp(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());

  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }
  const hour = map.hour === '24' ? '00' : map.hour;
  return `${map.year}-${map.month}-${map.day}_${hour}-${map.minute}`;
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as { role?: string } | undefined)?.role || '';
    if (!['SUPER_ADMIN', 'ADMIN'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') || 'summary';
    const stamp = getDhakaTimestamp();
    const exportedBy = session.user?.email || role;

    if (type === 'summary') {
      const summary = await getBackupSummary();
      return NextResponse.json(summary, {
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    if (type === 'database') {
      const dump = await exportAllMongoCollections(exportedBy);
      const jsonBuffer = Buffer.from(JSON.stringify(dump), 'utf8');
      const readmeBuffer = Buffer.from(buildRestoreReadme(dump.meta), 'utf8');

      const entries: ZipEntry[] = [
        { name: 'database.json', content: jsonBuffer, compress: true },
        { name: 'README-RESTORE.txt', content: readmeBuffer, compress: true },
      ];

      const webStream = createZipWebStream(entries);
      return new Response(webStream, {
        status: 200,
        headers: {
          'Content-Type': 'application/zip',
          'Content-Disposition': `attachment; filename="newsphere-db-backup-${stamp}.zip"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    if (type === 'uploads') {
      const [uploadFiles, staticImageFiles] = await Promise.all([
        listUploadFiles(),
        listStaticImageFiles(),
      ]);
      const allMedia = [...uploadFiles, ...staticImageFiles];

      if (allMedia.length === 0) {
        return NextResponse.json(
          { error: 'No local media or image files found.' },
          { status: 404 }
        );
      }

      const entries: ZipEntry[] = allMedia.map((file) => ({
        name: file.archivePath,
        filePath: file.absolutePath,
        size: file.size,
        mtimeMs: file.mtimeMs,
      }));

      const webStream = createZipWebStream(entries);
      return new Response(webStream, {
        status: 200,
        headers: {
          'Content-Type': 'application/zip',
          'Content-Disposition': `attachment; filename="newsphere-media-backup-${stamp}.zip"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    if (type === 'full') {
      const [dump, uploadFiles, staticImageFiles] = await Promise.all([
        exportAllMongoCollections(exportedBy),
        listUploadFiles(),
        listStaticImageFiles(),
      ]);

      const dbBuffer = Buffer.from(JSON.stringify(dump), 'utf8');
      const readmeBuffer = Buffer.from(buildRestoreReadme(dump.meta), 'utf8');

      const entries: ZipEntry[] = [
        { name: 'database.json', content: dbBuffer, compress: true },
        { name: 'README-RESTORE.txt', content: readmeBuffer, compress: true },
        ...uploadFiles.map((file) => ({
          name: file.archivePath,
          filePath: file.absolutePath,
          size: file.size,
          mtimeMs: file.mtimeMs,
        })),
        ...staticImageFiles.map((file) => ({
          name: file.archivePath,
          filePath: file.absolutePath,
          size: file.size,
          mtimeMs: file.mtimeMs,
        })),
      ];

      const webStream = createZipWebStream(entries);
      return new Response(webStream, {
        status: 200,
        headers: {
          'Content-Type': 'application/zip',
          'Content-Disposition': `attachment; filename="newsphere-full-backup-${stamp}.zip"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    return NextResponse.json(
      { error: 'Invalid backup type. Use summary, database, uploads, or full.' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Admin backup API error:', error);
    return NextResponse.json(
      { error: 'Failed to generate backup archive.' },
      { status: 500 }
    );
  }
}
