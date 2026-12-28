import { prisma } from '@/lib/prisma';
import PublicHeader from '@/components/public-header';
import PublicFooter from '@/components/public-footer';

export const revalidate = 600; // 10-min ISR

const FALLBACK_VIDEOS = [
  {
    id: 'yt-1',
    title: 'ভিটামিন এ না খাওয়ালে শিশু স্বাস্থ্য ঝুঁকির মধ্যে থাকবে : কেসিসি প্রশাসক',
    youtubeUrl: 'https://youtu.be/XLbCAhNkYjw?si=5AaYfhRRoRMYPbUl',
  },
  {
    id: 'yt-2',
    title: 'আওয়ামী লীগের কার্যক্রম নিষিদ্ধ ও বিচারের দাবিতে খুলনায় বিএন‌পির বিক্ষোভ মিছিল',
    youtubeUrl: 'https://youtu.be/PSpQUAnHqqQ?si=dG29veAqya9xvp40',
  },
  {
    id: 'yt-3',
    title: 'যশোরে দূর্বৃত্তদের গুলিতে ডিবির এসআই বাবলা দাস নিহত',
    youtubeUrl: 'https://youtu.be/HhE65UBOZAg?si=MtrO3iqo-5nAcFWf',
  },
  {
    id: 'yt-4',
    title: 'শত্রু-মিত্র চেনার আহ্বান কেসিসি প্রশাসকের',
    youtubeUrl: 'https://youtu.be/auM_33Thtnc?si=bPfW13Eud_vjplZg',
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
            href="https://youtube.com/@newspherebd24?si=uhbKEjuSqZGuSEV1"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 whitespace-nowrap bg-[#FF0000] hover:bg-[#cc0000] text-white font-bold text-sm sm:text-base px-4 py-2 rounded-lg transition shadow-sm antialiased"
          >
            <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            <span className="font-bold text-sm sm:text-base tracking-normal">ইউটিউব চ্যানেল সাবস্ক্রাইব করুন</span>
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
