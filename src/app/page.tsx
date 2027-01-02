import { prisma } from '@/lib/prisma';
import { findNewsLight } from '@/lib/news-image';
import PublicHeader from '@/components/public-header';
import BreakingNewsTicker from '@/components/breaking-news';
import PublicFooter from '@/components/public-footer';
import SilentAutoRefresh from '@/components/silent-auto-refresh';
import LaunchCelebration from '@/components/launch-celebration';
import HomeHero from '@/components/home-hero';
import SidebarWidgets from '@/components/sidebar-widgets';
import CategoryBlock from '@/components/category-block';
import SpecialTopicSection from '@/components/special-topic-section';
import FeatureSection from '@/components/feature-section';
import { FEATURE_SECTION_ID, parseFeatureSectionRecord } from '@/lib/feature-section';
import OpinionWidget from '@/components/opinion-widget';
import AdBanner from '@/components/ad-banner';
import ZoomableAdImage from '@/components/zoomable-ad-image';
import VideoSection from '@/components/video-section';
import PhotoSection from '@/components/photo-section';
import Link from 'next/link';
import { Camera, Video, Play } from 'lucide-react';

export const revalidate = 300; // 5-min Vercel Edge ISR (instantly purged via revalidatePath('/', 'layout') on every admin change)

type HomeSnapshot = {
  allPublishedNews: any[];
  allDbCategories: any[];
  allUsers: any[];
  allSpecialTopics: any[];
  advertisements: any[];
  photos: any[];
  videos: any[];
};

const globalHomeCache = globalThis as unknown as { __newsphereHomeSnapshot?: HomeSnapshot };

async function queryWithRetry<T>(fn: () => Promise<T>): Promise<T> {
  const start = Date.now();
  try {
    return await fn();
  } catch (err) {
    // Only retry quick transient blips; don't double-wait after a full timeout
    if (Date.now() - start > 3000) throw err;
    await new Promise((r) => setTimeout(r, 250));
    return await fn();
  }
}

const parseNewsIds = (raw: any): string[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return raw.split(',').filter(Boolean);
    }
  }
  return [];
};

