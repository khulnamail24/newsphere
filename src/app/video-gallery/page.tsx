import { prisma } from '@/lib/prisma';
import PublicHeader from '@/components/public-header';
import PublicFooter from '@/components/public-footer';

export const revalidate = 600; // 10-min ISR

const FALLBACK_VIDEOS = [
  {
    id: 'fb-1',
    title: 'মোংলায় কোস্ট গার্ডের অভিযানে ৯০৭ কেজি নিষিদ্ধ পলিথিন জব্দ।',
    youtubeUrl: 'https://www.facebook.com/reel/1206229032085282/',
    description: '/images/videos/video-1.jpg',
  },
  {
    id: 'fb-2',
    title: 'খুলনার ডুমুরিয়ার গুটুদিয়ায় বাস খাদে পড়ে প্রায় ৩৫–৪০ জন আহত, নিহতের খবর নেই।',
    youtubeUrl: 'https://www.facebook.com/reel/1368763175292822/',
    description: '/images/videos/video-2.jpg',
  },
  {
    id: 'fb-3',
    title: 'খুলনার টুটপাড়ায় মল্লিক ফার্মেসির মালিকের বাড়িতে গুলিবর্ষণের ঘটনা।',
    youtubeUrl: 'https://www.facebook.com/reel/1171150632333321/',
    description: '/images/videos/video-3.jpg',
  },
  {
    id: 'fb-4',
    title: 'খুলনার দৌলতপুরে এসআরবি-৬ এর বিশেষ অভিযানে দুইজন গ্রেফতার ও অস্ত্র উদ্ধার।',
    youtubeUrl: 'https://www.facebook.com/reel/1159556090231034/',
    description: '/images/videos/video-4.jpg',
  },
];

export default async function PublicVideoGallery() {
  let dbVideos: any[] = [];
  try {
    dbVideos = await prisma.galleryVideo.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });
  } catch (err) {
    console.error('Error fetching gallery videos:', err);
  }

  const videos = dbVideos && dbVideos.length > 0 ? dbVideos : FALLBACK_VIDEOS;

  const isFacebookVideo = (url: string) => /facebook\.com|fb\.watch/i.test(url || '');

  const getVideoEmbedUrl = (url: string) => {
    if (!url) return '';
    if (isFacebookVideo(url)) {
      return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&t=0`;
    }
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/)([^#\&\?]*).*/;
    const match = url.match(regExp);
    const id = match && match[2].length === 11 ? match[2] : '';
    return id ? `https://www.youtube.com/embed/${id}` : url;
  };

  return (
    <div className="flex flex-col min-h-screen bg-white font-sans text-[#000000]">
      <PublicHeader />

      <main className="flex-grow w-full max-w-[1400px] mx-auto px-2.5 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between border-b-2 border-[#d1d5db] pb-2 mb-6 gap-3">
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[#000000] leading-none flex items-center gap-2" style={{ margin: 0 }}>
              <img
                src="/favicon.png"
                alt=""
                aria-hidden="true"
                className="w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0 -mt-[1px]"
              />
              <span>ভিডিও</span>
            </h1>
            <p className="text-xs text-gray-500 mt-1 font-medium">
              NEWSphere ভিডিও — ভিডিও রিপোর্ট ও অন্যান্য বিশেষ সংবাদচিত্র
            </p>
          </div>

          <a
            href="https://www.facebook.com/61597165270945/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 whitespace-nowrap bg-[#1877F2] hover:bg-[#1465d8] text-white font-bold text-sm sm:text-base px-4 py-2 rounded-lg transition shadow-sm antialiased"
          >
            <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
            </svg>
            <span className="font-bold text-sm sm:text-base tracking-normal">ফেসবুক পেজ ফলো করুন</span>
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((vid) => {
            const embedUrl = getVideoEmbedUrl(vid.youtubeUrl);
            const isFb = isFacebookVideo(vid.youtubeUrl);
            return (
              <div key={vid.id} className="bg-white rounded-none overflow-hidden flex flex-col justify-between group space-y-2.5 border border-gray-200/80 p-2.5 shadow-xs hover:shadow-md transition duration-300">
                <div className={`${isFb ? 'aspect-[4/4.2]' : 'aspect-video'} w-full bg-black relative overflow-hidden border border-gray-100`}>
                  <iframe
                    src={embedUrl}
                    title={vid.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    scrolling="no"
                    className="w-full h-full border-0"
                  />
                </div>
                <div className="space-y-1.5 px-1 pb-1">
                  <h2
                    className="text-[18px] sm:text-[19px] font-bold text-[#000000] leading-snug"
                    style={{ fontFamily: 'Bangla, sans-serif', margin: 0 }}
                  >
                    {vid.title}
                  </h2>
                  {isFb && (
                    <a
                      href={vid.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#1877F2] hover:underline"
                    >
                      <span>ফেসবুকে দেখুন ↗</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
