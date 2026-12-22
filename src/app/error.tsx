'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[App ErrorBoundary]', error);

    // Auto-recover once if a stale Next.js chunk or deploy mismatch caused this error
    const msg = String(error?.message || '');
    const isChunkOrDeployError =
      error?.name === 'ChunkLoadError' ||
      /Loading chunk|ChunkLoadError|Failed to fetch dynamically imported module|Importing a module script failed/i.test(msg);

    if (isChunkOrDeployError && typeof window !== 'undefined') {
      const key = 'ns_chunk_reload_ts';
      const last = Number(sessionStorage.getItem(key) || '0');
      if (Date.now() - last > 15000) {
        sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    }
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-white px-4 py-16 font-sans">
      <div className="max-w-md w-full text-center space-y-4 border border-slate-200 p-6 bg-slate-50">
        <h2 className="text-xl font-bold text-[#031662]">
          পেজটি লোড করতে সাময়িক সমস্যা হয়েছে
        </h2>
        <p className="text-sm text-slate-600">
          নতুন আপডেট বা নেটওয়ার্ক সমস্যার কারণে এটি হতে পারে। নিচের বাটনে ক্লিক করে পেজটি রিলোড করুন।
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-[#031662] hover:bg-[#0693FF] text-white font-bold text-sm px-5 py-2.5 transition cursor-pointer"
          >
            পেজ রিলোড করুন
          </button>
          <button
            type="button"
            onClick={() => reset()}
            className="bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-sm px-5 py-2.5 transition cursor-pointer"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      </div>
    </div>
  );
}