export default async function HomePage() {
  // Define categories to fetch for homepage blocks matching the exact Navbar categories
  const categorySlugs = [
    'bangladesh',       // 0: বাংলাদেশ
    'khulnanchal',      // 1: খুলনাঞ্চল
    'politics',         // 2: রাজনীতি
    'international',    // 3: আন্তর্জাতিক
    'economy',          // 4: অর্থনীতি
    'education',        // 5: শিক্ষা
    'sports',           // 6: খেলা
    'entertainment',    // 7: বিনোদন
    'motamot',          // 8: মতামত
    'literature',       // 9: সাহিত্য
  ];

  const slugAliases: Record<string, string[]> = {
    'bangladesh': ['bangladesh', 'national', 'desh', 'বাংলাদেশ', 'জাতীয়', 'জাতীয়'],
    'khulnanchal': [
      'khulna', 'khulnanchal', 'kushtia', 'kustia', 'chuadanga', 'jhenaidah', 'narail', 'bagerhat', 'magura', 'meherpur', 'jessore', 'satkhira', 'jessore-news',
      'খুলনাঞ্চল', 'খুলনা', 'কুষ্টিয়া', 'কুষ্টিয়া', 'চুয়াডাঙ্গা', 'চুয়াডাঙ্গা', 'ঝিনাইদহ', 'নড়াইল', 'নড়াইল', 'বাগেরহাট', 'মাগুরা', 'মেহেরপুর', 'যশোর', 'যশোর', 'সাতক্ষীরা',
    ],
    'politics': ['politics', 'rajniti', 'election', 'khulna-city-corporation-election-2023', '12th-national-parliament-election-2023', 'রাজনীতি'],
    'international': ['international', 'antorjatik', 'antarjatik', 'world', 'আন্তর্জাতিক'],
    'economy': ['economy', 'economic', 'orthoniti', 'business', 'অর্থনীতি'],
    'education': ['education', 'shikkha', 'শিক্ষা'],
    'sports': ['sports', 'khela', 'football-world-cup-2026', 'fifa-world-cup-2022', 'biswa-joyer-romanchokar-asor', 'খেলা'],
    'entertainment': ['entertainment', 'binodon', 'বিনোদন'],
    'motamot': ['mukto-bhabna', 'muktobhabna', 'free-thinking', 'motamot', 'opinion', 'মুক্ত ভাবনা', 'মুক্তভাবনা', 'মতামত'],
    'literature': ['literature', 'sahitto', 'sahitya', 'সাহিত্য'],
  };

  // Execute only 7 lightweight flat queries in parallel using allSettled (one failure never blanks the page)
  // findNewsLight projects Base64 images to /api/news-image/<id> INSIDE MongoDB (zero MB payload over wire!)
  const [
    newsRes,
    catsRes,
    usersRes,
    topicsRes,
    adsRes,
    photosRes,
    videosRes,
  ] = await Promise.allSettled([
    queryWithRetry(() =>
      findNewsLight({
        match: {
          status: 'PUBLISHED',
          title: { $ne: 'Auto Draft' },
        },
        sort: { publishedAt: -1 },
        limit: 250,
      })
    ),
    queryWithRetry(() =>
      prisma.category.findMany({
        select: { id: true, slug: true, name: true, parentId: true },
      })
    ),
    queryWithRetry(() =>
      prisma.user.findMany({
        select: { id: true, name: true, avatar: true },
      })
    ),
    queryWithRetry(() =>
      prisma.specialTopic.findMany({
        orderBy: [{ updatedAt: 'desc' }, { order: 'asc' }],
      })
    ),
    queryWithRetry(() =>
      prisma.advertisement.findMany({
        where: { status: 'ACTIVE' },
        orderBy: { createdAt: 'desc' },
      })
    ),
    queryWithRetry(() =>
      prisma.galleryPhoto.findMany({
        orderBy: { createdAt: 'desc' },
        take: 24,
      })
    ),
    queryWithRetry(() =>
      prisma.galleryVideo.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
      })
    ),
  ]);

  const prev = globalHomeCache.__newsphereHomeSnapshot;

  const rawNewsList = newsRes.status === 'fulfilled' ? newsRes.value : (prev?.allPublishedNews || []);
  const allDbCategories = catsRes.status === 'fulfilled' ? catsRes.value : (prev?.allDbCategories || []);
  const allUsers = usersRes.status === 'fulfilled' ? usersRes.value : (prev?.allUsers || []);
  const allSpecialTopics = topicsRes.status === 'fulfilled' ? topicsRes.value : (prev?.allSpecialTopics || []);
  const advertisements = adsRes.status === 'fulfilled' ? adsRes.value : (prev?.advertisements || []);
  const photos = photosRes.status === 'fulfilled' ? photosRes.value : (prev?.photos || []);
  const videos = videosRes.status === 'fulfilled' ? videosRes.value : (prev?.videos || []);

  // Update in-memory fallback snapshot whenever DB succeeded
  if (newsRes.status === 'fulfilled') {
    globalHomeCache.__newsphereHomeSnapshot = {
      allPublishedNews: rawNewsList,
      allDbCategories,
      allUsers,
      allSpecialTopics,
      advertisements,
      photos,
      videos,
    };
  }

  const categoryMap = new Map<string, { id: string; slug: string; name: string }>(
    allDbCategories.map((c: any) => [c.id, c])
  );
  const userMap = new Map<string, { id: string; name: string; avatar: string | null }>(
    allUsers.map((u: any) => [u.id, u])
  );

  const hydrateNews = (item: any) => ({
    ...item,
    category: categoryMap.get(item.categoryId) || { id: item.categoryId, name: 'বাংলাদেশ', slug: 'bangladesh' },
    subCategory: item.subCategoryId ? (categoryMap.get(item.subCategoryId) || null) : null,
    author: userMap.get(item.authorId) || { name: 'NEWSphere ডেস্ক', avatar: null },
  });

  const allHydratedNews = rawNewsList.map(hydrateNews);
  const newsWithImages = allHydratedNews;

  // Extract SpecialTopic configs from single fetched array
  const topNewsConfig = allSpecialTopics.find((t: any) => t.id === 'top_news_hero_order') || null;
  const featureSectionRecord = allSpecialTopics.find((t: any) => t.id === FEATURE_SECTION_ID) || null;
  const featureConfig = parseFeatureSectionRecord(featureSectionRecord);
  const categoryOrderConfigs = allSpecialTopics.filter((t: any) => String(t.id).startsWith('cat_order_'));
  const activeSpecialTopic: any =
    allSpecialTopics.find(
      (t: any) =>
        t.id !== 'top_news_hero_order' &&
        t.id !== 'custom_breaking_ticker' &&
        t.id !== 'saved_author_titles' &&
        t.id !== FEATURE_SECTION_ID &&
        !String(t.id).startsWith('cat_order_')
    ) || {
      title: 'গেজেট প্রতিবেদন',
      bannerSubtitle: 'বিস্তারিত দেখতে কভার খবরের যেকোনো একটিতে ক্লিক করুন',
      isActive: true,
      newsIds: JSON.stringify([]),
      order: 0,
    };

  const activeSpecialTopicIds = parseNewsIds(activeSpecialTopic?.newsIds);
  const topNewsIds = parseNewsIds(topNewsConfig?.newsIds);

  // Fetch any pinned Top News, Feature Section, or Special Topic IDs not already in the latest 250
  const loadedIdSet = new Set(allHydratedNews.map((n: any) => n.id));
  const missingIds = Array.from(
    new Set([...topNewsIds, ...featureConfig.newsIds, ...activeSpecialTopicIds])
  ).filter((id) => id && !loadedIdSet.has(id));
  let extraHydratedNews: any[] = [];
  if (missingIds.length > 0) {
    try {
      const extraRaw = await findNewsLight({
        match: { _id: { $in: missingIds }, status: 'PUBLISHED' },
      });
      extraHydratedNews = extraRaw.map(hydrateNews);
    } catch (err) {
      console.error('Error fetching extra pinned news:', err);
    }
  }

  const allNewsById = new Map<string, any>([
    ...allHydratedNews.map((n: any) => [n.id, n] as [string, any]),
    ...extraHydratedNews.map((n: any) => [n.id, n] as [string, any]),
  ]);

  const heroNewsFallback = newsWithImages.slice(0, 20);
  const latestNews = newsWithImages.slice(0, 20);
  const popularNews = [...newsWithImages]
    .sort((a: any, b: any) => (b.viewCount || 0) - (a.viewCount || 0))
    .slice(0, 10);

  const topCategorySlugs = new Set(['top-news', 'top_news', 'topnews']);
  const topCategoryNews = newsWithImages
    .filter(
      (n: any) =>
        topCategorySlugs.has(n.category?.slug) ||
        topCategorySlugs.has(n.subCategory?.slug) ||
        String(n.category?.name || '').includes('টপ নিউজ') ||
        String(n.subCategory?.name || '').includes('টপ নিউজ')
    )
    .slice(0, 30);

  const exclusiveSlugs = new Set(['gazette-exclusive', 'exclusive', 'gazetteexclusive']);
  const exclusiveNews = newsWithImages
    .filter(
      (n: any) =>
        exclusiveSlugs.has(n.category?.slug) ||
        exclusiveSlugs.has(n.subCategory?.slug) ||
        String(n.category?.name || '').includes('গেজেট এক্সক্লুসিভ') ||
        String(n.subCategory?.name || '').includes('গেজেট এক্সক্লুসিভ')
    )
    .slice(0, 30);

  const specialTopicBannerNewsFetched = activeSpecialTopicIds
    .map((id: string) => allNewsById.get(id))
    .filter(Boolean);

  // Build map from category slug -> saved manual order newsIds + updatedAt timestamp
  const catOrderBySlug = new Map<string, { ids: string[]; updatedAtMs: number }>();
  const catIdToSlug = new Map<string, string>(allDbCategories.map((c: any) => [c.id, c.slug]));
  for (const cfg of categoryOrderConfigs) {
    const catId = String(cfg.id).replace(/^cat_order_/, '');
    const slug = catIdToSlug.get(catId);
    const ids = parseNewsIds(cfg.newsIds);
    const updatedAtMs = cfg.updatedAt ? new Date(cfg.updatedAt).getTime() : 0;
    if (slug && ids.length > 0) {
      const existing = catOrderBySlug.get(slug);
      if (!existing || updatedAtMs >= existing.updatedAtMs) {
        catOrderBySlug.set(slug, { ids, updatedAtMs });
      }
    }
  }

  const categoryMeta = categorySlugs.map((slug) => {
    const aliases = new Set(slugAliases[slug] || [slug]);
    const matchingCatIds = new Set<string>();
    for (const c of allDbCategories) {
      if (aliases.has(c.slug) || aliases.has(c.name)) {
        matchingCatIds.add(c.id);
      }
    }
    // Include any child subcategories whose parent matches this homepage section
    for (const c of allDbCategories) {
      if (c.parentId && matchingCatIds.has(c.parentId)) {
        matchingCatIds.add(c.id);
      }
    }
    return { slug, aliases, matchingCatIds };
  });

  const resolveSavedCatConfig = (
    slug: string,
    aliases: Set<string>
  ): { ids: string[]; updatedAtMs: number } | null => {
    let best: { ids: string[]; updatedAtMs: number } | null = catOrderBySlug.get(slug) || null;
    for (const alias of Array.from(aliases)) {
      const alt = catOrderBySlug.get(alias);
      if (alt && (!best || alt.updatedAtMs > best.updatedAtMs)) {
        best = alt;
      }
    }
    return best;
  };

  const orderCategoryMatches = (
    matching: any[],
    savedCfg: { ids: string[]; updatedAtMs: number } | null
  ) => {
    if (!savedCfg || savedCfg.ids.length === 0) {
      return matching.slice(0, 5);
    }

    const savedIdSet = new Set(savedCfg.ids);
    const ordered: any[] = [];

    // 1. Place any newly published/created articles added AFTER the last manual reorder first
    if (savedCfg.updatedAtMs > 0) {
      for (const m of matching) {
        if (ordered.length >= 5) break;
        if (savedIdSet.has(m.id)) continue;
        const ts = Math.max(
          m.publishedAt ? new Date(m.publishedAt).getTime() : 0,
          m.createdAt ? new Date(m.createdAt).getTime() : 0
        );
        if (ts > savedCfg.updatedAtMs && !ordered.some((x: any) => x.id === m.id)) {
          ordered.push(m);
        }
      }
    }

    // 2. Follow with the manually ordered articles
    for (const id of savedCfg.ids) {
      if (ordered.length >= 5) break;
      const found = matching.find((m: any) => m.id === id);
      if (found && !ordered.some((x: any) => x.id === found.id)) {
        ordered.push(found);
      }
    }

    // 3. Fill any remaining slots with latest matching articles
    for (const m of matching) {
      if (ordered.length >= 5) break;
      if (!ordered.some((x: any) => x.id === m.id)) {
        ordered.push(m);
      }
    }
    return ordered.slice(0, 5);
  };

  const categoryMatchesRaw = categoryMeta.map(({ aliases, matchingCatIds }) =>
    newsWithImages.filter(
      (item: any) =>
        matchingCatIds.has(item.categoryId) ||
        (item.subCategoryId && matchingCatIds.has(item.subCategoryId)) ||
        (item.category?.slug && aliases.has(item.category.slug)) ||
        (item.subCategory?.slug && aliases.has(item.subCategory.slug)) ||
        (item.category?.name && aliases.has(item.category.name)) ||
        (item.subCategory?.name && aliases.has(item.subCategory.name))
    )
  );

  // If any homepage section has fewer than 5 items in the latest-250 window,
  // run a targeted per-category fallback query so quieter sections never starve.
  const sparseIndices = categoryMeta
    .map((meta, idx) => ({ idx, meta, count: categoryMatchesRaw[idx].length }))
    .filter(({ meta, count }) => count < 5 && meta.matchingCatIds.size > 0);

  if (sparseIndices.length > 0) {
    const fallbackResults = await Promise.allSettled(
      sparseIndices.map(({ meta }) => {
        const ids = Array.from(meta.matchingCatIds);
        return findNewsLight({
          match: {
            status: 'PUBLISHED',
            title: { $ne: 'Auto Draft' },
            $or: [{ categoryId: { $in: ids } }, { subCategoryId: { $in: ids } }],
          },
          sort: { publishedAt: -1 },
          limit: 10,
        });
      })
    );

    fallbackResults.forEach((res, i) => {
      if (res.status !== 'fulfilled') return;
      const targetIdx = sparseIndices[i].idx;
      const existingIds = new Set(categoryMatchesRaw[targetIdx].map((x: any) => x.id));
      for (const doc of res.value.map(hydrateNews)) {
        if (!existingIds.has(doc.id)) {
          categoryMatchesRaw[targetIdx].push(doc);
          existingIds.add(doc.id);
        }
      }
      categoryMatchesRaw[targetIdx].sort(
        (a: any, b: any) =>
          new Date(b.publishedAt || b.createdAt).getTime() -
          new Date(a.publishedAt || a.createdAt).getTime()
      );
    });
  }

  const initialCategoryResults = categoryMeta.map(({ slug, aliases }, idx) =>
    orderCategoryMatches(categoryMatchesRaw[idx], resolveSavedCatConfig(slug, aliases))
  );

  // 1. Determine Top News for Homepage (Position 1 = Lead News, Positions 2..10 = Grid News)
  // Strictly show ONLY the news selected as Top News in Admin Reorder when any are selected.
  const topNewsCandidates: any[] = [];

  if (topNewsIds.length > 0) {
    for (const id of topNewsIds) {
      if (topNewsCandidates.length >= 10) break;
      const found = allNewsById.get(id);
      if (found && !topNewsCandidates.some((n) => n.id === found.id)) {
        topNewsCandidates.push(found);
      }
    }
  } else {
    // Fallback only when admin hasn't selected any Top News at all
    for (const item of topCategoryNews) {
      if (topNewsCandidates.length >= 10) break;
      if (!topNewsCandidates.some((n) => n.id === item.id)) {
        topNewsCandidates.push(item);
      }
    }
    for (const item of heroNewsFallback) {
      if (topNewsCandidates.length >= 10) break;
      if (!topNewsCandidates.some((n) => n.id === item.id)) {
        topNewsCandidates.push(item);
      }
    }
  }

  const heroNews = topNewsCandidates.slice(0, 10);

  // Fetch body content ONLY for the single #1 Lead article (for the 6-line excerpt)
  if (heroNews.length > 0 && !heroNews[0].content) {
    try {
      const leadBody = await prisma.news.findUnique({
        where: { id: heroNews[0].id },
        select: { content: true },
      });
      if (leadBody?.content) {
        heroNews[0] = { ...heroNews[0], content: leadBody.content };
      }
    } catch {
      // Subtitle will be shown cleanly if content lookup fails
    }
  }


  // Helper to serialize Date objects for client components
  const serializeList = (list: any[]) => {
    return list.map((item) => ({
      ...item,
      publishedAt: item.publishedAt ? item.publishedAt.toISOString() : null,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    }));
  };

  // Category results helper: strictly show ONLY news belonging to each category (no cross-category duplicates)
  const getCategoryNews = (index: number) => {
    return (initialCategoryResults[index] || [])
      .filter((item: any) => item && item.id)
      .slice(0, 5);
  };

  const bangladeshNews = getCategoryNews(0);
  const khulnaNews = getCategoryNews(1);
  const politicsNews = getCategoryNews(2);
  const internationalNews = getCategoryNews(3);
  const economyNews = getCategoryNews(4);
  const educationNews = getCategoryNews(5);
  const sportsNews = getCategoryNews(6);
  const entertainmentNews = getCategoryNews(7);
  const motamotNews = getCategoryNews(8);
  const literatureNews = getCategoryNews(9);

  // Build Feature Section news list (up to 5: index 0 = Feature Lead, 1..4 = side 2x2 grid)
  const featureNews: any[] = [];
  for (const id of featureConfig.newsIds) {
    if (featureNews.length >= 5) break;
    const found = allNewsById.get(id);
    if (found && !featureNews.some((n) => n.id === found.id)) {
      featureNews.push(found);
    }
  }

  if (featureConfig.autoFillFromCategory && featureNews.length < 5) {
    const featureAliases = new Set(['feature', 'features', 'ফিচার']);
    const featureCatIds = new Set<string>();
    for (const c of allDbCategories) {
      if (featureAliases.has(c.slug) || featureAliases.has(c.name)) {
        featureCatIds.add(c.id);
      }
    }
    for (const c of allDbCategories) {
      if (c.parentId && featureCatIds.has(c.parentId)) {
        featureCatIds.add(c.id);
      }
    }

    const categoryMatches = newsWithImages.filter(
      (item: any) =>
        featureCatIds.has(item.categoryId) ||
        (item.subCategoryId && featureCatIds.has(item.subCategoryId)) ||
        (item.category?.slug && featureAliases.has(item.category.slug)) ||
        (item.subCategory?.slug && featureAliases.has(item.subCategory.slug)) ||
        (item.category?.name && featureAliases.has(item.category.name)) ||
        (item.subCategory?.name && featureAliases.has(item.subCategory.name))
    );

    for (const item of categoryMatches) {
      if (featureNews.length >= 5) break;
      if (!featureNews.some((n) => n.id === item.id)) {
        featureNews.push(item);
      }
    }

    // If still sparse, run one targeted fallback query covering Feature category + "ফিচার" tags
    if (featureNews.length < 5) {
      try {
        const featureTagRows = await prisma.newsTag.findMany({
          where: {
            tag: {
              OR: [
                { slug: { in: ['feature', 'features', 'ফিচার'] } },
                { name: { in: ['feature', 'features', 'ফিচার'] } },
              ],
            },
          },
          select: { newsId: true },
        });
        const featureTaggedIds = Array.from(new Set(featureTagRows.map((r) => r.newsId)));
        const orClauses: Record<string, any>[] = [];
        if (featureCatIds.size > 0) {
          const ids = Array.from(featureCatIds);
          orClauses.push({ categoryId: { $in: ids } });
          orClauses.push({ subCategoryId: { $in: ids } });
        }
        if (featureTaggedIds.length > 0) {
          orClauses.push({ _id: { $in: featureTaggedIds } });
        }
        if (orClauses.length > 0) {
          const extraFeatureRaw = await findNewsLight({
            match: {
              status: 'PUBLISHED',
              title: { $ne: 'Auto Draft' },
              $or: orClauses,
            },
            sort: { publishedAt: -1 },
            limit: 10,
          });
          for (const doc of extraFeatureRaw.map(hydrateNews)) {
            if (featureNews.length >= 5) break;
            if (!featureNews.some((n) => n.id === doc.id)) {
              featureNews.push(doc);
            }
          }
        }
      } catch {
        // Ignore transient fallback errors
      }
    }

    // Out-of-the-box preview: if admin hasn't pinned any Feature articles AND Feature category has none yet,
    // fill from latest published news so the section is visible right away.
    if (featureNews.length === 0 && featureConfig.newsIds.length === 0) {
      for (const item of heroNewsFallback) {
        if (featureNews.length >= 5) break;
        if (!featureNews.some((n) => n.id === item.id)) {
          featureNews.push(item);
        }
      }
    }
  }

  // Fetch body content ONLY for the #1 Feature Lead article if excerpt is enabled
  if (
    featureConfig.isActive &&
    featureConfig.showLeadExcerpt &&
    featureNews.length > 0 &&
    !featureNews[0].content
  ) {
    try {
      const featureLeadBody = await prisma.news.findUnique({
        where: { id: featureNews[0].id },
        select: { content: true },
      });
      if (featureLeadBody?.content) {
        featureNews[0] = { ...featureNews[0], content: featureLeadBody.content };
      }
    } catch {
      // Skip excerpt silently if content lookup fails
    }
  }

  const serializedFeatureNews = serializeList(featureNews);
  const renderFeatureAt = (pos: string) =>
    featureConfig.isActive && featureConfig.position === pos && serializedFeatureNews.length > 0 ? (
      <FeatureSection config={featureConfig} news={serializedFeatureNews as any} />
    ) : null;

  // Map special topic banner news maintaining admin ordering
  let specialTopicBannerNews: any[] = [];
  if (activeSpecialTopicIds.length > 0) {
    specialTopicBannerNews = activeSpecialTopicIds
      .map((id: string) => specialTopicBannerNewsFetched.find((n: any) => n.id === id))
      .filter(Boolean);
  }

  // Fallback: If special topic section is active but admin hasn't selected 5 news items, fill remaining slots from published news
  let finalSpecialTopicNews: any[] = [...specialTopicBannerNews];
  if (activeSpecialTopic?.isActive && finalSpecialTopicNews.length < 5) {
    const existingIds = new Set(finalSpecialTopicNews.map((n) => n.id));
    const fillNews = heroNewsFallback.filter((n) => !existingIds.has(n.id));
    finalSpecialTopicNews = [
      ...finalSpecialTopicNews,
      ...fillNews.slice(0, 5 - finalSpecialTopicNews.length),
    ];
  }

  // Active advertisements extraction helper
  const getAd = (pos: string) => {
    return advertisements.find((a) => a.position === pos) || null;
  };

  const topAd = getAd('top_banner');
  const sidebarAd = getAd('sidebar_banner');

  const getYoutubeId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  };

  return (
    <div className="flex flex-col min-h-screen bg-white font-sans">
      <LaunchCelebration />
      <SilentAutoRefresh intervalMs={10000} />
      <PublicHeader />
      <BreakingNewsTicker />

      {/* Main Container ultra-wide desktop friendly max-w-[1520px] */}
      <main className="flex-grow w-full max-w-[1520px] mx-auto px-2.5 sm:px-6 lg:px-8 pt-3.5 pb-8 space-y-4 sm:space-y-5">
        {/* Top Ad slot (hidden when no active top_banner ad is set) */}
        <AdBanner ad={topAd} fallbackText="বিজ্ঞাপন ব্যানার" hideIfEmpty={true} className="h-20 sm:h-24" />

        {/* Optional Feature Section: Full Width Directly Below Breaking News */}
        {renderFeatureAt('below_breaking')}

        {/* Main 2-Column Grid (Left Main Content 9 Cols + Right Sidebar 3 Cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          {/* Left Column (9 Cols on LG): Hero + Category Blocks + Media Galleries */}
          <div className="lg:col-span-9 space-y-6">
            {/* 2. Main Lead Hero Section */}
            <HomeHero news={heroNews as any} />

            {/* Optional Feature Section: After Hero */}
            {renderFeatureAt('after_hero')}

            {/* Ad slot: After Hero (Neo Tech Computer default banner, overridable from Admin Ads) */}
            {getAd('home_after_hero') || getAd('home_before_bangladesh_khulna') ? (
              <AdBanner
                ad={getAd('home_after_hero') || getAd('home_before_bangladesh_khulna')}
                fallbackText="বিজ্ঞাপন স্পেস"
                hideIfEmpty={false}
                className="h-20 sm:h-24"
              />
            ) : (
              <ZoomableAdImage
                src="/images/neotech_banner.png?v=3"
                alt="Neo Tech Computer বিজ্ঞাপন"
                wrapperClassName="w-full overflow-hidden rounded-none border border-slate-200/80 bg-white"
                imgClassName="w-full h-[48px] sm:h-[78px] md:h-[98px] lg:h-[122px] object-fill block"
              />
            )}

            {/* 4. Category Pair 1: বাংলাদেশ & খুলনাঞ্চল */}
            {(bangladeshNews.length > 0 || khulnaNews.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <CategoryBlock title="বাংলাদেশ" slug="bangladesh" news={bangladeshNews as any} mobileLayout="grid" />
                <CategoryBlock title="খুলনাঞ্চল" slug="khulnanchal" news={khulnaNews as any} mobileLayout="list" />
              </div>
            )}

            {/* Optional Feature Section: After Bangladesh & Khulnanchal */}
            {renderFeatureAt('after_bangladesh_khulna')}

            {/* Middle Ad slot (Kakon Printing default banner, overridable from Admin Ads) */}
            {getAd('middle_banner') || getAd('home_before_politics_economy') ? (
              <AdBanner
                ad={getAd('middle_banner') || getAd('home_before_politics_economy')}
                fallbackText="বিজ্ঞাপন স্পেস"
                hideIfEmpty={false}
                className="h-20 sm:h-24"
              />
            ) : (
              <ZoomableAdImage
                src="/images/kakon_printing_banner.jpg?v=3"
                alt="কাকন প্রিন্টিং এন্ড পাবলিকেশনস্ বিজ্ঞাপন"
                wrapperClassName="w-full overflow-hidden rounded-none border border-slate-200/80 bg-white"
                imgClassName="w-full h-[48px] sm:h-[78px] md:h-[98px] lg:h-[122px] object-fill block"
              />
            )}

            {/* 5. Category Pair 2: মতামত & আন্তর্জাতিক */}
            {(motamotNews.length > 0 || internationalNews.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <CategoryBlock title="মতামত" slug="motamot" news={motamotNews as any} mobileLayout="grid" />
                <CategoryBlock title="আন্তর্জাতিক" slug="international" news={internationalNews as any} mobileLayout="list" />
              </div>
            )}

            {/* Ad slot: Before Economy & Education (Car Hunt default banner, overridable from Admin Ads) */}
            {getAd('home_before_education_islam') ? (
              <AdBanner
                ad={getAd('home_before_education_islam')}
                fallbackText="বিজ্ঞাপন স্পেস"
                hideIfEmpty={false}
                className="h-20 sm:h-24"
              />
            ) : (
              <ZoomableAdImage
                src="/images/car_hunt_banner.jpg?v=3"
                alt="Car Hunt Showroom বিজ্ঞাপন"
                wrapperClassName="w-full overflow-hidden rounded-none border border-slate-200/80 bg-white"
                imgClassName="w-full h-[48px] sm:h-[78px] md:h-[98px] lg:h-[122px] object-fill block"
              />
            )}

            {/* 6. Category Pair 3: অর্থনীতি & শিক্ষা */}
            {(economyNews.length > 0 || educationNews.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <CategoryBlock title="অর্থনীতি" slug="economy" news={economyNews as any} mobileLayout="grid" />
                <CategoryBlock title="শিক্ষা" slug="education" news={educationNews as any} mobileLayout="list" />
              </div>
            )}

            {/* Optional Feature Section: After Economy & Education */}
            {renderFeatureAt('after_economy_education')}

            {/* Ad slot: Before Sports */}
            <AdBanner ad={getAd('home_before_sports')} className="h-20 sm:h-24" />

            {/* 7. Sports Section (খেলা) */}
            <CategoryBlock
              title="খেলা"
              slug="sports"
              news={sportsNews as any}
              variant="sports"
              mobileLayout="grid"
              excerptLines={2}
            />

            {/* Ad slot: Before Entertainment */}
            <AdBanner ad={getAd('home_before_entertainment')} className="h-20 sm:h-24" />

            {/* 8. Entertainment Section (বিনোদন) */}
            <CategoryBlock
              title="বিনোদন"
              slug="entertainment"
              news={entertainmentNews as any}
              variant="sports"
              mobileLayout="list"
              excerptLines={2}
            />

            {/* Ad slot: Before Opinion */}
            <AdBanner ad={getAd('home_before_mukto_bhabna')} className="h-20 sm:h-24" />

            {/* 9. Politics Section (রাজনীতি) */}
            <CategoryBlock
              title="রাজনীতি"
              slug="politics"
              news={politicsNews as any}
              variant="sports"
              mobileLayout="grid"
              excerptLines={2}
            />

            {/* Ad slot: Before Literature */}
            <AdBanner ad={getAd('home_before_literature')} className="h-20 sm:h-24" />

            {/* 10. Literature Section (সাহিত্য) */}
            <CategoryBlock
              title="সাহিত্য"
              slug="literature"
              news={literatureNews as any}
              variant="sports"
              mobileLayout="list"
              excerptLines={2}
            />

            {/* Ad slot: Before Photo Section */}
            <AdBanner ad={getAd('home_before_photo_gallery')} className="h-20 sm:h-24" />

            {/* Optional Feature Section: Before Photo Gallery */}
            {renderFeatureAt('before_photo_gallery')}

            {/* 11. Photo Section (ছবি) */}
            <PhotoSection photos={serializeList(photos)} newsWithPhotos={serializeList(latestNews)} />
          </div>

          {/* Right Column (3 Cols on LG): Full Sidebar Widgets */}
          <div className="lg:col-span-3">
            <SidebarWidgets
              latestNews={serializeList(latestNews)}
              popularNews={serializeList(popularNews)}
              exclusiveNews={serializeList(exclusiveNews)}
              sidebarAd={sidebarAd}
              sidebarAds={serializeList([...advertisements].sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0)))}
              specialTopic={activeSpecialTopic}
              specialTopicNews={serializeList(finalSpecialTopicNews)}
            />
          </div>
        </div>
      </main>

      {/* Optional Feature Section: Full Width Before Video Section */}
      {featureConfig.isActive &&
        featureConfig.position === 'full_width_before_video' &&
        serializedFeatureNews.length > 0 && (
          <div className="max-w-[1520px] mx-auto px-2.5 sm:px-6 lg:px-8 w-full mt-4">
            <FeatureSection config={featureConfig} news={serializedFeatureNews as any} />
          </div>
        )}

      {/* Ad slot: Before Video Section */}
      <div className="max-w-[1520px] mx-auto px-2.5 sm:px-6 lg:px-8 w-full my-4">
        <AdBanner ad={getAd('home_before_video_section')} className="h-20 sm:h-24" />
      </div>

      {/* Dhaka Post Style Video Section right before Footer */}
      <VideoSection videos={serializeList(videos)} />

      <PublicFooter />
    </div>
  );
}
