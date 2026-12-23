'use client';

import { useEffect, useState } from 'react';
import { Sparkles, Play, Loader2 } from 'lucide-react';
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
        setFeedback(isNowOn ? 'হোমপেজে সেলিব্রেশন চালু করা হয়েছে' : 'সেলিব্রেশন বন্ধ করা হয়েছে');
        if (isNowOn) {
          setPreviewKey((k) => k + 1);
          setPreviewing(true);
        }
      } else {
        setFeedback('সেভ করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।');
      }
    } catch {
      setFeedback('সার্ভারে সংযোগ করা যায়নি।');
    } finally {
      setSaving(false);
    }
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

      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
              enabled
                ? 'bg-[#031662] text-amber-300 border-[#031662]'
                : 'bg-slate-50 text-slate-500 border-slate-200'
            }`}
          >
            <Sparkles size={17} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13.5px] font-semibold text-slate-900">
                উদ্বোধন সেলিব্রেশন অ্যানিমেশন
              </span>
              {!loading && (
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                    enabled
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {enabled ? 'চালু আছে' : 'বন্ধ আছে'}
                </span>
              )}
            </div>
            <p className="text-[12px] text-slate-500 truncate">
              {feedback || 'চালু করলে হোমপেজ ওপেন হওয়ার সাথে সাথে জরি ও তারাবাজির অ্যানিমেশন দেখাবে।'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setPreviewKey((k) => k + 1);
              setPreviewing(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 transition-colors cursor-pointer"
          >
            <Play size={13} className="text-[#0693FF]" />
            <span>প্রিভিউ</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={handleToggle}
            disabled={loading || saving}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
              enabled ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
            title={enabled ? 'বন্ধ করুন' : 'চালু করুন'}
          >
            <span
              className={`inline-flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-xs transition-transform ${
                enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            >
              {saving && <Loader2 size={11} className="animate-spin text-slate-500" />}
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
