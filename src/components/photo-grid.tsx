'use client';

import { useState } from 'react';
import Link from 'next/link';
import { X, ChevronLeft, ChevronRight, Camera, ExternalLink } from 'lucide-react';

interface Photo {
  id: string;
  imageUrl: string;
  caption?: string | null;
  credit?: string | null;
  newsUrl?: string;
}

export default function PhotoGrid({ photos }: { photos: Photo[] }) {
  const [index, setIndex] = useState<number | null>(null);

  const openLightbox = (idx: number) => setIndex(idx);
  const closeLightbox = () => setIndex(null);

  const prev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (index === null) return;
    setIndex(index === 0 ? photos.length - 1 : index - 1);
  };

  const next = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (index === null) return;
    setIndex(index === photos.length - 1 ? 0 : index + 1);
  };

  return (
    <div className="space-y-6 font-sans text-[#000000]">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {photos.map((item, idx) => (
          <div 
            key={item.id} 
            onClick={() => openLightbox(idx)}
            className="group cursor-pointer border border-gray-200 rounded-none overflow-hidden shadow-xs hover:shadow-md transition duration-300 bg-slate-900 relative aspect-[16/10]"
          >
            <img 
              src={item.imageUrl || '/default-news.jpg?v=2'} 
              alt={item.caption || 'গ্যালারি ছবি'} 
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.fallbackApplied) {
                  target.dataset.fallbackApplied = '1';
                  target.src = '/default-news.jpg?v=2';
                }
              }}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500 block" 
            />
            <div className="absolute bottom-2.5 left-2.5 bg-black/60 text-white p-1.5 rounded-none">
              <Camera size={14} />
            </div>
            {item.caption && (
              <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/90 via-black/60 to-transparent pt-3 pb-12 px-3.5">
                <h3
                  className="text-white text-[15px] sm:text-[17px] font-semibold leading-snug drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                  style={{ fontFamily: 'Bangla, sans-serif', margin: 0 }}
                >
                  {item.caption}
                </h3>
                {item.credit && (
                  <p className="text-[11px] text-gray-200 mt-1 font-medium">ছবি: {item.credit}</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Lightbox Overlay */}
      {index !== null && (
        <div 
          onClick={closeLightbox}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex flex-col items-center justify-between p-4"
        >
          <div className="w-full max-w-5xl flex items-center justify-between z-10 text-white font-bold text-sm">
            <div className="flex items-center gap-2">
              <Camera size={18} className="text-red-500" />
              <span>ছবি {index + 1} / {photos.length}</span>
            </div>
            <button 
              onClick={closeLightbox} 
              className="text-white hover:text-red-500 bg-white/10 p-2 rounded-full transition"
            >
              <X size={24} />
            </button>
          </div>
          
          <div className="relative w-full max-w-5xl flex-1 flex items-center justify-center my-2">
            <button 
              onClick={prev} 
              className="absolute left-2 sm:left-4 text-white hover:text-red-500 bg-black/60 p-3 rounded-full transition shadow-lg border border-white/10 z-20"
            >
              <ChevronLeft size={28} />
            </button>
            
            <div 
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl max-h-[70vh] flex flex-col items-center justify-center p-2"
            >
              <img 
                src={photos[index].imageUrl || '/default-news.jpg?v=2'} 
                alt="Lightbox view" 
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.dataset.fallbackApplied) {
                    target.dataset.fallbackApplied = '1';
                    target.src = '/default-news.jpg?v=2';
                  }
                }}
                className="max-w-full max-h-[65vh] object-contain rounded shadow-2xl border border-white/10" 
              />
            </div>

            <button 
              onClick={next} 
              className="absolute right-2 sm:left-auto sm:right-4 text-white hover:text-red-500 bg-black/60 p-3 rounded-full transition shadow-lg border border-white/10 z-20"
            >
              <ChevronRight size={28} />
            </button>
          </div>

          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-slate-900/90 border border-slate-800 rounded-xl p-4 text-center text-white space-y-2 z-10"
          >
            <h3 className="text-base sm:text-lg font-bold text-white leading-snug">
              {photos[index].caption}
            </h3>
            <div className="flex items-center justify-center gap-4 text-xs text-gray-300 font-semibold">
              {photos[index].credit && <span>ছবি: {photos[index].credit}</span>}
              {photos[index].newsUrl && photos[index].newsUrl !== '#' && (
                <Link
                  href={photos[index].newsUrl!}
                  className="bg-[#e60023] hover:bg-red-700 text-white font-bold px-3 py-1 rounded transition text-xs inline-flex items-center gap-1"
                >
                  <span>সংবাদটি পড়ুন</span>
                  <ExternalLink size={12} />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
