import Link from 'next/link';
import SafeImage from '@/components/safe-image';
import type { FeatureSectionConfig } from '@/lib/feature-section';

export interface FeatureNewsItem {
  id: string;
  title: string;
  slug: string;
  featuredImage?: string | null;
  content?: string | null;
  publishedAt?: string | Date | null;
  category?: { name: string; slug: string } | null;
}

interface FeatureSectionProps {
  config: FeatureSectionConfig;
  news: FeatureNewsItem[];
}

export default function FeatureSection({ config, news }: FeatureSectionProps) {
  if (!config.isActive || !news || news.length === 0) return null;

  const lead = news[0];
  const sideCards = news.slice(1, 5);
  const linkSlug = config.linkSlug || 'feature';
  const headerBg = config.headerBgColor || '#031662';
  const headerGradient = config.headerGradient || '';
  const headerText = config.headerTextColor || '#ffffff';
  const headerFontSize = Math.max(18, Math.min(48, Number(config.headerFontSize) || 28));
  const headerAlign = config.headerTextAlign || 'center';
  const sectionBg = config.sectionBgColor || '#f4f8ff';
  const borderColor = config.borderColor || '#000000';
  const headerJustifyClass =
    headerAlign === 'left'
      ? 'justify-start'
      : headerAlign === 'right'
        ? 'justify-end'
        : 'justify-center';
  const headerTextAlignClass =
    headerAlign === 'left'
      ? 'text-left sm:pr-28'
      : headerAlign === 'right'
        ? 'text-right sm:pl-28'
        : 'text-center sm:px-28';
  const viewAllSideClass = headerAlign === 'right' ? 'left-3.5' : 'right-3.5';

  return (
    <section
      style={{
        backgroundColor: sectionBg,
        borderColor,
        fontFamily: 'Bangla, sans-serif',
      }}
      className="w-full border-2 rounded-none overflow-hidden"
    >
      {/* Full-Width Top Banner Bar flush against top/left/right borders */}
      <div
        style={{ background: headerGradient || headerBg, color: headerText }}
        className={`w-full rounded-none px-4 py-2 sm:py-2.5 relative flex items-center ${headerJustifyClass} overflow-hidden`}
      >
        {headerGradient && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-8 -top-8 w-28 h-28 rounded-full bg-amber-300/20 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -bottom-8 w-28 h-28 rounded-full bg-cyan-300/20 blur-2xl"
            />
          </>
        )}
        <Link
          href={`/${linkSlug}`}
          className={`relative z-10 ${headerTextAlignClass} hover:opacity-90 transition-opacity w-full sm:w-auto`}
          style={{ color: headerText }}
        >
          <h2
            style={{
              fontFamily: 'Bangla, sans-serif',
              fontSize: `clamp(18px, 6vw, ${headerFontSize}px)`,
              color: headerText,
              margin: 0,
            }}
            className="leading-tight font-semibold tracking-tight inline-flex items-center gap-2"
          >
            {headerGradient && (
              <span aria-hidden="true" className="text-amber-300 text-[0.7em] leading-none">
                ✦
              </span>
            )}
            <span>{config.title || 'ফিচার'}</span>
            {headerGradient && (
              <span aria-hidden="true" className="text-amber-300 text-[0.7em] leading-none">
                ✦
              </span>
            )}
          </h2>
          {config.subtitle && (
            <p
              style={{ color: headerText }}
              className="text-[13px] opacity-85 mt-0.5 leading-snug"
            >
              {config.subtitle}
            </p>
          )}
        </Link>

        <Link
          href={`/${linkSlug}`}
          style={{ color: headerText, borderColor: 'currentColor' }}
          className={`hidden sm:inline-flex items-center gap-1 absolute z-10 ${viewAllSideClass} top-1/2 -translate-y-1/2 text-[14px] font-medium border px-3 py-1 rounded-none opacity-90 hover:opacity-100 bg-white/10 hover:bg-white/20 transition`}
        >
          <span>সব দেখুন</span>
          <span aria-hidden="true" className="text-[16px] leading-none">
            &rsaquo;
          </span>
        </Link>
      </div>

      {/* 5-Card Wireframe Grid: Left 2x2 Grid (2, 3, 4, 5) + Right Feature Lead (1) */}
      <div className="p-3 sm:p-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-stretch">
        {/* Slot (1): Feature Lead (Right on desktop, first on mobile) */}
        <article
          className={`${
            sideCards.length > 0 ? 'lg:col-span-6 order-1 lg:order-2' : 'lg:col-span-12'
          } h-full flex flex-col bg-white border border-slate-200/80 rounded-none overflow-hidden group hover:shadow-md transition`}
        >
          <Link
            href={`/${lead.category?.slug || linkSlug}/${lead.id}`}
            className="block aspect-[16/10] lg:aspect-auto lg:flex-1 w-full overflow-hidden bg-slate-100"
          >
            <SafeImage
              src={lead.featuredImage}
              alt={lead.title}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-300"
            />
          </Link>

          <Link
            href={`/${lead.category?.slug || linkSlug}/${lead.id}`}
            className="p-3.5 sm:p-4 shrink-0 block"
          >
            <h3
              style={{
                fontFamily:
                  "solaimanLipi, SolaimanLipi, 'Noto Sans Bengali', 'Hind Siliguri', Bangla, sans-serif",
                margin: 0,
              }}
              className="text-[21px] sm:text-[24px] leading-[1.35] font-normal text-[#000000] group-hover:text-[#0693FF] transition break-words"
            >
              {lead.title}
            </h3>
          </Link>
        </article>

        {/* Slots (2), (3), (4), (5): Left 2x2 Grid on desktop */}
        {sideCards.length > 0 && (
          <div className="lg:col-span-6 order-2 lg:order-1 grid grid-cols-2 gap-3 sm:gap-3.5 content-stretch">
            {sideCards.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200/80 rounded-none overflow-hidden flex flex-col group hover:shadow-sm transition"
              >
                <Link
                  href={`/${item.category?.slug || linkSlug}/${item.id}`}
                  className="block aspect-[16/10] w-full overflow-hidden bg-slate-100 shrink-0"
                >
                  <SafeImage
                    src={item.featuredImage}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-300"
                  />
                </Link>
                <Link
                  href={`/${item.category?.slug || linkSlug}/${item.id}`}
                  className="p-2.5 flex-1 block"
                >
                  <h4
                    style={{
                      fontFamily: 'Bangla, sans-serif',
                      margin: 0,
                    }}
                    className="text-[16px] sm:text-[18px] leading-[1.3] font-normal text-[#000000] group-hover:text-[#0693FF] transition line-clamp-3 break-words"
                  >
                    {item.title}
                  </h4>
                </Link>
              </article>
            ))}
          </div>
        )}
        </div>
      </div>
    </section>
  );
}
