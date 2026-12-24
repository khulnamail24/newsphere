'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Radio,
  Newspaper,
  X,
} from 'lucide-react';
import { useAdminLang } from '@/components/admin-lang-context';

export default function BreakingNewsAdminPage() {
  const { t, fmtNum } = useAdminLang();
  const [isActive, setIsActive] = useState<boolean>(false);
  const [titles, setTitles] = useState<string[]>(['']);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchTickerConfig();
  }, []);

  const fetchTickerConfig = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/breaking-news', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        setIsActive(Boolean(data.isActive));
        if (Array.isArray(data.titles) && data.titles.length > 0) {
          setTitles(data.titles);
        } else {
          setTitles(['']);
        }
      } else {
        setMessage({
          type: 'error',
          text: data.error || t('Failed to load configuration.', 'কনফিগারেশন লোড করতে সমস্যা হয়েছে।'),
        });
      }
    } catch {
      setMessage({
        type: 'error',
        text: t('Could not connect to server.', 'সার্ভারের সাথে সংযোগ করা যায়নি।'),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTitleChange = (index: number, value: string) => {
    const updated = [...titles];
    updated[index] = value;
    setTitles(updated);
  };

  const handleAddTitle = () => {
    setTitles([...titles, '']);
  };

  const handleRemoveTitle = (index: number) => {
    if (titles.length === 1) {
      setTitles(['']);
      return;
    }
    setTitles(titles.filter((_, i) => i !== index));
  };

  const moveTitle = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= titles.length) return;
    const updated = [...titles];
    [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
    setTitles(updated);
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const cleanTitles = titles.map((t) => t.trim()).filter(Boolean);
      const res = await fetch('/api/breaking-news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isActive,
          titles: cleanTitles,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({
          type: 'success',
          text: data.message || t('Breaking news ticker saved!', 'ব্রেকিং নিউজ সেভ হয়েছে!'),
        });
        setTitles(cleanTitles.length > 0 ? cleanTitles : ['']);
      } else {
        setMessage({
          type: 'error',
          text: data.error || t('Failed to save changes.', 'সেভ করতে সমস্যা হয়েছে।'),
        });
      }
    } catch {
      setMessage({
        type: 'error',
        text: t('Network error occurred.', 'নেটওয়ার্ক সমস্যা হয়েছে।'),
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center">
        <div className="flex flex-col items-center gap-2.5 text-slate-500">
          <div className="w-7 h-7 border-2 border-slate-300 border-t-[#031662] rounded-full animate-spin" />
          <span className="text-[13px]">{t('Loading breaking news settings...', 'ব্রেকিং নিউজ সেটিংস লোড হচ্ছে...')}</span>
        </div>
      </div>
    );
  }

  const activeTitles = titles.filter((t) => t.trim().length > 0);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-[20px] sm:text-[22px] font-bold text-slate-900 tracking-tight">
            {t('Breaking News Ticker', 'ব্রেকিং নিউজ টিকার')}
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            {t(
              'Enable or disable custom breaking headlines in the top scrolling ticker.',
              'হোমপেজের উপরের “সর্বশেষ” স্ক্রলিং বারে কাস্টম ব্রেকিং শিরোনাম চালু বা বন্ধ করুন।'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#031662] hover:bg-[#0693FF] text-white text-[13px] font-semibold px-5 py-2.5 rounded-lg transition-colors disabled:opacity-50 cursor-pointer shrink-0"
        >
          <Save size={15} />
          <span>{saving ? t('Saving...', 'সেভ হচ্ছে...') : t('Save Changes', 'পরিবর্তন সেভ করুন')}</span>
        </button>
      </div>

      {/* Feedback Toast */}
      {message && (
        <div
          className={`px-4 py-3 rounded-xl border text-[13px] font-medium flex items-center justify-between gap-3 ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? (
              <CheckCircle2 size={16} className="shrink-0" />
            ) : (
              <AlertCircle size={16} className="shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Mode Selection */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => setIsActive(true)}
          className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
            isActive
              ? 'bg-white border-[#0693FF] ring-1 ring-[#0693FF]/30'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center border ${
                  isActive
                    ? 'bg-[#031662] text-white border-[#031662]'
                    : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}
              >
                <Radio size={17} />
              </div>
              <div>
                <div className="text-[14px] font-bold text-slate-900">{t('Custom Breaking Active', 'কাস্টম ব্রেকিং চালু')}</div>
                <div className="text-[12px] text-slate-500">{t('Lines below will scroll live', 'নিচের লেখাগুলো স্ক্রল হবে')}</div>
              </div>
            </div>
            <span
              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                isActive ? 'border-[#0693FF]' : 'border-slate-300'
              }`}
            >
              {isActive && <span className="w-2 h-2 rounded-full bg-[#0693FF]" />}
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setIsActive(false)}
          className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
            !isActive
              ? 'bg-white border-[#031662] ring-1 ring-[#031662]/25'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center border ${
                  !isActive
                    ? 'bg-[#031662] text-white border-[#031662]'
                    : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}
              >
                <Newspaper size={17} />
              </div>
              <div>
                <div className="text-[14px] font-bold text-slate-900">{t('Marked Breaking Posts Only', 'শুধু মার্ক করা ব্রেকিং পোস্ট')}</div>
                <div className="text-[12px] text-slate-500">{t('Custom ticker stays hidden', 'কাস্টম টিকার বন্ধ থাকবে')}</div>
              </div>
            </div>
            <span
              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                !isActive ? 'border-[#031662]' : 'border-slate-300'
              }`}
            >
              {!isActive && <span className="w-2 h-2 rounded-full bg-[#031662]" />}
            </span>
          </div>
        </button>
      </div>

      {/* Authentic NEWSphere Live Preview */}
      {isActive && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-slate-600">{t('Live Preview', 'লাইভ প্রিভিউ')}</span>
            <span className="font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md tabular-nums">
              {t(`${activeTitles.length} active headlines`, `${fmtNum(activeTitles.length)}টি সক্রিয় শিরোনাম`)}
            </span>
          </div>
          <div className="flex items-stretch overflow-hidden border border-[#93caff]">
            <div className="bg-[#031662] text-white px-3.5 py-1.5 text-[14px] font-semibold shrink-0 flex items-center">
              সর্বশেষ
            </div>
            <div className="bg-[#c2e2ff] text-black flex-1 overflow-x-auto whitespace-nowrap px-3 py-1.5 flex items-center gap-4 text-[14px]">
              {activeTitles.length > 0 ? (
                activeTitles.map((tItem, idx) => (
                  <span key={idx} className="inline-flex items-center gap-3">
                    {idx > 0 && <span className="text-[#031662] text-[10px]">◆</span>}
                    <span>{tItem}</span>
                  </span>
                ))
              ) : (
                <span className="text-slate-600 text-[13px]">{t('No headline entered yet', 'কোনো শিরোনাম লেখা হয়নি')}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Custom Headline Inputs */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-bold text-slate-900">{t('Custom Breaking Headlines', 'কাস্টম ব্রেকিং শিরোনাম')}</h2>
            <p className="text-[12px] text-slate-500">{t('Only the headlines entered below will scroll in the ticker.', 'যে শিরোনামগুলো লিখবেন ঠিক সেগুলোই টিকারে চলবে।')}</p>
          </div>
          <button
            type="button"
            onClick={handleAddTitle}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#031662] bg-slate-100 hover:bg-slate-200 border border-slate-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>{t('Add Headline', 'নতুন লাইন যোগ করুন')}</span>
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-2.5">
          {titles.map((title, index) => (
            <div
              key={index}
              className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200"
            >
              <div className="flex flex-col gap-0.5 shrink-0">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moveTitle(index, 'up')}
                  className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-25 cursor-pointer"
                  title={t('Move up', 'উপরে নিন')}
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  disabled={index === titles.length - 1}
                  onClick={() => moveTitle(index, 'down')}
                  className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-25 cursor-pointer"
                  title={t('Move down', 'নিচে নিন')}
                >
                  <ArrowDown size={13} />
                </button>
              </div>

              <span className="text-[12px] font-semibold text-slate-400 w-5 text-center tabular-nums shrink-0">
                {fmtNum(index + 1)}
              </span>

              <input
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(index, e.target.value)}
                placeholder={t('Enter breaking news headline...', 'ব্রেকিং নিউজের শিরোনাম লিখুন...')}
                className="flex-1 min-w-0 bg-white border border-slate-200 rounded-lg px-3 py-2 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0693FF]"
              />

              <button
                type="button"
                onClick={() => handleRemoveTitle(index)}
                title={t('Remove', 'মুছুন')}
                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        <div className="px-4 sm:px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={handleAddTitle}
            className="inline-flex items-center justify-center gap-1.5 text-[13px] font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 px-4 py-2 rounded-lg transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>{t('Add Another Line', 'আরও একটি লাইন')}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 bg-[#031662] hover:bg-[#0693FF] text-white text-[13px] font-semibold px-6 py-2 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Save size={15} />
            <span>{saving ? t('Saving...', 'সেভ হচ্ছে...') : t('Save', 'সেভ করুন')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
