import { prisma } from '@/lib/prisma';
import PublicHeader from '@/components/public-header';
import PublicFooter from '@/components/public-footer';
import PhotoGrid from '@/components/photo-grid';

export const revalidate = 600; // 10-min Vercel Edge ISR

const FALLBACK_PHOTOS = [
  {
    id: 'ph-5',
    imageUrl: '/images/gallery/photo-5.jpg',
    caption: 'প্রধানমন্ত্রীর তথ্য ও সম্প্রচারবিষয়ক উপদেষ্টা ডা. জাহেদ উর রহমান মঙ্গলবার (২২ ডিসেম্বর) সরকারের বিভিন্ন কার্যক্রমের অগ্রগতি বিষয়ে প্রেস ব্রিফিং করেন।',
    credit: 'NEWSphere ফটো ডেস্ক',
  },
  {
    id: 'ph-4',
    imageUrl: '/images/gallery/photo-4.jpg',
    caption: '‘দ্বাদশ জাতীয় রোভার মুট ২০২৬’-এর উদ্বোধন অনুষ্ঠানে প্রধানমন্ত্রী তারেক রহমান।',
    credit: 'NEWSphere ফটো ডেস্ক',
  },
  {
    id: 'ph-1',
    imageUrl: '/images/gallery/photo-1.jpg?v=2',
    caption: 'প্রধানমন্ত্রী তারেক রহমানের সভাপতিত্বে সচিবালয়ের মন্ত্রিপরিষদ সভাকক্ষে মন্ত্রিসভার বৈঠক সোমবার বিকেলে অনুষ্ঠিত হয়।',
    credit: 'NEWSphere ফটো ডেস্ক',
  },
  {
    id: 'ph-2',
    imageUrl: '/images/gallery/photo-2.jpg?v=2',
    caption: 'খুবির এগ্রোটেকনোলজি ডিসিপ্লিনে ইউজিসির হিট প্রকল্পের আওতায় ওবিই বেজড গ্র্যাজুয়েট কারিকুলা ইমপ্রুভমেন্ট শীর্ষক কর্মশালায় প্রধান অতিথির বক্তব্য রাখেন উপাচার্য প্রফেসর ড. মোঃ রেজাউল করিম।',
    credit: 'NEWSphere ফটো ডেস্ক',
  },
  {
    id: 'ph-3',
    imageUrl: '/images/gallery/photo-3.jpg?v=2',
    caption: 'জিয়াউর রহমান ফাউন্ডেশনের ভাইস প্রেসিডেন্ট ডা. জুবাইদা রহমান আজ রাজধানীর প্যান প্যাসিফিক সোনারগাঁও হোটেলে 12th International Neurology Conference-2026-এর সমাপনী অনুষ্ঠানে প্রধান অতিথির বক্তৃতা করেন।',
    credit: 'পিআইডি',
  },
];

export default async function PublicPhotoGallery() {
  let dbPhotos: any[] = [];
  try {
    dbPhotos = await prisma.galleryPhoto.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });
  } catch (err) {
    console.error('Error fetching gallery photos:', err);
  }

  const combinedPhotos: any[] = [];

  if (dbPhotos && dbPhotos.length > 0) {
    dbPhotos.forEach((ph) => {
      if (ph.imageUrl) {
        combinedPhotos.push({
          id: ph.id,
          imageUrl: ph.imageUrl,
          caption: ph.caption || 'ছবিতে খবর',
          credit: ph.credit || 'NEWSphere',
        });
      }
    });
  }

  const photos = combinedPhotos.length > 0 ? combinedPhotos : FALLBACK_PHOTOS;

  return (
    <div className="flex flex-col min-h-screen bg-white font-sans text-[#000000]">
      <PublicHeader />

      <main className="flex-grow w-full max-w-[1400px] mx-auto px-2.5 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="border-b-2 border-[#d1d5db] pb-1.5 mb-6">
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#000000] leading-none flex items-center gap-2" style={{ margin: 0 }}>
            <img
              src="/favicon.png"
              alt=""
              aria-hidden="true"
              className="w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0 -mt-[1px]"
            />
            <span>ছবি</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1 font-medium">
            NEWSphere ছবি — বিভিন্ন ইভেন্ট ও খবরের ছবিসমূহ
          </p>
        </div>

        <PhotoGrid photos={photos} />
      </main>

      <PublicFooter />
    </div>
  );
}
