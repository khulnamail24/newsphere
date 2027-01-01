import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { DEFAULT_AUTHOR_TITLE } from '@/lib/reporter-helper';

export const dynamic = 'force-dynamic';

const SAVED_TITLES_ID = 'saved_author_titles';

interface SavedTitlesStore {
  custom: string[];
  hidden: string[];
}

function parseStore(raw?: string | null): SavedTitlesStore {
  if (!raw) return { custom: [], hidden: [] };
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return {
        custom: parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0),
        hidden: [],
      };
    }
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      return {
        custom: Array.isArray(obj.custom)
          ? obj.custom.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          : [],
        hidden: Array.isArray(obj.hidden)
          ? obj.hidden.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          : [],
      };
    }
  } catch {
    // ignore invalid JSON
  }
  return { custom: [], hidden: [] };
}

async function readStore(): Promise<SavedTitlesStore> {
  const rec = await prisma.specialTopic.findUnique({
    where: { id: SAVED_TITLES_ID },
  });
  return parseStore(rec?.newsIds);
}

async function writeStore(store: SavedTitlesStore) {
  await prisma.specialTopic.upsert({
    where: { id: SAVED_TITLES_ID },
    update: {
      title: 'Saved Author Titles',
      newsIds: JSON.stringify(store),
      isActive: false,
    },
    create: {
      id: SAVED_TITLES_ID,
      title: 'Saved Author Titles',
      newsIds: JSON.stringify(store),
      isActive: false,
      order: 0,
    },
  });
}

function mergeTitles(custom: string[], dbTitles: string[], hidden: string[]): string[] {
  const hiddenSet = new Set(hidden.map((h) => h.trim().toLowerCase()));
  const seen = new Set<string>();
  const out: string[] = [];

  const pushUnique = (raw: string, allowHidden = false) => {
    const clean = String(raw || '').trim();
    if (!clean || clean === 'null') return;
    const key = clean.toLowerCase();
    if (!allowHidden && hiddenSet.has(key)) return;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(clean);
  };

  // Always keep default title first
  pushUnique(DEFAULT_AUTHOR_TITLE, true);
  for (const t of custom) pushUnique(t);
  for (const t of dbTitles) pushUnique(t);

  return out;
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [store, aggRaw] = await Promise.all([
      readStore(),
      prisma.$runCommandRaw({
        aggregate: 'News',
        pipeline: [
          {
            $match: {
              authorTitle: { $type: 'string', $nin: ['', 'null'] },
            },
          },
          {
            $group: {
              _id: '$authorTitle',
              lastUsed: { $max: '$updatedAt' },
              count: { $sum: 1 },
            },
          },
          { $sort: { lastUsed: -1, count: -1 } },
          { $limit: 80 },
        ],
        cursor: { batchSize: 100 },
      }),
    ]);

    const batch = (aggRaw as { cursor?: { firstBatch?: Array<{ _id?: unknown }> } })?.cursor?.firstBatch || [];
    const dbTitles = batch
      .map((row) => (typeof row._id === 'string' ? row._id.trim() : ''))
      .filter(Boolean);

    const titles = mergeTitles(store.custom, dbTitles, store.hidden);

    return NextResponse.json(
      { titles },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Author titles GET error:', error);
    return NextResponse.json({ titles: [DEFAULT_AUTHOR_TITLE] }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as { title?: unknown };
    const clean = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
    if (!clean || clean === 'null') {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const store = await readStore();
    const key = clean.toLowerCase();
    const nextCustom = [
      clean,
      ...store.custom.filter((t) => t.trim().toLowerCase() !== key),
    ].slice(0, 100);
    const nextHidden = store.hidden.filter((h) => h.trim().toLowerCase() !== key);

    await writeStore({ custom: nextCustom, hidden: nextHidden });

    return NextResponse.json({ ok: true, title: clean });
  } catch (error) {
    console.error('Author titles POST error:', error);
    return NextResponse.json({ error: 'Failed to save author title' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as { title?: unknown };
    const clean = typeof body.title === 'string' ? body.title.trim() : '';
    if (!clean || clean === DEFAULT_AUTHOR_TITLE) {
      return NextResponse.json({ error: 'Cannot remove default title' }, { status: 400 });
    }

    const store = await readStore();
    const key = clean.toLowerCase();
    const nextCustom = store.custom.filter((t) => t.trim().toLowerCase() !== key);
    const nextHidden = store.hidden.some((h) => h.trim().toLowerCase() === key)
      ? store.hidden
      : [...store.hidden, clean];

    await writeStore({ custom: nextCustom, hidden: nextHidden });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Author titles DELETE error:', error);
    return NextResponse.json({ error: 'Failed to remove author title' }, { status: 500 });
  }
}
