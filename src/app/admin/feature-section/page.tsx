'use client';

import { useSession } from 'next-auth/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Save,
  Search,
  Star,
  ArrowUp,
  ArrowDown,
  X,
  Plus,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Loader2,
  Eye,
  EyeOff,
  ExternalLink,
  Palette,
  LayoutTemplate,
  Sparkles,
  AlignLeft,
  AlignCenter,
  AlignRight,
} from 'lucide-react';
import { AdminPageHeader, useAdminLang } from '@/components/admin-lang-context';
import type {
  FeaturePosition,
  FeatureSectionConfig,
  FeatureTitleAlign,
} from '@/lib/feature-section';

interface NewsLite {
  id: string;
  title: string;
  slug: string;
  featuredImage?: string | null;
  publishedAt?: string | null;
  createdAt?: string | null;
  categoryId: string;
  subCategoryId?: string | null;
  category: { id: string; name: string; slug: string };
  subCategory?: { id: string; name: string; slug: string } | null;
  author?: { name: string };
}

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
}

const ALLOWED_ROLES = ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'SUB_EDITOR'];

const HEADER_COLOR_PRESETS = [
  { hex: '#031662', label: 'Navy' },
  { hex: '#043096', label: 'Royal Blue' },
  { hex: '#0565d6', label: 'NEWSphere Blue' },
  { hex: '#02474d', label: 'Teal' },
  { hex: '#991b1b', label: 'Crimson' },
  { hex: '#1e293b', label: 'Slate' },
  { hex: '#dbeeff', label: 'Sky Light' },
  { hex: '#ffffff', label: 'White' },
];

const HEADER_TEXT_COLOR_PRESETS = [
  { hex: '#ffffff', label: 'White' },
  { hex: '#000000', label: 'Black' },
  { hex: '#031662', label: 'Navy' },
  { hex: '#0565d6', label: 'Blue' },
  { hex: '#facc15', label: 'Yellow' },
  { hex: '#dc2626', label: 'Red' },
];

const FONT_SIZE_PRESETS = [
  { size: 22, en: 'Small', bn: 'ছোট' },
  { size: 28, en: 'Medium', bn: 'মাঝারি' },
  { size: 34, en: 'Large', bn: 'বড়' },
  { size: 40, en: 'XL', bn: 'খুব বড়' },
];

const BG_COLOR_PRESETS = [
  { hex: '#f6f4ff', label: 'New Year Tint' },
  { hex: '#f4f8ff', label: 'Ice Blue' },
  { hex: '#f8fafc', label: 'Soft Gray' },
  { hex: '#f3f7f6', label: 'Mint Tint' },
  { hex: '#fffbeb', label: 'Warm Gold' },
  { hex: '#ffffff', label: 'Pure White' },
];

const BORDER_COLOR_PRESETS = [
  { hex: '#3b2d96', label: 'New Year Indigo' },
  { hex: '#031662', label: 'Navy' },
  { hex: '#000000', label: 'Black' },
  { hex: '#be185d', label: 'Magenta' },
  { hex: '#991b1b', label: 'Crimson' },
  { hex: '#cbd5e1', label: 'Soft Gray' },
];

const THEME_PRESETS: Array<{
  id: string;
  en: string;
  bn: string;
  headerBgColor: string;
  headerGradient: string;
  headerTextColor: string;
  sectionBgColor: string;
  borderColor: string;
}> = [
  {
    id: 'newyear2027',
    en: 'New Year 2027',
    bn: 'নববর্ষ ২০২৭',
    headerBgColor: '#3b2d96',
    headerGradient: 'linear-gradient(90deg, #be185d 0%, #3b2d96 50%, #0284c7 100%)',
    headerTextColor: '#ffffff',
    sectionBgColor: '#f6f4ff',
    borderColor: '#3b2d96',
  },
  {
    id: 'newsphere',
    en: 'NEWSphere Blue',
    bn: 'NEWSphere ব্লু',
    headerBgColor: '#031662',
    headerGradient: 'linear-gradient(90deg, #031662 0%, #043096 55%, #0565d6 100%)',
    headerTextColor: '#ffffff',
    sectionBgColor: '#f4f8ff',
    borderColor: '#031662',
  },
  {
    id: 'classic',
    en: 'Classic Dark',
    bn: 'ক্লাসিক কালো',
    headerBgColor: '#1e293b',
    headerGradient: '',
    headerTextColor: '#ffffff',
    sectionBgColor: '#f4f8ff',
    borderColor: '#000000',
  },
  {
    id: 'gold_crimson',
    en: 'Gold & Crimson',
    bn: 'লাল ও সোনালি',
    headerBgColor: '#991b1b',
    headerGradient: 'linear-gradient(90deg, #991b1b 0%, #b45309 55%, #d97706 100%)',
    headerTextColor: '#ffffff',
    sectionBgColor: '#fffbeb',
    borderColor: '#991b1b',
  },
];

