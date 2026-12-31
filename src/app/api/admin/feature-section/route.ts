import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { revalidatePath } from 'next/cache';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { findNewsLight } from '@/lib/news-image';
import {
  DEFAULT_FEATURE_SECTION_CONFIG,
  FEATURE_SECTION_ID,
  parseFeatureSectionRecord,
  sanitizeFontSize,
  sanitizeGradient,
  sanitizeHexColor,
  sanitizeNewsIds,
  sanitizePosition,
  sanitizeSlug,
  sanitizeTextAlign,
  serializeFeatureSettings,
  type FeatureSectionConfig,
} from '@/lib/feature-section';
import { FEATURE_SLUGS } from '@/lib/feature-section-sync';

export const dynamic = 'force-dynamic';

const ALLOWED_ROLES = ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'SUB_EDITOR'];

function isAllowedRole(role?: string): boolean {
  return Boolean(role && ALLOWED_ROLES.includes(role));
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const role = (session.user as { role?: string } | undefined)?.role;
    if (!isAllowedRole(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const [record, categories, users, recentRaw] = await Promise.all([
      prisma.specialTopic.findUnique({ where: { id: FEATURE_SECTION_ID } }),
      prisma.category.findMany({
        orderBy: { order: 'asc' },
        select: { id: true, name: true, slug: true, parentId: true },
      }),
      prisma.user.findMany({ select: { id: true, name: true } }),
      findNewsLight({
        match: { status: 'PUBLISHED', title: { $ne: 'Auto Draft' } },
        sort: { publishedAt: -1 },
        limit: 120,
      }),
    ]);

    const config = parseFeatureSectionRecord(record);

    // Find the "ফিচার" category IDs (including any child categories)
    const featureCatIds = new Set<string>();
    let featureCategoryId: string | null = null;
    for (const c of categories) {
      const slug = String(c.slug || '').trim().toLowerCase();
      const name = String(c.name || '').trim().toLowerCase();
      if (FEATURE_SLUGS.has(slug) || name.includes('ফিচার') || name === 'feature') {
        featureCatIds.add(c.id);
        if (!featureCategoryId) featureCategoryId = c.id;
      }
    }
    for (const c of categories) {
      if (c.parentId && featureCatIds.has(c.parentId)) {
        featureCatIds.add(c.id);
      }
    }

    // Also find posts tagged with "ফিচার" (when user checked both e.g. বাংলাদেশ + ফিচার)
    const featureAliasList = Array.from(FEATURE_SLUGS);
    const featureTagRows = await prisma.newsTag.findMany({
      where: {
        tag: {
          OR: [
            { slug: { in: featureAliasList } },
            { name: { in: featureAliasList } },
          ],
        },
      },
      select: { newsId: true },
    });
    const featureTaggedIds = Array.from(new Set(featureTagRows.map((r) => r.newsId)));

    // Fetch all published posts belonging to the Feature category or tagged "ফিচার"
    let featureRaw: any[] = [];
    if (featureCatIds.size > 0 || featureTaggedIds.length > 0) {
      const orClauses: Record<string, unknown>[] = [];
      if (featureCatIds.size > 0) {
        const ids = Array.from(featureCatIds);
        orClauses.push({ categoryId: { $in: ids } });
        orClauses.push({ subCategoryId: { $in: ids } });
      }
      if (featureTaggedIds.length > 0) {
        orClauses.push({ _id: { $in: featureTaggedIds } });
      }
      featureRaw = await findNewsLight({
        match: {
          status: 'PUBLISHED',
          title: { $ne: 'Auto Draft' },
          $or: orClauses,
        },
        sort: { publishedAt: -1 },
        limit: 100,
      });
    }

    const loadedIds = new Set<string>([
      ...recentRaw.map((n: any) => n.id),
      ...featureRaw.map((n: any) => n.id),
    ]);
    const missingIds = config.newsIds.filter((id) => id && !loadedIds.has(id));

    let extraRaw: any[] = [];
    if (missingIds.length > 0) {
      extraRaw = await findNewsLight({
        match: { _id: { $in: missingIds }, status: 'PUBLISHED' },
      });
    }

    const categoryMap = new Map(categories.map((c) => [c.id, c]));
    const userMap = new Map(users.map((u) => [u.id, u]));

    const hydrate = (item: any) => ({
      id: item.id,
      title: item.title,
      slug: item.slug,
      featuredImage: item.featuredImage || null,
      publishedAt: item.publishedAt || null,
      createdAt: item.createdAt || null,
      categoryId: item.categoryId,
      subCategoryId: item.subCategoryId || null,
      category: categoryMap.get(item.categoryId) || {
        id: item.categoryId,
        name: 'সংবাদ',
        slug: 'bangladesh',
      },
      subCategory: item.subCategoryId
        ? categoryMap.get(item.subCategoryId) || null
        : null,
      author: userMap.get(item.authorId) || { name: 'NEWSphere ডেস্ক' },
    });

    const allById = new Map<string, ReturnType<typeof hydrate>>();
    for (const item of recentRaw) allById.set(item.id, hydrate(item));
    for (const item of featureRaw) allById.set(item.id, hydrate(item));
    for (const item of extraRaw) allById.set(item.id, hydrate(item));

    const featureCategoryPosts = featureRaw
      .map((item) => allById.get(item.id))
      .filter((n): n is ReturnType<typeof hydrate> => Boolean(n))
      .sort((a, b) => {
        const ta = new Date(a.publishedAt || a.createdAt || 0).getTime();
        const tb = new Date(b.publishedAt || b.createdAt || 0).getTime();
        return tb - ta;
      });

    // Respect saved order; if admin hasn't saved custom order yet, pre-fill with top 5 Feature category posts
    const selectedNews =
      config.newsIds.length > 0
        ? config.newsIds
            .map((id) => allById.get(id))
            .filter((n): n is ReturnType<typeof hydrate> => Boolean(n))
        : featureCategoryPosts.slice(0, 5);

    const poolNews = Array.from(allById.values()).sort((a, b) => {
      const ta = new Date(a.publishedAt || a.createdAt || 0).getTime();
      const tb = new Date(b.publishedAt || b.createdAt || 0).getTime();
      return tb - ta;
    });

    return NextResponse.json(
      {
        config,
        selectedNews,
        featureCategoryPosts,
        poolNews,
        categories,
        featureCategoryId,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Feature section GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load feature section settings.' },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const role = (session.user as { role?: string } | undefined)?.role;
    if (!isAllowedRole(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    const config: FeatureSectionConfig = {
      title:
        typeof body.title === 'string' && body.title.trim()
          ? body.title.trim().slice(0, 80)
          : DEFAULT_FEATURE_SECTION_CONFIG.title,
      subtitle:
        typeof body.subtitle === 'string' ? body.subtitle.trim().slice(0, 160) : '',
      isActive:
        typeof body.isActive === 'boolean'
          ? body.isActive
          : DEFAULT_FEATURE_SECTION_CONFIG.isActive,
      position: sanitizePosition(body.position),
      headerBgColor: sanitizeHexColor(
        body.headerBgColor,
        DEFAULT_FEATURE_SECTION_CONFIG.headerBgColor
      ),
      headerGradient: sanitizeGradient(body.headerGradient),
      headerTextColor: sanitizeHexColor(
        body.headerTextColor,
        DEFAULT_FEATURE_SECTION_CONFIG.headerTextColor
      ),
      headerFontSize: sanitizeFontSize(
        body.headerFontSize,
        DEFAULT_FEATURE_SECTION_CONFIG.headerFontSize
      ),
      headerTextAlign: sanitizeTextAlign(body.headerTextAlign),
      sectionBgColor: sanitizeHexColor(
        body.sectionBgColor,
        DEFAULT_FEATURE_SECTION_CONFIG.sectionBgColor
      ),
      borderColor: sanitizeHexColor(
        body.borderColor,
        DEFAULT_FEATURE_SECTION_CONFIG.borderColor
      ),
      linkSlug: sanitizeSlug(body.linkSlug),
      autoFillFromCategory:
        typeof body.autoFillFromCategory === 'boolean'
          ? body.autoFillFromCategory
          : DEFAULT_FEATURE_SECTION_CONFIG.autoFillFromCategory,
      showLeadExcerpt:
        typeof body.showLeadExcerpt === 'boolean'
          ? body.showLeadExcerpt
          : DEFAULT_FEATURE_SECTION_CONFIG.showLeadExcerpt,
      newsIds: sanitizeNewsIds(body.newsIds),
    };

    const settingsJson = serializeFeatureSettings(config);
    const newsIdsJson = JSON.stringify(config.newsIds);

    await prisma.specialTopic.upsert({
      where: { id: FEATURE_SECTION_ID },
      update: {
        title: config.title,
        bannerSubtitle: settingsJson,
        isActive: config.isActive,
        newsIds: newsIdsJson,
        order: 0,
      },
      create: {
        id: FEATURE_SECTION_ID,
        title: config.title,
        bannerSubtitle: settingsJson,
        isActive: config.isActive,
        newsIds: newsIdsJson,
        order: 0,
      },
    });

    revalidatePath('/', 'layout');
    revalidatePath('/');

    return NextResponse.json({ ok: true, config });
  } catch (error) {
    console.error('Feature section PUT error:', error);
    return NextResponse.json(
      { error: 'Failed to save feature section settings.' },
      { status: 500 }
    );
  }
}
