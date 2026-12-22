'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface PhotoNewsItem {
  id: string;
  title: string;
  imageUrl: string;
  caption?: string | null;
  credit?: string | null;
  newsUrl?: string;
  timeAgo?: string;
}

interface PhotoSectionProps {
  photos?: any[];
  newsWithPhotos?: any[];
}

const FALLBACK_ITEMS: PhotoNewsItem[] = [
  {
    id: 'pa-5',
    title: 'প্রধানমন্ত্রীর তথ্য ও সম্প্রচারবিষয়ক উপদেষ্টা ডা. জাহেদ উর রহমান মঙ্গলবার (২২ ডিসেম্বর) সরকারের বিভিন্ন কার্যক্রমের অগ্রগতি বিষয়ে প্রেস ব্রিফিং করেন।',
    imageUrl: '/images/gallery/photo-5.jpg',
  },
  {
    id: 'pa-4',
    title: '‘দ্বাদশ জাতীয় রোভার মুট ২০২৬’-এর উদ্বোধন অনুষ্ঠানে প্রধানমন্ত্রী তারেক রহমান।',
    imageUrl: '/images/gallery/photo-4.jpg',
  },
  {
    id: 'pa-1',
    title: 'প্রধানমন্ত্রী তারেক রহমানের সভাপতিত্বে সচিবালয়ের মন্ত্রিপরিষদ সভাকক্ষে মন্ত্রিসভার বৈঠক সোমবার বিকেলে অনুষ্ঠিত হয়।',
    imageUrl: '/images/gallery/photo-1.jpg?v=2',
  },
  {
    id: 'pa-2',
    title: 'খুবির এগ্রোটেকনোলজি ডিসিপ্লিনে ইউজিসির হিট প্রকল্পের আওতায় ওবিই বেজড গ্র্যাজুয়েট কারিকুলা ইমপ্রুভমেন্ট শীর্ষক কর্মশালায় প্রধান অতিথির বক্তব্য রাখেন উপাচার্য প্রফেসর ড. মোঃ রেজাউল করিম।',
    imageUrl: '/images/gallery/photo-2.jpg?v=2',
  },
  {
    id: 'pa-3',
    title: 'জিয়াউর রহমান ফাউন্ডেশনের ভাইস প্রেসিডেন্ট ডা. জুবাইদা রহমান আজ রাজধানীর প্যান প্যাসিফিক সোনারগাঁও হোটেলে 12th International Neurology Conference-2026-এর সমাপনী অনুষ্ঠানে প্রধান অতিথির বক্তৃতা করেন।',
    imageUrl: '/images/gallery/photo-3.jpg?v=2',
  },
];

