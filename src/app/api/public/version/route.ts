import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { unstable_cache } from 'next/cache';
import fs from 'fs';
import path from 'path';

// Stable server build identifier: changes whenever a new `next build` / redeploy runs
let cachedBuildId: string | null = null;
function getBuildId(): string {
  if (cachedBuildId) return cachedBuildId;
  try {
    const buildIdPath = path.join(process.cwd(), '.next', 'BUILD_ID');
    if (fs.existsSync(buildIdPath)) {
      cachedBuildId = fs.readFileSync(buildIdPath, 'utf8').trim();
      return cachedBuildId;
    }
  } catch {
    // ignore
  }
  cachedBuildId = String(Date.now());
  return cachedBuildId;
}

const getContentVersion = unstable_cache(
  async () => {
    const [latestNews, newsCount, latestTopic, latestPhoto] = await Promise.all([
      prisma.news.findFirst({
        where: { status: 'PUBLISHED' },
        orderBy: { updatedAt: 'desc' },
        select: { updatedAt: true },
      }),
      prisma.news.count({ where: { status: 'PUBLISHED' } }),
      prisma.specialTopic.findFirst({
        orderBy: { updatedAt: 'desc' },
        select: { updatedAt: true },
      }),
      prisma.galleryPhoto.findFirst({
        orderBy: { updatedAt: 'desc' },
        select: { updatedAt: true },
      }),
    ]);

    const newsTs = latestNews?.updatedAt ? new Date(latestNews.updatedAt).getTime() : 0;
    const topicTs = latestTopic?.updatedAt ? new Date(latestTopic.updatedAt).getTime() : 0;
    const photoTs = latestPhoto?.updatedAt ? new Date(latestPhoto.updatedAt).getTime() : 0;
    return `${Math.max(newsTs, topicTs, photoTs)}-${newsCount}`;
  },
  ['site-content-version'],
  { revalidate: 10, tags: ['site-version'] }
);

export async function GET() {
  try {
    const v = await getContentVersion();
    const b = getBuildId();
    return NextResponse.json(
      { v, b },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=20',
        },
      }
    );
  } catch {
    return NextResponse.json({ v: null, b: getBuildId() }, { status: 200 });
  }
}
