'use client';

import { useState, useEffect } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Star,
  X,
  Plus,
  Save,
  RotateCcw,
  GripVertical,
  Search,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import SafeImage from '@/components/safe-image';
import { useAdminLang } from '@/components/admin-lang-context';

interface NewsItem {
  id: string;
  title: string;
  slug: string;
  featuredImage?: string | null;
  category?: { id?: string; name: string; slug: string };
  publishedAt?: string | null;
  isPinned?: boolean;
}

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
}

const HOMEPAGE_CATEGORY_SLUGS = [
  'bangladesh',
  'khulnanchal',
  'motamot',
  'international',
  'economy',
  'education',
  'sports',
  'entertainment',
  'politics',
  'literature',
];

const toBn = (num: number | string) => {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/\d/g, (d) => bn[parseInt(d, 10)]);
};

export default function AdminReorderPage() {
  const { t, fmtNum } = useAdminLang();
  const [selectedCategory, setSelectedCategory] = useState<string>('top_news');
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [newsList, setNewsList] = useState<NewsItem[]>([]);
  const [poolNews, setPoolNews] = useState<NewsItem[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [poolSearch, setPoolSearch] = useState<string>('');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchReorderData = async (catSlug: string) => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/reorder?category=${encodeURIComponent(catSlug)}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok) {
        setCategories(data.categories || []);
        setNewsList(data.news || []);
        setPoolNews(data.poolNews || []);
        setSavedIds(data.savedIds || []);
        setHasUnsavedChanges(false);
      } else {
        setMessage({ type: 'error', text: data.error || t('Failed to load articles.', 'সংবাদ লোড করতে সমস্যা হয়েছে।') });
      }
    } catch {
      setMessage({ type: 'error', text: t('Could not connect to server.', 'সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে।') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReorderData(selectedCategory);
  }, [selectedCategory]);

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= newsList.length) return;
    const updated = [...newsList];
    const [moved] = updated.splice(index, 1);
    updated.splice(target, 0, { ...moved, isPinned: true });
    setNewsList(updated);
    setHasUnsavedChanges(true);
  };

  const makeLead = (index: number) => {
    if (index === 0) return;
    const updated = [...newsList];
    const [moved] = updated.splice(index, 1);
    updated.unshift({ ...moved, isPinned: true });
    setNewsList(updated);
    setHasUnsavedChanges(true);
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;
    const updated = [...newsList];
    const [moved] = updated.splice(draggedIndex, 1);
    updated.splice(index, 0, { ...moved, isPinned: true });
    setDraggedIndex(index);
    setNewsList(updated);
    setHasUnsavedChanges(true);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleQuickTopAction = async (newsId: string, action: 'top' | 'untop' | 'make_lead') => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'top_news',
          action,
          newsId,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ type: 'success', text: data.message });
        await fetchReorderData('top_news');
      } else {
        setMessage({ type: 'error', text: data.error || t('Action failed.', 'অ্যাকশন ব্যর্থ হয়েছে।') });
      }
    } catch {
      setMessage({ type: 'error', text: t('Server error occurred.', 'সার্ভারে সমস্যা হয়েছে।') });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOrder = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const newsIds = newsList.map((n) => n.id);
      const res = await fetch('/api/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: selectedCategory,
          newsIds,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ type: 'success', text: data.message || t('New order saved successfully!', 'নতুন ক্রম সফলভাবে সেভ হয়েছে!') });
        setHasUnsavedChanges(false);
        await fetchReorderData(selectedCategory);
      } else {
        setMessage({ type: 'error', text: data.error || t('Failed to save order.', 'সেভ করতে সমস্যা হয়েছে।') });
      }
    } catch {
      setMessage({ type: 'error', text: t('Could not connect to server.', 'সার্ভারে সংযোগ করতে সমস্যা হয়েছে।') });
    } finally {
      setSaving(false);
    }
  };

  const handleResetOrder = async () => {
    setConfirmReset(false);
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: selectedCategory,
          action: 'reset',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ type: 'success', text: data.message });
        await fetchReorderData(selectedCategory);
      } else {
        setMessage({ type: 'error', text: data.error || t('Reset failed.', 'রিসেট ব্যর্থ হয়েছে।') });
      }
    } catch {
      setMessage({ type: 'error', text: t('Server error occurred.', 'সার্ভারে সমস্যা হয়েছে।') });
    } finally {
      setSaving(false);
    }
  };

  const mainCategories = HOMEPAGE_CATEGORY_SLUGS
    .map((slug) => categories.find((c) => c.slug === slug))
    .filter(Boolean) as CategoryOption[];

  const otherCategories = categories.filter(
    (c) => !c.parentId && !HOMEPAGE_CATEGORY_SLUGS.includes(c.slug)
  );

  const isTopMode = selectedCategory === 'top_news';
  const pinnedIdSet = new Set(savedIds);

  const filteredPool = poolNews.filter((item) => {
    if (!poolSearch.trim()) return true;
    const q = poolSearch.toLowerCase().trim();
    return (
      item.title.toLowerCase().includes(q) ||
      (item.category?.name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Clean Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-[20px] sm:text-[22px] font-bold text-slate-900 tracking-tight">
            {t('Homepage Reorder & Top News', 'হোমপেজ রি-অর্ডার ও টপ নিউজ')}
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            {t(
              'Drag items or use Up/Down/Lead buttons to arrange homepage lead and category order.',
              'ড্র্যাগ করে বা ↑ / ↓ / লিড বাটন দিয়ে হোমপেজের প্রধান সংবাদ ও ক্যাটাগরির ক্রম সাজান।'
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full sm:w-64 bg-white border border-slate-200 rounded-lg px-3 py-2 text-[13px] font-semibold text-slate-800 focus:outline-none focus:border-[#0693FF]"
          >
            <option value="top_news">{t('★ Top News (Lead + 9)', '★ টপ নিউজ (হোমপেজ লিড + ৯টি)')}</option>
            <optgroup label={t('Homepage Categories', 'হোমপেজ ক্যাটাগরি')}>
              {mainCategories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </optgroup>
            {otherCategories.length > 0 && (
              <optgroup label={t('Other Categories', 'অন্যান্য ক্যাটাগরি')}>
                {otherCategories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              disabled={saving || loading}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[13px] font-medium rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw size={14} />
              <span>{t('Reset', 'রিসেট')}</span>
            </button>

            <button
              type="button"
              onClick={handleSaveOrder}
              disabled={saving || loading || newsList.length === 0}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 text-white text-[13px] font-semibold rounded-lg transition-colors disabled:opacity-50 cursor-pointer ${
                hasUnsavedChanges
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-[#031662] hover:bg-[#0693FF]'
              }`}
            >
              <Save size={14} />
              <span>
                {saving
                  ? t('Saving...', 'সেভ হচ্ছে...')
                  : hasUnsavedChanges
                  ? t('Save Changes', 'পরিবর্তন সেভ করুন')
                  : t('Save', 'সেভ করুন')}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Status Notice */}
      {message && (
        <div
          className={`px-4 py-3 rounded-xl border text-[13px] font-medium flex items-center justify-between gap-2 ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{message.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Active Ordered List */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <h2 className="text-[14.5px] font-bold text-slate-900">
              {isTopMode
                ? t(
                    `Selected Top News (${newsList.length}/10)`,
                    `সিলেক্ট করা টপ নিউজ (${fmtNum(newsList.length)}/১০টি)`
                  )
                : t(
                    `Category Order (${newsList.length})`,
                    `ক্যাটাগরি ক্রম (${fmtNum(newsList.length)}টি)`
                  )}
            </h2>
            {hasUnsavedChanges && (
              <span className="text-[11px] bg-amber-50 text-amber-800 border border-amber-200 font-semibold px-2 py-0.5 rounded-md">
                {t('Unsaved', 'সেভ করা হয়নি')}
              </span>
            )}
          </div>
          <span className="text-[12px] text-slate-500">
            {isTopMode
              ? t('Only articles in this list appear at the top of homepage', 'শুধু এই তালিকার নিউজই হোমপেজের টপে দেখাবে')
              : t('First 5 items appear in the homepage block', 'প্রথম ৫টি হোমপেজের ব্লকে দেখায়')}
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-[13px] text-slate-500">{t('Loading...', 'লোড হচ্ছে...')}</div>
        ) : newsList.length === 0 ? (
          <div className="p-10 text-center text-[13px] text-slate-500">
            {isTopMode
              ? t(
                  'No top news selected. Click "Add Top" or "Lead" below to pin articles.',
                  'কোনো টপ নিউজ সিলেক্ট করা নেই। নিচের তালিকা থেকে “Top করুন” বা “লিড” ক্লিক করে যোগ করুন।'
                )
              : t(
                  'No published articles found in this category.',
                  'এই ক্যাটাগরিতে কোনো প্রকাশিত সংবাদ পাওয়া যায়নি।'
                )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {newsList.map((item, index) => {
              const isLead = index === 0;
              const isPinned = isTopMode ? pinnedIdSet.has(item.id) || item.isPinned : item.isPinned;
              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragEnd={handleDragEnd}
                  className={`p-3 sm:px-4 flex flex-col sm:flex-row sm:items-center gap-3 transition cursor-grab active:cursor-grabbing ${
                    draggedIndex === index
                      ? 'bg-blue-50/60 ring-1 ring-[#0693FF]'
                      : isLead
                      ? 'bg-amber-50/30'
                      : 'hover:bg-slate-50/80'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                    <GripVertical size={16} className="text-slate-300 shrink-0 hidden sm:block" />

                    <div
                      className={`w-9 h-9 rounded-lg shrink-0 flex flex-col items-center justify-center font-bold text-[12px] tabular-nums ${
                        isLead
                          ? 'bg-rose-600 text-white'
                          : index < 5 || isTopMode
                          ? 'bg-[#031662] text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <span>{fmtNum(index + 1)}</span>
                      {isLead && <span className="text-[8.5px] leading-none">{t('LEAD', 'লিড')}</span>}
                    </div>

                    <div className="w-16 h-11 shrink-0 bg-slate-100 overflow-hidden border border-slate-200">
                      <SafeImage
                        src={item.featuredImage}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                        {item.category?.name && (
                          <span className="text-[11px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-medium">
                            {item.category.name}
                          </span>
                        )}
                        {isTopMode && (
                          <span
                            className={`text-[10.5px] font-semibold px-1.5 py-0.5 rounded ${
                              isPinned
                                ? 'bg-blue-50 text-[#031662] border border-blue-200'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {isPinned ? t('Pinned', 'পিন করা') : t('Auto', 'অটো')}
                          </span>
                        )}
                      </div>
                      <p className="text-[13.5px] sm:text-[14px] font-semibold text-slate-900 leading-snug break-words">
                        {item.title}
                      </p>
                    </div>
                  </div>

                  {/* Touch-friendly Controls */}
                  <div className="flex items-center justify-end gap-1.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <button
                      type="button"
                      onClick={() => moveItem(index, -1)}
                      disabled={index === 0}
                      title={t('Move up', 'উপরে তুলুন')}
                      className="p-2 sm:p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 text-slate-700 transition cursor-pointer"
                    >
                      <ArrowUp size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() => moveItem(index, 1)}
                      disabled={index === newsList.length - 1}
                      title={t('Move down', 'নিচে নামান')}
                      className="p-2 sm:p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 text-slate-700 transition cursor-pointer"
                    >
                      <ArrowDown size={14} />
                    </button>

                    {!isLead && (
                      <button
                        type="button"
                        onClick={() => makeLead(index)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[12px] font-semibold transition cursor-pointer"
                      >
                        <Star size={12} />
                        <span>{t('Lead', 'লিড')}</span>
                      </button>
                    )}

                    {isTopMode && pinnedIdSet.has(item.id) && (
                      <button
                        type="button"
                        onClick={() => handleQuickTopAction(item.id, 'untop')}
                        disabled={saving}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 text-[12px] font-semibold transition cursor-pointer"
                      >
                        <X size={12} />
                        <span>{t('Untop', 'আনটপ')}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* All Published News Pool (Top News Mode) */}
      {isTopMode && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-bold text-slate-900">
                {t('Pin / Unpin from Published Articles', 'সব প্রকাশিত সংবাদ থেকে Top / Untop করুন')}
              </h2>
              <p className="text-[12px] text-slate-500 mt-0.5">
                {t(
                  'Search any published article and add it to Top News or set it as Lead (#1).',
                  'যেকোনো সংবাদ খুঁজে ১ ক্লিকে টপ নিউজে যোগ অথবা প্রধান লিড করুন।'
                )}
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={poolSearch}
                onChange={(e) => setPoolSearch(e.target.value)}
                placeholder={t('Search headline or category...', 'শিরোনাম বা ক্যাটাগরি খুঁজুন...')}
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-[13px] focus:bg-white focus:outline-none focus:border-[#0693FF]"
              />
            </div>
          </div>

          <div className="max-h-[460px] overflow-y-auto divide-y divide-slate-100">
            {filteredPool.map((item) => {
              const isAlreadyTop = pinnedIdSet.has(item.id);
              const rankIndex = savedIds.indexOf(item.id);
              return (
                <div
                  key={`pool-${item.id}`}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50/80"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-14 h-9 shrink-0 bg-slate-100 overflow-hidden border border-slate-200">
                      <SafeImage
                        src={item.featuredImage}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.category?.name && (
                          <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                            {item.category.name}
                          </span>
                        )}
                        {isAlreadyTop && (
                          <span className="text-[10.5px] font-semibold bg-[#031662] text-white px-1.5 py-0.5 rounded tabular-nums">
                            {t(`TOP #${rankIndex + 1}`, `TOP #${fmtNum(rankIndex + 1)}`)}
                          </span>
                        )}
                      </div>
                      <p className="text-[13.5px] font-medium text-slate-800 mt-0.5 break-words">
                        {item.title}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 justify-end">
                    {rankIndex !== 0 && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleQuickTopAction(item.id, 'make_lead')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[12px] font-semibold transition cursor-pointer"
                      >
                        <Star size={12} />
                        <span>{t('Lead (#1)', 'লিড (#১)')}</span>
                      </button>
                    )}

                    {isAlreadyTop ? (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleQuickTopAction(item.id, 'untop')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-700 text-[12px] font-semibold transition cursor-pointer"
                      >
                        <X size={12} />
                        <span>{t('Untop', 'আনটপ')}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleQuickTopAction(item.id, 'top')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#031662] hover:bg-[#0693FF] text-white text-[12px] font-semibold transition cursor-pointer"
                      >
                        <Plus size={12} />
                        <span>{t('Add Top', 'Top করুন')}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Clean Reset Confirmation Modal */}
      {confirmReset && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setConfirmReset(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4"
          >
            <h3 className="text-[16px] font-bold text-slate-900">{t('Reset order?', 'ক্রম রিসেট করবেন?')}</h3>
            <p className="text-[13.5px] text-slate-600">
              {t(
                'Manual ordering for this section will be cleared and revert to latest published time.',
                'এই সেকশনের ম্যানুয়াল ক্রম রিসেট হয়ে সর্বশেষ সময় অনুযায়ী সাজানো হবে।'
              )}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-4 py-2 text-[13px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {t('Cancel', 'বাতিল')}
              </button>
              <button
                type="button"
                onClick={handleResetOrder}
                className="px-4 py-2 text-[13px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
              >
                {t('Reset Order', 'রিসেট করুন')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
