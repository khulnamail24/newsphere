'use client';

import { useEffect, useState } from 'react';
import { Sparkles, Play, Loader2, CheckCircle2, Power } from 'lucide-react';
import LaunchCelebration from './launch-celebration';

export default function AdminCelebrationToggle() {
  const [enabled, setEnabled] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [previewKey, setPreviewKey] = useState<number>(0);
  const [previewing, setPreviewing] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/celebration', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setEnabled(Boolean(data?.enabled));
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleToggle = async () => {
    if (saving) return;
    const nextState = !enabled;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/celebration', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: nextState }),
      });
      if (res.ok) {
        const data = await res.json();
        const isNowOn = Boolean(data?.enabled);
        setEnabled(isNowOn);
        setFeedback(
          isNowOn
            ? 'সেলিব্রেশন অ্যানিমেশন চালু হয়েছে! এখন ওয়েবসাইট ওপেন করলেই জরি ও তারাবাজি দেখাবে।'
            : 'সেলিব্রেশন অ্যানিমেশন বন্ধ করা হয়েছে।'
        );
        if (isNowOn) {
          setPreviewKey((k) => k + 1);
          setPreviewing(true);
        }
      } else {
        setFeedback('পরিবর্তন সেভ করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।');
      }
    } catch {
      setFeedback('সার্ভারে সংযোগ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const triggerPreview = () => {
    setPreviewKey((k) => k + 1);
    setPreviewing(true);
  };

  return (
    <>
      {previewing && (
        <LaunchCelebration
          key={previewKey}
          forcePlay
          onComplete={() => setPreviewing(false)}
        />
      )}

      <div
        className={`rounded-2xl p-4 sm:p-5 border transition-all duration-200 shadow-2xs ${
          enabled
            ? 'bg-gradient-to-r from-[#031662]/[0.06] via-[#0693FF]/[0.08] to-amber-50 border-[#0693FF]/40'
            : 'bg-white border-slate-300'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition ${
                enabled
                  ? 'bg-gradient-to-br from-[#031662] to-[#0693FF] text-amber-300 shadow-md'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              <Sparkles size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-black text-base text-slate-900">
                  উদ্বোধন সেলিব্রেশন (জরি ও তারাবাজি অ্যানিমেশন)
                </h3>
                {!loading && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${
                      enabled
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        enabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                      }`}
                    />
                    {enabled ? 'চালু আছে (ON)' : 'বন্ধ আছে (OFF)'}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-0.5">
                এটি ON করলে ওয়েবসাইট ওপেন করার সাথে সাথেই দুই পাশ থেকে তারাবাজির ফুলকি ও উপর থেকে রঙিন জরি পড়বে।
              </p>
              {feedback && (
                <p className="text-xs font-bold text-[#031662] mt-1.5 flex items-center gap-1">
                  <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                  <span>{feedback}</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={triggerPreview}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 transition cursor-pointer"
            >
              <Play size={15} className="text-[#0693FF]" />
              <span>প্রিভিউ</span>
            </button>

            <button
              type="button"
              onClick={handleToggle}
              disabled={loading || saving}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition shadow-sm cursor-pointer disabled:opacity-60 ${
                enabled
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Power size={16} />
              )}
              <span>{enabled ? 'বন্ধ করুন (OFF)' : 'চালু করুন (ON)'}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
