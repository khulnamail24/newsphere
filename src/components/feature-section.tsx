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

function getExcerpt(html?: string | null, maxLen = 220): string {
  if (!html) return '';
  const text = html
    .replace(/rnrn/g, ' ')
    .replace(/\\r\\n/g, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
  return text.length > maxLen ? `${text.slice(0, maxLen)}...` : text;
}

function formatBanglaDate(dateVal?: string | Date | null): string {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('bn-BD', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Dhaka',
  });
}

export default function FeatureSection({ config, news }: FeatureSectionProps) {
  if (!config.isActive || !news || news.length === 0) return null;

  const lead = news[0];
  const sideCards = news.slice(1, 5);
  const linkSlug = config.linkSlug || 'feature';
  const headerBg = config.headerBgColor || '#031662';
  const headerText = config.headerTextColor || '#ffffff';
  const headerFontSize = Math.max(18, Math.min(48, Number(config.headerFontSize) || 28));
  const headerAlign = config.headerTextAlign || 'center';
  const sectionBg = config.sectionBgColor || '#f4f8ff';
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
  const leadExcerpt = config.showLeadExcerpt ? getExcerpt(lead.content, 240) : '';
  const leadDate = formatBanglaDate(lead.publishedAt);

  return (
    <section
      style={{
        backgroundColor: sectionBg,
        fontFamily: 'Bangla, sans-serif',
      }}
      className="w-full border border-slate-200/90 rounded-lg p-3 sm:p-4"
    >
      {/* Full-Width Top Banner Bar matching wireframe */}
      <div
        style={{ backgroundColor: headerBg, color: headerText }}
        className={`w-full rounded-md px-4 py-2 sm:py-2.5 mb-3.5 relative flex items-center ${headerJustifyClass} border border-slate-200/60 shadow-xs`}
      >
        <Link
          href={`/${linkSlug}`}
          className={`${headerTextAlignClass} hover:opacity-90 transition-opacity w-full sm:w-auto`}
          style={{ color: headerText }}
        >
          <h2
            style={{
              fontFamily: 'Bangla, sans-serif',
              fontSize: `clamp(18px, 6vw, ${headerFontSize}px)`,
              color: headerText,
              margin: 0,
            }}
            className="leading-tight font-semibold tracking-tight"
          >
            {config.title || 'ফিচার'}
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
          className={`hidden sm:inline-flex items-center gap-1 absolute ${viewAllSideClass} top-1/2 -translate-y-1/2 text-[14px] font-medium border px-3 py-1 rounded-full opacity-85 hover:opacity-100 transition`}
        >
          <span>সব দেখুন</span>
          <span aria-hidden="true" className="text-[16px] leading-none">
            &rsaquo;
          </span>
        </Link>
      </div>

      {/* 5-Card Wireframe Grid: Left Feature Lead (1) + Right 2x2 Grid (2, 3, 4, 5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-stretch">
        {/* Slot (1): Feature Lead */}
        <article
          className={`${
            sideCards.length > 0 ? 'lg:col-span-6' : 'lg:col-span-12'
          } h-full flex flex-col bg-white border border-slate-200/80 rounded-md overflow-hidden group hover:shadow-md transition`}
        >
          <Link
            href={`/${lead.category?.slug || linkSlug}/${lead.id}`}
            className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-100 shrink-0"
          >
            <SafeImage
              src={lead.featuredImage}
              alt={lead.title}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-300"
            />
            <span className="absolute bottom-2.5 left-2.5 bg-[#031662]/85 text-white text-[12px] font-medium px-2.5 py-0.5 rounded backdrop-blur-[1px]">
              ফিচার লিড
            </span>
          </Link>

          <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
            <div>
              <Link href={`/${lead.category?.slug || linkSlug}/${lead.id}`} className="block">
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
              {leadExcerpt && (
                <p className="text-[17px] leading-[1.45] text-[#333333] line-clamp-3 mt-2">
                  {leadExcerpt}
                </p>
              )}
            </div>

            {(lead.category?.name || leadDate) && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[12.5px] text-slate-500">
                {lead.category?.name ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium truncate">
                    {lead.category.name}
                  </span>
                ) : (
                  <span />
                )}
                {leadDate && <span className="shrink-0">{leadDate}</span>}
              </div>
            )}
          </div>
        </article>

        {/* Slots (2), (3), (4), (5): Right 2x2 Grid */}
        {sideCards.length > 0 && (
          <div className="lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-3.5 content-stretch">
            {sideCards.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200/80 rounded-md overflow-hidden flex flex-col group hover:shadow-sm transition"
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
    </section>
  );
}
