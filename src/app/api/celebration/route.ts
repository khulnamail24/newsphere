import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

export const dynamic = 'force-dynamic';

const CELEBRATION_ID = 'site_launch_celebration';

async function readCelebrationEnabled(): Promise<boolean> {
  try {
    const record = await prisma.topNews.findUnique({
      where: { id: CELEBRATION_ID },
    });
    if (!record?.newsIds) return false;
    const parsed = JSON.parse(record.newsIds);
    return Boolean(parsed?.enabled);
  } catch {
    return false;
  }
}

export async function GET() {
  const enabled = await readCelebrationEnabled();
  return NextResponse.json(
    { enabled },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session || !['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(role)) {
      return NextResponse.json({ error: 'অননুমোদিত অ্যাক্সেস' }, { status: 403 });
    }

    const body = await req.json();
    const enabled = Boolean(body?.enabled);

    const existing = await prisma.topNews.findUnique({
      where: { id: CELEBRATION_ID },
    });

    if (existing) {
      await prisma.topNews.update({
        where: { id: CELEBRATION_ID },
        data: { newsIds: JSON.stringify({ enabled }) },
      });
    } else {
      await prisma.topNews.create({
        data: {
          id: CELEBRATION_ID,
          newsIds: JSON.stringify({ enabled }),
        },
      });
    }

    revalidatePath('/', 'layout');

    return NextResponse.json({ enabled });
  } catch (error) {
    console.error('[Celebration API] Update failed:', error);
    return NextResponse.json(
      { error: 'সেলিব্রেশন সেটিংস সংরক্ষণ করা যায়নি' },
      { status: 500 }
    );
  }
}