const POSITION_OPTIONS: Array<{ value: FeaturePosition; en: string; bn: string }> = [
  {
    value: 'below_breaking',
    en: 'Below Breaking News (Full Width · Recommended)',
    bn: 'ব্রেকিং নিউজের ঠিক নিচে (ফুল-উইডথ · সাজেস্টেড)',
  },
  {
    value: 'after_hero',
    en: 'Below Top News Hero',
    bn: 'টপ নিউজ হিরোর নিচে',
  },
  {
    value: 'after_bangladesh_khulna',
    en: 'After Bangladesh & Khulnanchal',
    bn: 'বাংলাদেশ ও খুলনাঞ্চলের পরে',
  },
  {
    value: 'after_economy_education',
    en: 'After Economy & Education',
    bn: 'অর্থনীতি ও শিক্ষার পরে',
  },
  {
    value: 'before_photo_gallery',
    en: 'Above Photo Gallery',
    bn: 'ছবি গ্যালারির আগে',
  },
  {
    value: 'full_width_before_video',
    en: 'Full Width Above Video Section',
    bn: 'ভিডিও সেকশনের উপরে (ফুল-উইডথ)',
  },
];

const BN_SLOT_NUMS = ['১', '২', '৩', '৪', '৫'];

const DEFAULT_CONFIG: FeatureSectionConfig = {
  title: 'ফিচার',
  subtitle: '',
  isActive: true,
  position: 'below_breaking',
  headerBgColor: '#031662',
  headerGradient: '',
  headerTextColor: '#ffffff',
  headerFontSize: 28,
  headerTextAlign: 'center',
  sectionBgColor: '#f4f8ff',
  borderColor: '#000000',
  linkSlug: 'feature',
  autoFillFromCategory: true,
  showLeadExcerpt: true,
  newsIds: [],
};

