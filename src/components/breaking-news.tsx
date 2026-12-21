import { prisma } from '@/lib/prisma';
import { unstable_cache } from 'next/cache';
import Link from 'next/link';

const getCachedBreakingData = unstable_cache(
  async () => {
    let customTitles: string[] = [];
    let isCustomActive = false;
    let breakingList: any[] = [];

    const customConfig = await prisma.specialTopic.findUnique({
      where: { id: 'custom_breaking_ticker' },
    });

    if (customConfig && customConfig.isActive && customConfig.newsIds) {
      try {
        const parsed = JSON.parse(customConfig.newsIds);
        if (Array.isArray(parsed) && parsed.length > 0) {
          customTitles = parsed.filter((t: any) => typeof t === 'string' && t.trim().length > 0);
          if (customTitles.length > 0) {
            isCustomActive = true;
          }
        }
      } catch {
        // Safe fallback
      }
    }

    if (!isCustomActive) {
      const breakingRaw = await prisma.news.findMany({
        where: {
          status: 'PUBLISHED',
          isBreaking: true,
        },
        orderBy: { publishedAt: 'desc' },
        take: 8,
        select: { id: true, title: true, slug: true, categoryId: true },
      });

      if (breakingRaw.length > 0) {
        const allCats = await prisma.category.findMany({ select: { id: true, name: true, slug: true } });
        const catMap = new Map(allCats.map((c) => [c.id, c]));
        breakingList = breakingRaw.map((n) => ({
          ...n,
          category: catMap.get(n.categoryId) || { id: n.categoryId, name: 'বাংলাদেশ', slug: 'bangladesh' },
        }));
      }
    }

    return { customTitles, isCustomActive, breakingList };
  },
  ['breaking-news-ticker-data'],
  { revalidate: 120, tags: ['breaking-news'] }
);

export default async function BreakingNewsTicker() {
  let customTitles: string[] = [];
  let isCustomActive = false;
  let breakingList: any[] = [];

  try {
    const cached = await getCachedBreakingData();
    customTitles = cached.customTitles;
    isCustomActive = cached.isCustomActive;
    breakingList = cached.breakingList;
  } catch (error) {
    console.error('[BreakingNewsTicker] Failed to reach database:', error);
    return null;
  }

  if (!isCustomActive && breakingList.length === 0) return null;
  if (isCustomActive && customTitles.length === 0) return null;

  // Build marquee items
  const rawItems = isCustomActive
    ? customTitles.map((title, idx) => ({ id: `custom-${idx}`, title, isCustom: true }))
    : breakingList.map((item) => ({
        id: item.id,
        title: item.title,
        href: `/${item.category?.slug || 'news'}/${item.id}`,
        isCustom: false,
      }));

  // Show exact items only ONCE per pass (never duplicate 1 headline into 2/3/4 copies)
  const tickerItems = rawItems;
  const totalChars = rawItems.reduce((sum, item) => sum + (item.title?.length || 0), 0);
  const durationSec = Math.max(16, Math.min(60, Math.round(14 + totalChars * 0.22)));

  const itemStyle = {
    fontFamily:
      'solaimanLipi, SolaimanLipi, solaimanlipi, Vrinda, Bangla, "Noto Sans Bengali", "Hind Siliguri", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    fontSize: '18px',
    fontWeight: 400,
    lineHeight: '25px',
    textAlign: 'start' as const,
    WebkitFontSmoothing: 'antialiased' as const,
    MozOsxFontSmoothing: 'grayscale' as const,
  };

  return (
    <div className="w-full bg-white py-1 font-sans">
      <div className="w-full max-w-[1520px] mx-auto px-2.5 sm:px-6 lg:px-8">
        <div className="flex items-stretch overflow-hidden rounded-none shadow-xs">
          {/* Left NEWSphere Deep Navy Badge "সর্বশেষ" */}
          <div
            className="bg-[#031662] text-white px-3.5 sm:px-5 py-1 flex items-center justify-center font-semibold shrink-0 select-none z-10"
            style={itemStyle}
          >
            সর্বশেষ
          </div>

          {/* Right Medium-Light NEWSphere Sky Blue Ticker Bar with crisp black scrolling text */}
          <div className="bg-[#c2e2ff] border-y border-r border-[#93caff] text-black flex-1 overflow-hidden relative flex items-center py-1">
            <div
              className="animate-marquee whitespace-nowrap flex items-center gap-6 font-normal text-black"
              style={{ animationDuration: `${durationSec}s` }}
            >
              {tickerItems.map((item, idx) =>
                item.isCustom ? (
                  <div
                    key={`${item.id}-${idx}`}
                    className="flex items-center gap-3 text-black shrink-0 select-none"
                    style={itemStyle}
                  >
                    {idx > 0 && (
                      <span className="text-[#031662] font-extrabold mr-2 select-none text-[11px]">
                        ◆
                      </span>
                    )}
                    <span className="text-black font-normal text-[18px] leading-[25px]">
                      {item.title}
                    </span>
                  </div>
                ) : (
                  <Link
                    key={`${item.id}-${idx}`}
                    href={(item as any).href || '#'}
                    className="hover:underline hover:text-[#031662] flex items-center gap-3 text-black transition decoration-[#031662] underline-offset-4 shrink-0"
                    style={itemStyle}
                  >
                    {idx > 0 && (
                      <span className="text-[#031662] font-extrabold mr-2 select-none text-[11px]">
                        ◆
                      </span>
                    )}
                    <span className="text-black hover:text-[#031662] font-normal text-[18px] leading-[25px]">
                      {item.title}
                    </span>
                  </Link>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


