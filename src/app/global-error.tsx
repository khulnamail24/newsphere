'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[GlobalError]', error);

    const msg = String(error?.message || '');
    const isChunkOrDeployError =
      error?.name === 'ChunkLoadError' ||
      /Loading chunk|ChunkLoadError|Failed to fetch dynamically imported module|Importing a module script failed/i.test(msg);

    if (isChunkOrDeployError && typeof window !== 'undefined') {
      const key = 'ns_global_reload_ts';
      const last = Number(sessionStorage.getItem(key) || '0');
      if (Date.now() - last > 15000) {
        sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    }
  }, [error]);

  return (
    <html lang="bn">
      <body className="min-h-screen flex items-center justify-center bg-white px-4 font-sans text-slate-900">
        <div className="max-w-md w-full text-center space-y-4 border border-slate-200 p-6 bg-slate-50">
          <h2 className="text-xl font-bold text-[#031662]">
            পেজটি লোড করতে সাময়িক সমস্যা হয়েছে
          </h2>
          <p className="text-sm text-slate-600">
            ওয়েবসাইট আপডেট হওয়ার পর পুরোনো ক্যাশ থেকে এটি হতে পারে। পেজটি রিলোড করলেই ঠিক হয়ে যাবে।
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="bg-[#031662] text-white font-bold text-sm px-5 py-2.5 cursor-pointer"
            >
              পেজ রিলোড করুন
            </button>
            <button
              type="button"
              onClick={() => reset()}
              className="bg-white text-slate-800 border border-slate-300 font-bold text-sm px-5 py-2.5 cursor-pointer"
            >
              আবার চেষ্টা করুন
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