export default function PhotoSection({ photos = [], newsWithPhotos = [] }: PhotoSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const items: PhotoNewsItem[] = [];

  if (photos && photos.length > 0) {
    photos.forEach((ph) => {
      if (ph.imageUrl) {
        items.push({
          id: ph.id,
          title: ph.caption || 'ছবি',
          imageUrl: ph.imageUrl,
        });
      }
    });
  } else if (newsWithPhotos && newsWithPhotos.length > 0) {
    newsWithPhotos.forEach((item) => {
      if (item.featuredImage) {
        items.push({
          id: item.id,
          title: item.title || 'ছবি',
          imageUrl: item.featuredImage,
        });
      }
    });
  }

  const displayItems = (items.length > 0 ? items : FALLBACK_ITEMS).slice(0, 12);
  const totalSlides = displayItems.length;

  const slideTo = useCallback((direction: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild as HTMLElement | null;
    const step = firstCard ? firstCard.offsetWidth + 16 : 400;
    const maxScroll = el.scrollWidth - el.clientWidth;

    if (direction === 'next') {
      if (el.scrollLeft >= maxScroll - 8) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    } else {
      if (el.scrollLeft <= 8) {
        el.scrollTo({ left: maxScroll, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: -step, behavior: 'smooth' });
      }
    }
  }, []);

  const jumpToIndex = (idx: number) => {
    const el = trackRef.current;
    if (!el) return;
    const targetCard = el.children[idx] as HTMLElement | undefined;
    if (targetCard) {
      el.scrollTo({ left: targetCard.offsetLeft, behavior: 'smooth' });
      setActiveIndex(idx);
    }
  };

  useEffect(() => {
    if (isPaused || lightboxIndex !== null || totalSlides <= 1) return;
    const timer = setInterval(() => slideTo('next'), 4000);
    return () => clearInterval(timer);
  }, [isPaused, lightboxIndex, totalSlides, slideTo]);

  const handleScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild as HTMLElement | null;
    if (!firstCard) return;
    const step = firstCard.offsetWidth + 16;
    const idx = Math.round(el.scrollLeft / step);
    setActiveIndex(Math.min(Math.max(idx, 0), totalSlides - 1));
  };

  return (
    <section
      className="w-full my-6 font-sans text-[#000000] select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Header with NEWSphere Logo + Slider Arrows */}
      <div className="border-t-2 border-[#d1d5db] pt-2 pb-1 mb-4 flex items-center justify-between gap-3 w-full">
        <Link
          href="/photo-gallery"
          style={{
            fontFamily: "'Bangla', 'Noto Sans Bengali', 'Hind Siliguri', sans-serif",
            fontSize: '32px',
            fontWeight: 500,
            lineHeight: '1.15',
            letterSpacing: '-0.2px',
            textAlign: 'left',
          }}
          className="text-[#000000] hover:text-[#0693FF] transition-colors inline-flex items-center gap-2"
        >
          <img
            src="/favicon.png"
            alt=""
            aria-hidden="true"
            className="w-7 h-7 object-contain shrink-0 -mt-[2px]"
          />
          <span>ছবি</span>
          <span className="text-[#0693FF] font-black text-2xl sm:text-3xl leading-none">&rsaquo;</span>
        </Link>

        {totalSlides > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => slideTo('prev')}
              aria-label="আগের ছবি"
              className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-[#031662] hover:border-[#031662] text-slate-700 hover:text-white flex items-center justify-center transition cursor-pointer shadow-2xs"
            >
              <ChevronLeft size={17} />
            </button>
            <button
              type="button"
              onClick={() => slideTo('next')}
              aria-label="পরের ছবি"
              className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-[#0693FF] hover:border-[#0693FF] text-slate-700 hover:text-white flex items-center justify-center transition cursor-pointer shadow-2xs"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        )}
      </div>

      {/* Sharp, Medium-Large 2-Up Pure Image Slider (Zero Text, No Rounded Corners) */}
      <div className="relative group">
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="flex gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar"
        >
          {displayItems.map((item, idx) => (
            <div
              key={`${item.id}-${idx}`}
              onClick={() => setLightboxIndex(idx)}
              className="relative snap-start shrink-0 w-full sm:w-[calc((100%-16px)/2)] aspect-[16/10] overflow-hidden rounded-none bg-slate-900 cursor-pointer group/img"
            >
              <img
                src={item.imageUrl || '/default-news.jpg?v=2'}
                alt={item.title}
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.dataset.fallbackApplied) {
                    target.dataset.fallbackApplied = '1';
                    target.src = '/default-news.jpg?v=2';
                  }
                }}
                className="w-full h-full object-cover rounded-none group-hover/img:scale-[1.03] transition-transform duration-500 ease-out block"
              />
              {item.title && (
                <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/90 via-black/60 to-transparent pt-3 pb-12 px-3.5 sm:px-4 pointer-events-none">
                  <h3
                    className="text-white text-[15px] sm:text-[17px] font-semibold leading-snug drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                    style={{ fontFamily: 'Bangla, sans-serif', margin: 0 }}
                  >
                    {item.title}
                  </h3>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Floating Left/Right Arrows on Hover */}
        {totalSlides > 1 && (
          <>
            <button
              type="button"
              onClick={() => slideTo('prev')}
              aria-label="আগের ছবি"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#031662]/75 hover:bg-[#0693FF] text-white flex items-center justify-center shadow-md border border-white/20 transition opacity-90 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={() => slideTo('next')}
              aria-label="পরের ছবি"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#031662]/75 hover:bg-[#0693FF] text-white flex items-center justify-center shadow-md border border-white/20 transition opacity-90 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>

      {/* Clean Indicator Dots */}
      {totalSlides > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-3">
          {displayItems.map((item, idx) => (
            <button
              key={`dot-${item.id}-${idx}`}
              type="button"
              onClick={() => jumpToIndex(idx)}
              aria-label={`ছবি ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                activeIndex === idx ? 'w-6 bg-[#0693FF]' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>
      )}

      {/* Clean Full-Image Lightbox Modal */}
      {lightboxIndex !== null && displayItems[lightboxIndex] && (
        <div
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="বন্ধ করুন"
            className="absolute top-4 right-4 text-white hover:bg-[#0693FF] bg-white/10 p-2.5 rounded-full transition cursor-pointer z-20"
          >
            <X size={22} />
          </button>

          {totalSlides > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(lightboxIndex === 0 ? displayItems.length - 1 : lightboxIndex - 1);
                }}
                aria-label="আগের ছবি"
                className="absolute left-3 sm:left-6 text-white hover:bg-[#0693FF] bg-black/60 p-3 rounded-full transition shadow-lg border border-white/15 z-20 cursor-pointer"
              >
                <ChevronLeft size={26} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(lightboxIndex === displayItems.length - 1 ? 0 : lightboxIndex + 1);
                }}
                aria-label="পরের ছবি"
                className="absolute right-3 sm:right-6 text-white hover:bg-[#0693FF] bg-black/60 p-3 rounded-full transition shadow-lg border border-white/15 z-20 cursor-pointer"
              >
                <ChevronRight size={26} />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col items-center max-w-[92vw] max-h-[90vh] gap-3"
          >
            <img
              src={displayItems[lightboxIndex].imageUrl || '/default-news.jpg?v=2'}
              alt={displayItems[lightboxIndex].title}
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.fallbackApplied) {
                  target.dataset.fallbackApplied = '1';
                  target.src = '/default-news.jpg?v=2';
                }
              }}
              className="max-w-[92vw] max-h-[76vh] object-contain rounded-none shadow-2xl"
            />
            {displayItems[lightboxIndex].title && (
              <p
                className="text-white text-center text-[16px] sm:text-[19px] font-medium leading-relaxed max-w-3xl px-2"
                style={{ fontFamily: 'Bangla, sans-serif' }}
              >
                {displayItems[lightboxIndex].title}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
