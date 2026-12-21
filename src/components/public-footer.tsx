import Link from 'next/link';
import Image from 'next/image';

export default async function PublicFooter() {
  return (
    <footer className="bg-[#1c1c1c] text-white font-sans mt-12 select-none w-full overflow-hidden">
      {/* Top Footer Section (Uniform Grid for Mobile and Desktop) */}
      <div className="max-w-[1400px] mx-auto px-2.5 sm:px-6 lg:px-8 py-8 border-b border-[#333]">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-x-6 gap-y-7 sm:gap-6 lg:gap-8 items-start">
          {/* Links Col 1 */}
          <div className="flex flex-col gap-2.5">
            <Link href="/bangladesh" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              বাংলাদেশ
            </Link>
            <Link href="/khulnanchal" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              খুলনাঞ্চল
            </Link>
            <Link href="/politics" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              রাজনীতি
            </Link>
            <Link href="/international" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              আন্তর্জাতিক
            </Link>
          </div>

          {/* Links Col 2 */}
          <div className="flex flex-col gap-2.5">
            <Link href="/economy" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              অর্থনীতি
            </Link>
            <Link href="/education" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              শিক্ষা
            </Link>
            <Link href="/sports" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              খেলা
            </Link>
            <Link href="/entertainment" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              বিনোদন
            </Link>
          </div>

          {/* Links Col 3 */}
          <div className="flex flex-col gap-2.5">
            <Link href="/motamot" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              মতামত
            </Link>
            <Link href="/literature" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              সাহিত্য
            </Link>
            <Link href="/photo-gallery" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              ছবি
            </Link>
            <Link href="/video-gallery" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              ভিডিও
            </Link>
          </div>

          {/* Links Col 4 */}
          <div className="flex flex-col gap-2.5">
            <Link href="/about" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              About Us
            </Link>
            <Link href="/terms" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              Terms of Use
            </Link>
            <Link href="/privacy" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              Privacy Policy
            </Link>
            <Link href="/contact" className="text-white hover:text-[#ff4444] transition duration-300 text-[15px] sm:text-[17px] leading-tight">
              Contact Us
            </Link>
          </div>

          {/* Feature Links & Playstore Badge Column */}
          <div className="col-span-2 sm:col-span-1 grid grid-cols-2 sm:flex sm:flex-col gap-x-6 gap-y-3 items-center sm:items-start">
            <div className="flex flex-col gap-2.5 font-bold text-[15px] sm:text-[17px] leading-tight">
              <Link href="/converter" className="text-[#ffffff] hover:text-[#ff4444] transition duration-300 flex items-center gap-1.5">
                <span className="text-[#ed0022] font-extrabold">•</span> কনভার্টার
              </Link>
              <Link href="/greeting-cards" className="text-[#ffffff] hover:text-[#ff4444] transition duration-300 flex items-center gap-1.5">
                <span className="text-[#ed0022] font-extrabold">•</span> শুভেচ্ছা কার্ড
              </Link>
              <Link href="/jobs" className="text-[#ffffff] hover:text-[#ff4444] transition duration-300 flex items-center gap-1.5">
                <span className="text-[#ed0022] font-extrabold">•</span> NEWSphere-এ চাকরি
              </Link>
            </div>

            <div className="flex flex-col items-start gap-2.5 sm:mt-1">
              {/* Official Real-Color Social Media Icons above Google Play (Mobile/Tablet only; Desktop shows them in Header) */}
              <div className="flex lg:hidden items-center gap-2.5">
                <a
                  href="https://www.facebook.com/61597165270945/"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Facebook"
                  aria-label="Facebook"
                  className="w-8 h-8 rounded-full bg-[#1877F2] text-white flex items-center justify-center shadow-xs hover:scale-110 transition-transform"
                >
                  <svg className="w-[17px] h-[17px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 4v2.2H8v3h2.5V21h3z" />
                  </svg>
                </a>
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="X"
                  aria-label="X"
                  className="w-8 h-8 rounded-full bg-[#000000] border border-white/25 text-white flex items-center justify-center shadow-xs hover:scale-110 transition-transform"
                >
                  <svg className="w-[15px] h-[15px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <a
                  href="https://www.youtube.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="YouTube"
                  aria-label="YouTube"
                  className="w-8 h-8 rounded-full bg-[#FF0000] text-white flex items-center justify-center shadow-xs hover:scale-110 transition-transform"
                >
                  <svg className="w-[17px] h-[17px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </a>
                <a
                  href="https://www.instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Instagram"
                  aria-label="Instagram"
                  style={{
                    background:
                      'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)',
                  }}
                  className="w-8 h-8 rounded-full text-white flex items-center justify-center shadow-xs hover:scale-110 transition-transform"
                >
                  <svg className="w-[16px] h-[16px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
                  </svg>
                </a>
              </div>

              <a
                href="https://play.google.com/store/apps/details?id=com.kg.khl"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block transition hover:opacity-90"
              >
                <img
                  src="/google-play.png"
                  alt="Google Play"
                  className="w-[140px] sm:w-[170px] h-auto object-contain rounded max-w-full"
                />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Footer Section */}
      <div className="max-w-[1400px] mx-auto px-2.5 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row items-center gap-5 md:gap-8 text-center">
        <div className="shrink-0 flex justify-center md:justify-start lg:w-[260px]">
          <Link href="/">
            <Image
              src="/logo-footer.png"
              alt="NEWSphere"
              width={260}
              height={47}
              className="w-[190px] sm:w-[220px] md:w-[260px] h-auto object-contain"
            />
          </Link>
        </div>

        <div className="flex-1 w-full flex justify-center">
          <div className="space-y-1.5 w-fit max-w-full text-center md:text-left">
            <div className="w-fit max-w-full mx-auto md:mx-0 flex flex-col gap-2 text-center md:text-left">
              <h3 className="text-[16px] sm:text-[17px] md:text-[19px] font-bold leading-snug text-center md:text-left" style={{ margin: 0 }}>
                Editor : Sheikh Didarul Alam
              </h3>

              <h3 className="text-[16px] sm:text-[17px] md:text-[19px] font-bold leading-snug text-center md:text-left" style={{ margin: 0 }}>
                Publisher : Professor Jalal Uddin Ahmed
              </h3>
            </div>

            <p className="text-[14px] sm:text-[15px] md:text-[17px] text-gray-200 font-normal leading-relaxed text-center md:text-left">
              House 555, Muzgunni Mahasarak, Muzgunni Residential Area, Khulna-9000.
            </p>

            <p className="text-[13px] sm:text-[15px] md:text-[17px] text-gray-200 font-normal flex flex-wrap items-center justify-center md:justify-start gap-x-3 gap-y-1 leading-relaxed text-center md:text-left">
              <span>Mobile : 01794744579</span>
              <span className="whitespace-nowrap">E-mail : newspherebd24@gmail.com</span>
            </p>
          </div>
        </div>

        {/* Right spacer on desktop so centered text stays perfectly centered */}
        <div className="hidden lg:block lg:w-[260px] shrink-0" aria-hidden="true" />
      </div>

      {/* Bottom Copyright Section */}
      <div className="bg-[#2c3547] py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] border-t border-[#262f3d]">
        <div className="max-w-[1400px] mx-auto px-2.5 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-2 text-xs sm:text-sm text-gray-200 text-center md:text-left font-normal">
          <div>
            এই ওয়েবসাইটের কোনো লেখা, ছবি, অডিও, ভিডিও অনুমতি ছাড়া ব্যবহার বেআইনি।
          </div>

          <div className="whitespace-nowrap">
            © 2026 NEWSphere all rights reserved
          </div>
        </div>
      </div>
    </footer>
  );
}