export default function AdminFeatureSectionPage() {
  const { data: session, status } = useSession();
  const { t, fmtNum, fmtDate } = useAdminLang();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [config, setConfig] = useState<FeatureSectionConfig>(DEFAULT_CONFIG);
  const [selectedNews, setSelectedNews] = useState<NewsLite[]>([]);
  const [featureCategoryPosts, setFeatureCategoryPosts] = useState<NewsLite[]>([]);
  const [poolNews, setPoolNews] = useState<NewsLite[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [listTab, setListTab] = useState<'feature' | 'all'>('feature');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const role = (session?.user as { role?: string } | undefined)?.role || '';
  const isAuthorized = ALLOWED_ROLES.includes(role);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/feature-section', { cache: 'no-store' });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to load feature section settings.');
      }
      const data = await res.json();
      setConfig(data.config || DEFAULT_CONFIG);
      setSelectedNews(Array.isArray(data.selectedNews) ? data.selectedNews : []);
      setFeatureCategoryPosts(
        Array.isArray(data.featureCategoryPosts) ? data.featureCategoryPosts : []
      );
      setPoolNews(Array.isArray(data.poolNews) ? data.poolNews : []);
      setCategories(Array.isArray(data.categories) ? data.categories : []);
      setDirty(false);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to load feature section settings.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session && isAuthorized) {
      void fetchData();
    } else if (status !== 'loading') {
      setLoading(false);
    }
  }, [session, isAuthorized, status, fetchData]);

  const updateConfig = <K extends keyof FeatureSectionConfig>(
    key: K,
    value: FeatureSectionConfig[K]
  ) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSuccess('');
  };

  const selectedIds = useMemo(() => selectedNews.map((n) => n.id), [selectedNews]);

  const handleAddNews = (item: NewsLite, asLead = false) => {
    setSuccess('');
    setSelectedNews((prev) => {
      const without = prev.filter((x) => x.id !== item.id);
      if (asLead) {
        return [item, ...without].slice(0, 5);
      }
      if (prev.some((x) => x.id === item.id)) {
        return prev;
      }
      if (prev.length >= 5) {
        setError(
          t(
            'All 5 slots are full. Remove an article first or click "Set Lead" to replace slot 1.',
            '৫টি স্লটই পূর্ণ আছে। নতুন নিউজ যোগ করতে আগে একটি সরান অথবা "লিড করুন" ক্লিক করুন।'
          )
        );
        return prev;
      }
      return [...prev, item];
    });
    setDirty(true);
  };

  const handleRemoveNews = (id: string) => {
    setSelectedNews((prev) => prev.filter((x) => x.id !== id));
    setDirty(true);
    setSuccess('');
  };

  const handleMakeLead = (id: string) => {
    setSelectedNews((prev) => {
      const target = prev.find((x) => x.id === id);
      if (!target) return prev;
      return [target, ...prev.filter((x) => x.id !== id)];
    });
    setDirty(true);
    setSuccess('');
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    setSelectedNews((prev) => {
      const nextIdx = index + delta;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[nextIdx];
      copy[nextIdx] = temp;
      return copy;
    });
    setDirty(true);
    setSuccess('');
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const payload: FeatureSectionConfig = {
        ...config,
        newsIds: selectedNews.map((n) => n.id).slice(0, 5),
      };

      const res = await fetch('/api/admin/feature-section', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save changes.');
      }
      setConfig(data.config || payload);
      setDirty(false);
      setSuccess(
        t(
          'Feature section saved and published to the homepage!',
          'ফিচার সেকশন সফলভাবে সেভ ও হোমপেজে লাইভ করা হয়েছে!'
        )
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : t('Failed to save feature section.', 'ফিচার সেকশন সেভ করা যায়নি।')
      );
    } finally {
      setSaving(false);
    }
  };

  const activeSourceList = listTab === 'feature' ? featureCategoryPosts : poolNews;

  const filteredPool = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeSourceList.filter((item) => {
      if (listTab === 'all' && categoryFilter !== 'ALL') {
        const matchesCat =
          item.categoryId === categoryFilter || item.subCategoryId === categoryFilter;
        if (!matchesCat) return false;
      }
      if (q) {
        const inTitle = item.title.toLowerCase().includes(q);
        const inCat = item.category?.name?.toLowerCase().includes(q) || false;
        if (!inTitle && !inCat) return false;
      }
      return true;
    });
  }, [activeSourceList, listTab, searchQuery, categoryFilter]);

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-7 w-7 border-2 border-slate-200 border-t-[#031662]" />
      </div>
    );
  }

  if (!session || !isAuthorized) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto my-12">
        <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center mx-auto mb-3 border border-rose-100">
          <ShieldAlert size={22} />
        </div>
        <h2 className="text-[16px] font-bold text-slate-900">
          {t('Unauthorized Access', 'অননুমোদিত প্রবেশ')}
        </h2>
        <p className="text-[13px] text-slate-500 mt-1">
          {t(
            'Only Editors, Sub-Editors, Admins, and Super Admins can manage the Feature section.',
            'শুধুমাত্র এডিটর, সাব-এডিটর ও অ্যাডমিনরা ফিচার সেকশন পরিচালনা করতে পারবেন।'
          )}
        </p>
      </div>
    );
  }

  const slotLead = selectedNews[0] || null;
  const sideSlots = [1, 2, 3, 4].map((idx) => ({
    idx,
    item: selectedNews[idx] || null,
  }));

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <AdminPageHeader
          enTitle="Feature Section"
          bnTitle="ফিচার সেকশন"
          enSubtitle="Design the homepage Feature banner, pick the Lead story (1) and 4 side cards (2–5), and control visibility & placement."
          bnSubtitle="হোমপেজের ফিচার ব্যানার, লিড নিউজ (১) ও পাশের ৪টি কার্ড (২–৫), রঙ এবং অবস্থান এখান থেকেই নিয়ন্ত্রণ করুন।"
        />

        <div className="flex items-center gap-2 flex-wrap">
          {/* ON / OFF Toggle */}
          <button
            type="button"
            onClick={() => updateConfig('isActive', !config.isActive)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[13px] font-semibold border transition-colors ${
              config.isActive
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
          >
            {config.isActive ? <Eye size={15} /> : <EyeOff size={15} />}
            {config.isActive ? t('Visible: ON', 'দৃশ্যমান: চালু') : t('Visible: OFF', 'দৃশ্যমান: বন্ধ')}
          </button>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[13px] font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            <ExternalLink size={14} />
            {t('View Site', 'সাইট দেখুন')}
          </a>

          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-semibold text-white bg-[#031662] hover:bg-[#05238f] transition-colors disabled:opacity-60 shadow-xs"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            {saving
              ? t('Saving...', 'সেভ হচ্ছে...')
              : dirty
                ? t('Save Changes *', 'সেভ করুন *')
                : t('Save Changes', 'সেভ করুন')}
          </button>
        </div>
      </div>

      {/* Feedback Banners */}
      {error && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[13px]">
          <AlertCircle size={17} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[13px]">
          <CheckCircle2 size={17} className="shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {/* Visual 5-Slot Wireframe Editor */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <LayoutTemplate size={17} className="text-[#031662]" />
            <h3 className="text-[14px] font-bold text-slate-900">
              {t('Live 5-Slot Layout Preview & Order', '৫টি স্লটের লাইভ লেআউট প্রিভিউ ও অর্ডার')}
            </h3>
          </div>
          <span className="text-[12px] text-slate-500">
            {t(
              `${selectedNews.length} / 5 articles selected`,
              `${fmtNum(selectedNews.length)} / ${fmtNum(5)} টি নিউজ নির্বাচিত`
            )}
          </span>
        </div>

        {loading ? (
          <div className="h-[300px] bg-slate-100 rounded-lg animate-pulse" />
        ) : (
          <div
            style={{
              backgroundColor: config.sectionBgColor || '#f4f8ff',
              borderColor: config.borderColor || '#000000',
            }}
            className="border-2 rounded-none overflow-hidden"
          >
            {/* Full-Width Top Banner Preview */}
            <div
              style={{
                background: config.headerGradient || config.headerBgColor || '#031662',
                color: config.headerTextColor || '#ffffff',
              }}
              className={`w-full rounded-none px-4 py-2 ${
                config.headerTextAlign === 'left'
                  ? 'text-left'
                  : config.headerTextAlign === 'right'
                    ? 'text-right'
                    : 'text-center'
              }`}
            >
              <div
                style={{
                  fontSize: `${config.headerFontSize || 28}px`,
                  color: config.headerTextColor || '#ffffff',
                }}
                className="font-bold leading-tight inline-flex items-center gap-2"
              >
                {config.headerGradient && (
                  <span aria-hidden="true" className="text-amber-300 text-[0.7em]">✦</span>
                )}
                <span>{config.title || 'ফিচার'}</span>
                {config.headerGradient && (
                  <span aria-hidden="true" className="text-amber-300 text-[0.7em]">✦</span>
                )}
              </div>
              {config.subtitle && (
                <div
                  style={{ color: config.headerTextColor || '#ffffff' }}
                  className="text-[12px] opacity-85 mt-0.5"
                >
                  {config.subtitle}
                </div>
              )}
            </div>

            {/* 5-Slot Grid matching user sketch */}
            <div className="p-3 sm:p-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
              {/* Slot (1): Feature Lead (Right on desktop, first on mobile) */}
              <div className="lg:col-span-6 order-1 lg:order-2">
                {slotLead ? (
                  <div className="h-full bg-white border-2 border-[#031662]/30 rounded-lg overflow-hidden flex flex-col">
                    <div className="relative aspect-[16/9] bg-slate-100 overflow-hidden">
                      <img
                        src={slotLead.featuredImage || '/default-news.jpg?v=2'}
                        alt={slotLead.title}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#031662] text-white text-[11px] font-bold shadow-sm">
                        <Sparkles size={11} />
                        {t('Slot 1 · Feature Lead', 'ফিচার লিড · ১')}
                      </span>
                    </div>
                    <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                      <div>
                        <p className="text-[14px] font-bold text-slate-900 line-clamp-2">
                          {slotLead.title}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">
                          {slotLead.category?.name}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => handleMove(0, 1)}
                          disabled={selectedNews.length < 2}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-slate-200 hover:bg-slate-50 text-slate-700 disabled:opacity-40"
                        >
                          <ArrowDown size={12} />
                          {t('Move to #2', '২ নং এ নিন')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveNews(slotLead.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                        >
                          <X size={12} />
                          {t('Remove', 'সরান')}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-full min-h-[210px] border-2 border-dashed border-slate-300 rounded-lg bg-white/70 flex flex-col items-center justify-center p-6 text-center">
                    <div className="w-10 h-10 rounded-full bg-[#031662]/10 text-[#031662] font-bold flex items-center justify-center mb-2">
                      {t('1', '১')}
                    </div>
                    <p className="text-[13px] font-semibold text-slate-700">
                      {t('Feature Lead (Slot 1)', 'ফিচার লিড (স্লট ১)')}
                    </p>
                    <p className="text-[12px] text-slate-500 mt-1">
                      {t(
                        'Pick an article from the list below and click "Set Lead".',
                        'নিচের তালিকা থেকে একটি নিউজে "লিড করুন" বাটনে ক্লিক করুন।'
                      )}
                    </p>
                  </div>
                )}
              </div>

              {/* Slots (2), (3), (4), (5) (Left on desktop) */}
              <div className="lg:col-span-6 order-2 lg:order-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sideSlots.map(({ idx, item }) => (
                  <div key={idx} className="min-h-[140px]">
                    {item ? (
                      <div className="h-full bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
                        <div className="relative h-[88px] bg-slate-100 overflow-hidden shrink-0">
                          <img
                            src={item.featuredImage || '/default-news.jpg?v=2'}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[11px] font-bold">
                            {t(`#${idx + 1}`, BN_SLOT_NUMS[idx])}
                          </span>
                        </div>
                        <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                          <p className="text-[12.5px] font-semibold text-slate-900 line-clamp-2 leading-snug">
                            {item.title}
                          </p>
                          <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-slate-100">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleMakeLead(item.id)}
                                title={t('Make Lead (Slot 1)', 'ফিচার লিড করুন (১)')}
                                className="p-1 rounded border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-700"
                              >
                                <Star size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMove(idx, -1)}
                                disabled={idx === 0}
                                title={t('Move Up', 'উপরে নিন')}
                                className="p-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-600 disabled:opacity-35"
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMove(idx, 1)}
                                disabled={idx >= selectedNews.length - 1}
                                title={t('Move Down', 'নিচে নিন')}
                                className="p-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-600 disabled:opacity-35"
                              >
                                <ArrowDown size={12} />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveNews(item.id)}
                              title={t('Remove', 'সরান')}
                              className="p-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="h-full border-2 border-dashed border-slate-300 rounded-lg bg-white/70 flex flex-col items-center justify-center p-4 text-center">
                        <span className="w-7 h-7 rounded-full bg-slate-200 text-slate-600 text-[12px] font-bold flex items-center justify-center mb-1.5">
                          {t(String(idx + 1), BN_SLOT_NUMS[idx])}
                        </span>
                        <span className="text-[12px] text-slate-500">
                          {t(`Empty Slot #${idx + 1}`, `খালি স্লট (${BN_SLOT_NUMS[idx]})`)}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Workspace: News Picker + Settings */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Add News Picker */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-[14px] font-bold text-slate-900">
                {t('Select & Reorder News', 'নিউজ নির্বাচন ও সাজান')}
              </h3>
              <p className="text-[12px] text-slate-500">
                {t(
                  'Posts published with the "ফিচার" category automatically appear in the first tab.',
                  'যেকোনো পোস্টে "ফিচার" ক্যাটাগরি সিলেক্ট করলেই তা স্বয়ংক্রিয়ভাবে প্রথম ট্যাবে চলে আসবে।'
                )}
              </p>
            </div>
          </div>

          {/* Source Tabs */}
          <div className="flex items-center gap-1.5 border-b border-slate-200 pb-2">
            <button
              type="button"
              onClick={() => setListTab('feature')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors ${
                listTab === 'feature'
                  ? 'bg-[#031662] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Sparkles size={13} />
              {t(
                `Feature Category (${featureCategoryPosts.length})`,
                `ফিচার ক্যাটাগরি (${fmtNum(featureCategoryPosts.length)})`
              )}
            </button>
            <button
              type="button"
              onClick={() => setListTab('all')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors ${
                listTab === 'all'
                  ? 'bg-[#031662] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t(`All Published (${poolNews.length})`, `সব নিউজ (${fmtNum(poolNews.length)})`)}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Search headline or category...', 'শিরোনাম বা ক্যাটাগরি খুঁজুন...')}
                className="w-full pl-9 pr-3 py-2 text-[13px] rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#031662] outline-none"
              />
            </div>
            {listTab === 'all' && (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 text-[13px] rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#031662] outline-none sm:max-w-[200px]"
              >
                <option value="ALL">{t('All Categories', 'সব ক্যাটাগরি')}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="max-h-[460px] overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {loading ? (
              <div className="p-6 text-center text-[13px] text-slate-500">
                {t('Loading articles...', 'নিউজ লোড হচ্ছে...')}
              </div>
            ) : filteredPool.length === 0 ? (
              <div className="p-6 text-center space-y-1.5">
                <p className="text-[13px] font-medium text-slate-700">
                  {listTab === 'feature'
                    ? t('No posts in the "ফিচার" category yet.', '"ফিচার" ক্যাটাগরিতে এখনো কোনো পোস্ট নেই।')
                    : t('No matching articles found.', 'কোনো নিউজ পাওয়া যায়নি।')}
                </p>
                {listTab === 'feature' && (
                  <p className="text-[12px] text-slate-500">
                    {t(
                      'Check the "ফিচার" category when creating or editing any post and it will automatically show up here to reorder.',
                      'নতুন পোস্ট তৈরি বা এডিট করার সময় "ফিচার" ক্যাটাগরি চেক করে দিলেই তা অটো এখানে এসে যাবে, তারপর আপনি ১–৫ নং স্লটে সাজাতে পারবেন।'
                    )}
                  </p>
                )}
              </div>
            ) : (
              filteredPool.slice(0, 80).map((item) => {
                const slotIndex = selectedIds.indexOf(item.id);
                const isSelected = slotIndex !== -1;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-3 p-2.5 sm:p-3 transition-colors ${
                      isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <img
                      src={item.featuredImage || '/default-news.jpg?v=2'}
                      alt={item.title}
                      className="w-16 h-11 rounded object-cover bg-slate-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-slate-900 line-clamp-1">
                        {item.title}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                          {item.category?.name}
                        </span>
                        {item.publishedAt && (
                          <span>
                            {fmtDate(item.publishedAt, {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isSelected ? (
                        <>
                          <span className="px-2 py-1 rounded text-[11px] font-bold bg-[#031662] text-white">
                            {t(`Slot #${slotIndex + 1}`, `স্লট ${BN_SLOT_NUMS[slotIndex]}`)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveNews(item.id)}
                            className="p-1.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600"
                            title={t('Remove', 'সরান')}
                          >
                            <X size={13} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAddNews(item, true)}
                            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-700 text-[11px] font-semibold"
                          >
                            <Star size={11} />
                            {t('Set Lead', 'লিড করুন')}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddNews(item, false)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#031662] hover:bg-[#05238f] text-white text-[11px] font-semibold"
                          >
                            <Plus size={12} />
                            {t('Add', 'যোগ করুন')}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Appearance & Placement Settings */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Palette size={17} className="text-[#031662]" />
            <h3 className="text-[14px] font-bold text-slate-900">
              {t('Section Settings & Appearance', 'সেকশন সেটিংস ও ডিজাইন')}
            </h3>
          </div>

          <div className="space-y-3.5">
            {/* 1-Click Theme Presets */}
            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                {t('Quick Theme Presets', 'কুইক থিম প্রিসেট')}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {THEME_PRESETS.map((preset) => {
                  const active =
                    (config.headerGradient || '') === preset.headerGradient &&
                    config.headerBgColor.toLowerCase() === preset.headerBgColor.toLowerCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setConfig((prev) => ({
                          ...prev,
                          headerBgColor: preset.headerBgColor,
                          headerGradient: preset.headerGradient,
                          headerTextColor: preset.headerTextColor,
                          sectionBgColor: preset.sectionBgColor,
                          borderColor: preset.borderColor,
                        }));
                        setDirty(true);
                        setSuccess('');
                      }}
                      className={`flex items-center gap-2 p-2 rounded-lg border text-left transition ${
                        active
                          ? 'border-[#031662] bg-blue-50/70 ring-1 ring-[#031662]/30'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      <span
                        style={{ background: preset.headerGradient || preset.headerBgColor }}
                        className="w-6 h-6 rounded shrink-0 border border-white shadow-xs"
                      />
                      <span className="text-[11.5px] font-semibold text-slate-800 truncate">
                        {t(preset.en, preset.bn)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                {t('Section Title', 'সেকশন শিরোনাম')}
              </label>
              <input
                type="text"
                value={config.title}
                onChange={(e) => updateConfig('title', e.target.value)}
                placeholder="ফিচার"
                className="w-full px-3 py-2 text-[13px] rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#031662] outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                {t('Subtitle (Optional)', 'সাবটাইটেল (ঐচ্ছিক)')}
              </label>
              <input
                type="text"
                value={config.subtitle}
                onChange={(e) => updateConfig('subtitle', e.target.value)}
                placeholder={t(
                  'e.g. Special reports & in-depth stories',
                  'যেমন: বিশেষ প্রতিবেদন ও গভীর বিশ্লেষণ'
                )}
                className="w-full px-3 py-2 text-[13px] rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#031662] outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                {t('Title Alignment', 'শিরোনামের অ্যালাইনমেন্ট')}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { value: 'left', en: 'Left', bn: 'বামে', Icon: AlignLeft },
                    { value: 'center', en: 'Center', bn: 'মাঝে', Icon: AlignCenter },
                    { value: 'right', en: 'Right', bn: 'ডানে', Icon: AlignRight },
                  ] as Array<{
                    value: FeatureTitleAlign;
                    en: string;
                    bn: string;
                    Icon: typeof AlignLeft;
                  }>
                ).map(({ value, en, bn, Icon }) => {
                  const active = (config.headerTextAlign || 'center') === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => updateConfig('headerTextAlign', value)}
                      className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[12px] font-semibold border transition ${
                        active
                          ? 'bg-[#031662] text-white border-[#031662]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Icon size={14} />
                      <span>{t(en, bn)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                {t('Homepage Position', 'হোমপেজে অবস্থান')}
              </label>
              <select
                value={config.position}
                onChange={(e) => updateConfig('position', e.target.value as FeaturePosition)}
                className="w-full px-3 py-2 text-[13px] rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#031662] outline-none"
              >
                {POSITION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t(opt.en, opt.bn)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="block text-[12px] font-semibold text-slate-700">
                  {t('Heading Font Size', 'হেডিং সাইজ (ছোট / বড়)')}
                </label>
                <span className="text-[11px] font-bold text-[#031662] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                  {fmtNum(config.headerFontSize || 28)}px
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateConfig(
                      'headerFontSize',
                      Math.max(18, (config.headerFontSize || 28) - 2)
                    )
                  }
                  className="w-8 h-8 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-[15px] flex items-center justify-center shrink-0"
                  title={t('Smaller', 'ছোট করুন')}
                >
                  -
                </button>
                <input
                  type="range"
                  min={18}
                  max={48}
                  step={1}
                  value={config.headerFontSize || 28}
                  onChange={(e) =>
                    updateConfig('headerFontSize', Number(e.target.value))
                  }
                  className="flex-1 accent-[#031662] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateConfig(
                      'headerFontSize',
                      Math.min(48, (config.headerFontSize || 28) + 2)
                    )
                  }
                  className="w-8 h-8 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-[15px] flex items-center justify-center shrink-0"
                  title={t('Larger', 'বড় করুন')}
                >
                  +
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5 mt-2">
                {FONT_SIZE_PRESETS.map((preset) => {
                  const active = (config.headerFontSize || 28) === preset.size;
                  return (
                    <button
                      key={preset.size}
                      type="button"
                      onClick={() => updateConfig('headerFontSize', preset.size)}
                      className={`py-1 px-1.5 rounded-md text-[11px] font-semibold border transition ${
                        active
                          ? 'bg-[#031662] text-white border-[#031662]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {t(preset.en, preset.bn)} ({fmtNum(preset.size)})
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                {t('Heading Text Color', 'হেডিং লেখার রঙ')}
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {HEADER_TEXT_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => updateConfig('headerTextColor', preset.hex)}
                    title={preset.label}
                    style={{ backgroundColor: preset.hex }}
                    className={`w-7 h-7 rounded-full border-2 transition ${
                      (config.headerTextColor || '#ffffff').toLowerCase() ===
                      preset.hex.toLowerCase()
                        ? 'border-slate-900 scale-110'
                        : 'border-slate-300'
                    }`}
                  />
                ))}
                <input
                  type="color"
                  value={config.headerTextColor || '#ffffff'}
                  onChange={(e) => updateConfig('headerTextColor', e.target.value)}
                  className="w-8 h-7 rounded border border-slate-200 cursor-pointer"
                />
                <span className="text-[11px] font-mono text-slate-500 uppercase">
                  {config.headerTextColor || '#ffffff'}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                {t('Heading Background Color (Solid)', 'হেডিং ব্যাকগ্রাউন্ড রঙ')}
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {HEADER_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => {
                      setConfig((prev) => ({
                        ...prev,
                        headerBgColor: preset.hex,
                        headerGradient: '',
                      }));
                      setDirty(true);
                      setSuccess('');
                    }}
                    title={preset.label}
                    style={{ backgroundColor: preset.hex }}
                    className={`w-7 h-7 rounded-full border-2 transition ${
                      !config.headerGradient &&
                      config.headerBgColor.toLowerCase() === preset.hex.toLowerCase()
                        ? 'border-slate-900 scale-110'
                        : 'border-slate-300'
                    }`}
                  />
                ))}
                <input
                  type="color"
                  value={config.headerBgColor}
                  onChange={(e) => {
                    setConfig((prev) => ({
                      ...prev,
                      headerBgColor: e.target.value,
                      headerGradient: '',
                    }));
                    setDirty(true);
                    setSuccess('');
                  }}
                  className="w-8 h-7 rounded border border-slate-200 cursor-pointer"
                />
                <span className="text-[11px] font-mono text-slate-500 uppercase">
                  {config.headerGradient ? 'GRADIENT' : config.headerBgColor}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                {t('Border Color', 'বর্ডারের রঙ')}
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {BORDER_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => updateConfig('borderColor', preset.hex)}
                    title={preset.label}
                    style={{ backgroundColor: preset.hex }}
                    className={`w-7 h-7 rounded-full border-2 transition ${
                      (config.borderColor || '#000000').toLowerCase() ===
                      preset.hex.toLowerCase()
                        ? 'border-slate-900 scale-110'
                        : 'border-slate-300'
                    }`}
                  />
                ))}
                <input
                  type="color"
                  value={config.borderColor || '#000000'}
                  onChange={(e) => updateConfig('borderColor', e.target.value)}
                  className="w-8 h-7 rounded border border-slate-200 cursor-pointer"
                />
                <span className="text-[11px] font-mono text-slate-500 uppercase">
                  {config.borderColor || '#000000'}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                {t('Section Background', 'সেকশন ব্যাকগ্রাউন্ড রঙ')}
              </label>
              <div className="flex items-center gap-2 flex-wrap">
                {BG_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => updateConfig('sectionBgColor', preset.hex)}
                    title={preset.label}
                    style={{ backgroundColor: preset.hex }}
                    className={`w-7 h-7 rounded-full border-2 transition ${
                      config.sectionBgColor.toLowerCase() === preset.hex.toLowerCase()
                        ? 'border-slate-900 scale-110'
                        : 'border-slate-300'
                    }`}
                  />
                ))}
                <input
                  type="color"
                  value={config.sectionBgColor}
                  onChange={(e) => updateConfig('sectionBgColor', e.target.value)}
                  className="w-8 h-7 rounded border border-slate-200 cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                {t('"View All" Category Slug', '"সব দেখুন" লিংক স্লাগ')}
              </label>
              <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
                <span className="px-2.5 py-2 text-[12px] text-slate-500 border-r border-slate-200 bg-slate-100">
                  /
                </span>
                <input
                  type="text"
                  value={config.linkSlug}
                  onChange={(e) => updateConfig('linkSlug', e.target.value)}
                  placeholder="feature"
                  className="flex-1 px-2.5 py-2 text-[13px] bg-transparent outline-none"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showLeadExcerpt}
                  onChange={(e) => updateConfig('showLeadExcerpt', e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#031662]"
                />
                <span className="text-[12.5px] text-slate-700">
                  {t(
                    'Show 3-line excerpt under the Lead story (Slot 1)',
                    'ফিচার লিডের (স্লট ১) নিচে ৩ লাইনের সারসংক্ষেপ দেখান'
                  )}
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.autoFillFromCategory}
                  onChange={(e) => updateConfig('autoFillFromCategory', e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#031662]"
                />
                <span className="text-[12.5px] text-slate-700">
                  {t(
                    'Auto-fill empty slots from the Feature category',
                    'খালি স্লটগুলো ফিচার ক্যাটাগরির সর্বশেষ নিউজ দিয়ে অটো পূরণ করুন'
                  )}
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
