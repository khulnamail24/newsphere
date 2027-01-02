import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Fetch ALL categories flat instead of `where: { parentId: null }` because
    // MongoDB documents seeded without an explicit `parentId: null` field are
    // skipped by Prisma's null filter.
    const allCategories = await prisma.category.findMany({
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: { news: true },
        },
      },
    });

    const idSet = new Set(allCategories.map((c) => c.id));
    const childrenByParent = new Map<string, typeof allCategories>();

    for (const cat of allCategories) {
      const pid = typeof cat.parentId === 'string' ? cat.parentId.trim() : '';
      if (pid && pid !== cat.id && idSet.has(pid)) {
        const list = childrenByParent.get(pid) || [];
        list.push(cat);
        childrenByParent.set(pid, list);
      }
    }

    const topLevel = allCategories
      .filter((cat) => {
        const pid = typeof cat.parentId === 'string' ? cat.parentId.trim() : '';
        return !pid || pid === cat.id || !idSet.has(pid);
      })
      .map((cat) => {
        const subs = (childrenByParent.get(cat.id) || []).sort((a, b) => {
          const orderDiff = (a.order ?? 0) - (b.order ?? 0);
          if (orderDiff !== 0) return orderDiff;
          return a.name.localeCompare(b.name);
        });
        return {
          ...cat,
          parentId: null,
          subCategories: subs,
        };
      });

    return NextResponse.json(topLevel, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('GET /api/categories error:', error);
    return NextResponse.json(
      { error: 'ক্যাটাগরি লোড করার সময় সমস্যা হয়েছে' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'SUB_EDITOR'].includes((session.user as any).role)) {
      return NextResponse.json({ error: 'অননুমোদিত অ্যাক্সেস' }, { status: 403 });
    }

    const { name, slug, parentId, order } = await req.json();

    if (!name || !slug) {
      return NextResponse.json(
        { error: 'ক্যাটাগরির নাম এবং স্লাগ আবশ্যক' },
        { status: 400 }
      );
    }

    // Verify unique slug
    const existing = await prisma.category.findUnique({
      where: { slug },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'এই স্লাগটি ইতিমধ্যে ব্যবহৃত হয়েছে' },
        { status: 400 }
      );
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug: slug.toLowerCase().replace(/\s+/g, '-'),
        parentId: parentId || null,
        order: order ? parseInt(order) : 0,
      },
    });

    return NextResponse.json(category);
  } catch (error) {
    return NextResponse.json(
      { error: 'ক্যাটাগরি তৈরি করার সময় সমস্যা হয়েছে' },
      { status: 500 }
    );
  }
}
