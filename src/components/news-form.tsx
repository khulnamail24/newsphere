'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import TiptapEditor from './tiptap';
import { Upload, X, Save, AlertCircle, Eye, ChevronUp, ChevronDown, Check } from 'lucide-react';
import MediaModal from '@/components/media-modal';
import { useAdminLang } from '@/components/admin-lang-context';
import AuthorTitleInput, { rememberAuthorTitle } from '@/components/author-title-input';

interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  order?: number;
  _count?: {
    news?: number;
  };
  subCategories?: Category[];
}

function dedupeCategoriesForEditor(list: Category[], preserveId?: string): Category[] {
  const byName = new Map<string, Category[]>();
  for (const cat of list) {
    const key = String(cat.name || '').trim().toLowerCase();
    if (!key) continue;
    const group = byName.get(key) || [];
    group.push(cat);
    byName.set(key, group);
  }

  const result: Category[] = [];
  Array.from(byName.values()).forEach((group) => {
    let best = group[0];
    if (preserveId) {
      const matched = group.find((c) => c.id === preserveId);
      if (matched) best = matched;
    }
    if (!preserveId || best.id !== preserveId) {
      best = [...group].sort((a, b) => {
        const subDiff = (b.subCategories?.length || 0) - (a.subCategories?.length || 0);
        const newsDiff = (b._count?.news || 0) - (a._count?.news || 0);
        if (newsDiff !== 0) return newsDiff;
        if (subDiff !== 0) return subDiff;
        return (a.order ?? 0) - (b.order ?? 0);
      })[0];
    }

    // Merge unique subcategories from all records in this name group
    const subSeen = new Set<string>();
    const mergedSubs: Category[] = [];
    for (const member of group) {
      for (const sub of member.subCategories || []) {
        const subKey = String(sub.name || '').trim().toLowerCase();
        if (!subKey || subSeen.has(subKey)) continue;
        subSeen.add(subKey);
        mergedSubs.push(sub);
      }
    }

    result.push({
      ...best,
      subCategories: mergedSubs,
    });
  });

  return result;
}

const MOST_USED_SLUGS = new Set([
  'bangladesh',
  'khulnanchal',
  'politics',
  'economy',
  'international',
  'sports',
  'entertainment',
  'education',
  'islam-and-life',
  'gazette-exclusive',
  'motamot',
  'literature',
  'top-news',
  'feature',
]);

const MOST_USED_NAMES = new Set([
  'বাংলাদেশ',
  'খুলনাঞ্চল',
  'রাজনীতি',
  'অর্থনীতি',
  'আন্তর্জাতিক',
  'খেলা',
  'বিনোদন',
  'শিক্ষা',
  'মতামত',
  'সাহিত্য',
  'ইসলাম ও জীবন',
  'টপ নিউজ',
  'ফিচার',
]);

interface NewsFormProps {
  initialData?: any;
  newsId?: string;
}

const toDatetimeLocal = (dateStr?: string | Date | null) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const DEFAULT_FULL_CATEGORIES: any[] = [
  { id: 'cat-uncategorized', name: 'Uncategorized', slug: 'uncategorized' },
  { id: 'cat-economy', name: 'অর্থনীতি', slug: 'economy' },
  { id: 'cat-it', name: 'আইটি', slug: 'it' },
  { id: 'cat-international', name: 'আন্তর্জাতিক', slug: 'international' },
  { id: 'cat-islam', name: 'ইসলাম ও জীবন', slug: 'islam-and-life' },
  { id: 'cat-udbodhoni', name: 'উদ্বোধনী ক্রোড়পত্র', slug: 'udbodhoni-krorpotro' },
  { id: 'cat-corona', name: 'করোনা', slug: 'corona' },
  {
    id: 'cat-khulnanchal',
    name: 'খুলনাঞ্চল',
    slug: 'khulnanchal',
    subCategories: [
      { id: 'sub-kushtia', name: 'কুষ্টিয়া', slug: 'kushtia' },
      { id: 'sub-khulna', name: 'খুলনা', slug: 'khulna' },
      { id: 'sub-chuadanga', name: 'চুয়াডাঙ্গা', slug: 'chuadanga' },
      { id: 'sub-jhenaidah', name: 'ঝিনাইদহ', slug: 'jhenaidah' },
      { id: 'sub-narail', name: 'নড়াইল', slug: 'narail' },
      { id: 'sub-bagerhat', name: 'বাগেরহাট', slug: 'bagerhat' },
      { id: 'sub-magura', name: 'মাগুরা', slug: 'magura' },
      { id: 'sub-meherpur', name: 'মেহেরপুর', slug: 'meherpur' },
      { id: 'sub-jessore', name: 'যশোর', slug: 'jessore' },
      { id: 'sub-satkhira', name: 'সাতক্ষীরা', slug: 'satkhira' },
    ]
  },
  {
    id: 'cat-sports',
    name: 'খেলা',
    slug: 'sports',
    subCategories: [
      { id: 'sub-worldcup-2026', name: 'ফুটবল বিশ্বকাপ-২০২৬', slug: 'football-world-cup-2026' }
    ]
  },
  { id: 'cat-gazette-exclusive', name: 'গেজেট এক্সক্লুসিভ', slug: 'gazette-exclusive' },
  { id: 'cat-chikitsha', name: 'চিকিৎসা', slug: 'chikitsha' },
  { id: 'cat-chitra-bichitra', name: 'চিত্র বিচিত্র', slug: 'chitra-bichitra' },
  { id: 'cat-top-news', name: 'টপ নিউজ', slug: 'top-news' },
  { id: 'cat-dainik-khulna-gazette', name: 'দৈনিক NEWSphere', slug: 'dainik-khulna-gazette' },
  {
    id: 'cat-election',
    name: 'নির্বাচন',
    slug: 'election',
    subCategories: [
      { id: 'sub-kcc-election', name: 'খুলনা সিটি কর্পোরেশন নির্বাচন-২০২৩', slug: 'khulna-city-corporation-election-2023' },
      { id: 'sub-12th-national-parliament', name: 'দ্বাদশ জাতীয় সংসদ নির্বাচন- ২০২৩', slug: '12th-national-parliament-election-2023' }
    ]
  },
  { id: 'cat-photo-gallery', name: 'ফটো গ্যালারি', slug: 'photo-gallery' },
  { id: 'cat-feature', name: 'ফিচার', slug: 'feature' },
  { id: 'cat-fifa-2022', name: 'ফিফা বিশ্বকাপ-২০২২', slug: 'fifa-world-cup-2022' },
  { id: 'cat-borshopurti', name: 'বর্ষপূর্তির ক্রোড়পত্র', slug: 'borshopurti-krorpotro' },
  { id: 'cat-bangladesh', name: 'বাংলাদেশ', slug: 'bangladesh' },
  { id: 'cat-entertainment', name: 'বিনোদন', slug: 'entertainment' },
  { id: 'cat-biswa-joyer', name: 'বিশ্ব জয়ের রোমাঞ্চকর আসর', slug: 'biswa-joyer-romanchokar-asor' },
  { id: 'cat-breaking-news', name: 'ব্রেকিং নিউজ', slug: 'breaking-news' },
  { id: 'cat-video-gallery', name: 'ভিডিও গ্যালারি', slug: 'video-gallery' },
  { id: 'cat-motamot', name: 'মুক্ত ভাবনা', slug: 'motamot' },
  { id: 'cat-politics', name: 'রাজনীতি', slug: 'politics' },
  { id: 'cat-lifestyle', name: 'লাইফ স্টাইল', slug: 'lifestyle' },
  { id: 'cat-education', name: 'শিক্ষা', slug: 'education' },
  { id: 'cat-sahitya', name: 'সাহিত্য', slug: 'sahitya' },
  { id: 'cat-social-media', name: 'সোশ্যাল মিডিয়া', slug: 'social-media' }
];

export default function NewsForm({ initialData, newsId }: NewsFormProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const { t } = useAdminLang();
  const role = (session?.user as any)?.role || 'REPORTER';
  const isReporterOrContributor = ['REPORTER', 'CONTRIBUTOR'].includes(role);
  const isSubEditor = role === 'SUB_EDITOR';
  const canPublish = ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'AUTHOR'].includes(role);

  const [categories, setCategories] = useState<Category[]>(DEFAULT_FULL_CATEGORIES);
  const [subCategories, setSubCategories] = useState<Category[]>([]);
  const [categoryTab, setCategoryTab] = useState<'all' | 'most_used'>('all');
  const [categorySearch, setCategorySearch] = useState('');
  const [showAddCategoryForm, setShowAddCategoryForm] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryParentId, setNewCategoryParentId] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  // Form State
  const [title, setTitle] = useState(initialData?.title || '');
  const [subtitle, setSubtitle] = useState(initialData?.subtitle || '');
  const [content, setContent] = useState(initialData?.content || '');
  const [featuredImage, setFeaturedImage] = useState(initialData?.featuredImage || '');
  const [imageCaption, setImageCaption] = useState(initialData?.imageCaption || '');
  const [photoCredit, setPhotoCredit] = useState(initialData?.photoCredit || '');
  const [categoryId, setCategoryId] = useState(initialData?.categoryId || '');
  const [subCategoryId, setSubCategoryId] = useState(initialData?.subCategoryId || '');
  const [reporterName, setReporterName] = useState(initialData?.reporterName || '');
  const [authorTitle, setAuthorTitle] = useState(initialData?.authorTitle || '');
  const [status, setStatus] = useState(initialData?.status || (canPublish ? 'PUBLISHED' : 'DRAFT'));
  const [isBreaking, setIsBreaking] = useState(initialData?.isBreaking || false);
  const [isFeatured, setIsFeatured] = useState(initialData?.isFeatured || false);
  const [format, setFormat] = useState('Standard');
  const [tagsInput, setTagsInput] = useState(
    initialData?.tags
      ? initialData.tags.map((t: any) => t?.tag?.name || t?.name || '').filter(Boolean).join(', ')
      : ''
  );
  const [tagAddInput, setTagAddInput] = useState('');
  const [scheduledAt, setScheduledAt] = useState(
    toDatetimeLocal(initialData?.scheduledAt)
  );
  const [publishedAt, setPublishedAt] = useState(
    toDatetimeLocal(initialData?.publishedAt)
  );
  const [metaTitle, setMetaTitle] = useState(initialData?.metaTitle || '');
  const [metaDescription, setMetaDescription] = useState(initialData?.metaDescription || '');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showFeaturedMediaModal, setShowFeaturedMediaModal] = useState(false);

  // Auto-Save Draft State
  const [hasDraft, setHasDraft] = useState(false);
  const [draftData, setDraftData] = useState<any>(null);

  // Check for existing local draft on mount
  useEffect(() => {
    if (!newsId && typeof window !== 'undefined') {
      const saved = localStorage.getItem('kg_news_draft');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.title || parsed.content) {
            setHasDraft(true);
            setDraftData(parsed);
          }
        } catch (e) {}
      }
    }
  }, [newsId]);

  // Auto-save draft on title/content change
  useEffect(() => {
    if (!newsId && (title || content)) {
      const timeout = setTimeout(() => {
        localStorage.setItem('kg_news_draft', JSON.stringify({ title, subtitle, content, categoryId }));
      }, 1000);
      return () => clearTimeout(timeout);
    }
  }, [newsId, title, subtitle, content, categoryId]);

  const handleRestoreDraft = () => {
    if (draftData) {
      if (draftData.title) setTitle(draftData.title);
      if (draftData.subtitle) setSubtitle(draftData.subtitle);
      if (draftData.content) setContent(draftData.content);
      if (draftData.categoryId) setCategoryId(draftData.categoryId);
      setHasDraft(false);
    }
  };

  const handleDiscardDraft = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('kg_news_draft');
    }
    setHasDraft(false);
  };

  // Fetch ALL parent categories on load (fresh from DB, deduplicated by display name)
  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await fetch('/api/categories', { cache: 'no-store' });
        const data = await res.json();
        if (res.ok && Array.isArray(data) && data.length > 0) {
          setCategories(dedupeCategoriesForEditor(data, initialData?.categoryId));
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchCats();
  }, [initialData?.categoryId]);

  // Sync subcategories when categoryId changes
  useEffect(() => {
    if (!categoryId) {
      setSubCategories([]);
      return;
    }
    const selectedCat = categories.find((c) => c.id === categoryId);
    if (selectedCat && selectedCat.subCategories) {
      setSubCategories(selectedCat.subCategories);
    } else {
      setSubCategories([]);
    }
  }, [categoryId, categories]);

  const handleRemoveImage = () => {
    setFeaturedImage('');
  };

  const handleAddSingleTag = () => {
    if (!tagAddInput.trim()) return;
    const currentTags = tagsInput.split(',').map((t: string) => t.trim()).filter(Boolean);
    if (!currentTags.includes(tagAddInput.trim())) {
      setTagsInput([...currentTags, tagAddInput.trim()].join(', '));
    }
    setTagAddInput('');
  };

  const handleAddCategorySubmit = async () => {
    if (!newCategoryName.trim()) return;
    setAddingCategory(true);
    try {
      const slug = newCategoryName.trim().toLowerCase().replace(/\s+/g, '-');
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCategoryName.trim(),
          slug,
          parentId: newCategoryParentId || null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const catRes = await fetch('/api/categories');
        const catData = await catRes.json();
        if (catRes.ok) {
          setCategories(catData);
        }
        if (newCategoryParentId) {
          setSubCategoryId(data.id);
        } else {
          setCategoryId(data.id);
        }
        setNewCategoryName('');
        setNewCategoryParentId('');
        setShowAddCategoryForm(false);
      } else {
        alert(data.error || t('Failed to create category.', 'ক্যাটাগরি তৈরি করতে সমস্যা হয়েছে'));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAddingCategory(false);
    }
  };

  const toSafeIso = (val?: string | null): string | null => {
    if (!val || !val.trim()) return null;
    const d = new Date(val);
    return isNaN(d.getTime()) ? null : d.toISOString();
  };

  const resolveEffectiveCategoryId = (): string => {
    if (categoryId) return categoryId;
    const tagSet = new Set(
      tagsInput
        .split(',')
        .map((t: string) => t.trim().toLowerCase())
        .filter(Boolean)
    );
    const nonTopMatch = categories.find(
      (cat) =>
        tagSet.has(cat.name.toLowerCase()) &&
        cat.slug !== 'top-news' &&
        !cat.name.includes('টপ নিউজ')
    );
    if (nonTopMatch) return nonTopMatch.id;
    const anyMatch = categories.find((cat) => tagSet.has(cat.name.toLowerCase()));
    if (anyMatch) return anyMatch.id;
    return initialData?.categoryId || '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveCategoryId = resolveEffectiveCategoryId();

    if (!title.trim() || !content.trim() || !effectiveCategoryId) {
      const missing: string[] = [];
      if (!title.trim()) missing.push(t('Title', 'শিরোনাম'));
      if (!content.trim()) missing.push(t('Content', 'কন্টেন্ট'));
      if (!effectiveCategoryId) missing.push(t('Category', 'ক্যাটাগরি'));
      setError(t(`${missing.join(', ')} is required.`, `${missing.join(', ')} আবশ্যক।`));
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (effectiveCategoryId !== categoryId) {
      setCategoryId(effectiveCategoryId);
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const tagsArray = tagsInput
        .split(',')
        .map((t: string) => t.trim())
        .filter((t: string) => t.length > 0);

      const payload = {
        title: title.trim(),
        subtitle: subtitle || null,
        content,
        featuredImage: featuredImage || null,
        imageCaption: imageCaption || null,
        photoCredit: photoCredit || null,
        categoryId: effectiveCategoryId,
        subCategoryId: subCategoryId || null,
        reporterName: reporterName || null,
        authorTitle: authorTitle || null,
        status,
        isBreaking,
        isFeatured,
        tags: tagsArray,
        scheduledAt: toSafeIso(scheduledAt),
        publishedAt: toSafeIso(publishedAt),
        metaTitle: metaTitle || null,
        metaDescription: metaDescription || null,
      };

      const url = newsId ? `/api/news/${newsId}` : '/api/news';
      const method = newsId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = { error: t(`Server response error (${res.status})`, `সার্ভার রেসপন্স এরর (${res.status})`) };
      }

      if (res.ok) {
        if (authorTitle.trim()) {
          rememberAuthorTitle(authorTitle);
        }
        if (typeof window !== 'undefined') {
          localStorage.removeItem('kg_news_draft');
        }
        setSuccess(
          newsId
            ? t('Post updated successfully!', 'পোস্ট সফলভাবে আপডেট হয়েছে!')
            : t('New post published successfully!', 'নতুন পোস্ট সফলভাবে প্রকাশিত হয়েছে!')
        );
        router.refresh();
        setTimeout(() => {
          router.push('/admin/news');
          router.refresh();
        }, 700);
      } else {
        setError(data.error || t(`Failed to save post (${res.status}).`, `পোস্ট সেভ করতে ব্যর্থ হয়েছে (${res.status})।`));
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    } catch (err: any) {
      setError(err?.message || t('Network error, please try again.', 'নেটওয়ার্ক সমস্যা হয়েছে, আবার চেষ্টা করুন।'));
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 max-w-7xl font-sans text-gray-800">
      {/* Notifications */}
      {hasDraft && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-2.5 rounded text-xs flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="text-amber-600 shrink-0" />
            <span>{t('An unsaved local draft was found! Would you like to restore it?', 'একটি অসংরক্ষিত ড্রাফট পাওয়া গেছে! এটি কি ফিরিয়ে আনতে চান?')}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRestoreDraft}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-3 py-1 rounded text-xs transition"
            >
              {t('Restore Draft', 'ড্রাফট ফিরিয়ে আনুন')}
            </button>
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold px-3 py-1 rounded text-xs transition"
            >
              {t('Discard', 'বাতিল করুন')}
            </button>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-100 border border-green-300 text-green-800 px-4 py-2.5 rounded text-xs font-semibold">
          {success}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-2.5 rounded text-xs flex items-center gap-2 font-semibold">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* WordPress 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column (3 Cols / ~75% width) - Main Title, Subtitle, Editor */}
        <div className="lg:col-span-3 space-y-4">
          {/* Secondary Title Box */}
          <div>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 placeholder:text-gray-400"
              placeholder={t('Enter secondary title here', 'উপ-শিরোনাম লিখুন (ঐচ্ছিক)')}
            />
          </div>

          {/* Main Title Box (WordPress Style Extra Large Input) */}
          <div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded px-3.5 py-2.5 text-lg font-normal focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 placeholder:text-gray-400"
              placeholder={t('Add title', 'শিরোনাম লিখুন')}
              required
            />
          </div>

          {/* Editor Area */}
          <div className="bg-white rounded border border-gray-300 shadow-2xs">
            <TiptapEditor value={content} onChange={setContent} />
          </div>

          {/* SEO Metadata Box */}
          <div className="bg-white border border-gray-300 rounded shadow-2xs overflow-hidden">
            <div className="bg-gray-50 border-b border-gray-200 px-4 py-2 flex items-center justify-between">
              <h3 className="font-bold text-gray-800 text-xs uppercase tracking-wider">{t('SEO Metadata', 'SEO মেটাডেটা')}</h3>
              <div className="flex gap-1 text-gray-400">
                <ChevronUp size={14} className="cursor-pointer hover:text-gray-600" />
              </div>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">{t('Meta Title', 'মেটা শিরোনাম')}</label>
                <input
                  type="text"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-blue-600 outline-none"
                  placeholder={t('Meta title for search engines...', 'সার্চ ইঞ্জিনের জন্য মেটা শিরোনাম...')}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">{t('Meta Description', 'মেটা বিবরণ')}</label>
                <textarea
                  rows={2}
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-blue-600 outline-none"
                  placeholder={t('Meta summary for search engines...', 'সার্চ ইঞ্জিনের জন্য সংক্ষিপ্ত বিবরণ...')}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (1 Col / ~25% width) - Authentic WordPress Sidebar Widgets */}
        <div className="space-y-4 text-xs">
          {/* 1. News Author Title Widget */}
          <div className="bg-white border border-gray-300 rounded shadow-2xs overflow-visible">
            <div className="bg-gray-50 border-b border-gray-200 px-3.5 py-2 flex items-center justify-between rounded-t">
              <h3 className="font-bold text-gray-800 text-xs">{t('News Author Title', 'লেখক / প্রতিনিধির পদবি')}</h3>
              <div className="flex gap-1 text-gray-400">
                <ChevronUp size={14} className="cursor-pointer" />
              </div>
            </div>
            <div className="p-3">
              <label className="block text-[11px] text-gray-600 mb-1 font-medium">{t('News Author Title', 'পদবি / পরিচয়')}</label>
              <AuthorTitleInput
                value={authorTitle}
                onChange={setAuthorTitle}
                showHelper
              />
            </div>
          </div>

          {/* 2. Featured Image Widget */}
          <div className="bg-white border border-gray-300 rounded shadow-2xs overflow-hidden">
            <div className="bg-gray-50 border-b border-gray-200 px-3.5 py-2 flex items-center justify-between">
              <h3 className="font-bold text-gray-800 text-xs">{t('Featured image', 'ফিচার ছবি')}</h3>
              <div className="flex gap-1 text-gray-400">
                <ChevronUp size={14} className="cursor-pointer" />
              </div>
            </div>
            <div className="p-3.5 space-y-2">
              {featuredImage ? (
                <div className="space-y-2">
                  <div className="relative border border-gray-200 rounded overflow-hidden aspect-video bg-gray-50 group">
                    <img src={featuredImage} alt="Featured" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setShowFeaturedMediaModal(true)}
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-semibold"
                    >
                      {t('Click to Change Image', 'ছবি পরিবর্তন করুন')}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="text-blue-600 hover:underline text-[11px] block"
                  >
                    {t('Remove featured image', 'ফিচার ছবি মুছুন')}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowFeaturedMediaModal(true)}
                  className="text-blue-600 hover:underline text-xs font-semibold block text-left"
                >
                  {t('Set featured image', 'ফিচার ছবি যুক্ত করুন')}
                </button>
              )}
            </div>
          </div>

          {/* 3. Publish Widget (WordPress Authentic Publish Box) */}
          <div className="bg-white border border-gray-300 rounded shadow-2xs overflow-hidden">
            <div className="bg-gray-50 border-b border-gray-200 px-3.5 py-2 flex items-center justify-between">
              <h3 className="font-bold text-gray-800 text-xs">{t('Publish', 'প্রকাশনা')}</h3>
              <div className="flex gap-1 text-gray-400">
                <ChevronUp size={14} className="cursor-pointer" />
              </div>
            </div>

            <div className="p-3.5 space-y-3">
              {/* Top Action Buttons: Save Draft & Preview */}
              <div className="flex items-center justify-between gap-2 border-b border-gray-200 pb-3">
                <button
                  type="button"
                  onClick={() => {
                    setStatus('DRAFT');
                    setTimeout(() => {
                      (document.querySelector('form') as HTMLFormElement)?.requestSubmit();
                    }, 50);
                  }}
                  className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-700 font-semibold rounded text-[11px] transition"
                >
                  {t('Save Draft', 'ড্রাফট সেভ')}
                </button>

                {newsId && (
                  <a
                    href={`/news/${newsId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-700 font-semibold rounded text-[11px] transition inline-flex items-center gap-1"
                  >
                    <Eye size={12} />
                    <span>{t('Preview', 'প্রিভিউ')}</span>
                  </a>
                )}
              </div>

              {/* Status Row */}
              <div className="space-y-2 text-[11px] text-gray-600">
                <div className="flex items-center justify-between">
                  <span>{t('Status:', 'স্ট্যাটাস:')} <strong className="text-gray-900">{status === 'PUBLISHED' ? t('Published', 'প্রকাশিত') : status === 'DRAFT' ? t('Draft', 'ড্রাফট') : status === 'SCHEDULED' ? t('Scheduled', 'শিডিউলড') : status === 'TRASHED' ? t('Trash', 'ট্র্যাশ') : status}</strong></span>
                  {!isReporterOrContributor && (
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="border border-gray-300 rounded px-1.5 py-0.5 text-[11px] bg-white text-blue-600 font-semibold cursor-pointer outline-none"
                    >
                      <option value="DRAFT">{t('Draft', 'ড্রাফট')}</option>
                      <option value="PUBLISHED">{t('Published', 'প্রকাশিত')}</option>
                      <option value="SCHEDULED">{t('Scheduled', 'শিডিউলড')}</option>
                      <option value="TRASHED">{t('Trash', 'ট্র্যাশ')}</option>
                    </select>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <span>{t('Visibility:', 'দৃশ্যমানতা:')} <strong className="text-gray-900">{t('Public', 'সবার জন্য')}</strong></span>
                  <span className="text-blue-600 hover:underline cursor-pointer">{t('Edit', 'এডিট')}</span>
                </div>

                <div className="space-y-1 pt-1 border-t border-gray-100">
                  <label className="block text-[11px] text-gray-600">{t('Publish Date & Time:', 'প্রকাশের তারিখ ও সময়:')}</label>
                  <input
                    type="datetime-local"
                    value={publishedAt}
                    onChange={(e) => setPublishedAt(e.target.value)}
                    className="w-full border border-gray-300 rounded px-2 py-1 text-[11px] bg-white outline-none"
                  />
                </div>
              </div>

              {/* Placement Checkboxes (Featured & Breaking Ticker) */}
              {canPublish && (
                <div className="space-y-1.5 pt-2 border-t border-gray-200 text-[11px]">
                  <label className="flex items-center gap-1.5 cursor-pointer font-medium text-gray-800">
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="rounded border-gray-400 text-blue-600 focus:ring-blue-500"
                    />
                    <span>{t('Featured / Special Topic', 'ফিচার (বিশেষ সংবাদ)')}</span>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer font-medium text-gray-800">
                    <input
                      type="checkbox"
                      checked={isBreaking}
                      onChange={(e) => setIsBreaking(e.target.checked)}
                      className="rounded border-gray-400 text-blue-600 focus:ring-blue-500"
                    />
                    <span>{t('Breaking News Ticker', 'ব্রেকিং নিউজ টিকার')}</span>
                  </label>
                </div>
              )}

              {/* Bottom Primary Publish / Update Button */}
              <div className="bg-gray-50 -mx-3.5 -mb-3.5 p-3.5 border-t border-gray-200 space-y-2">
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-2.5 py-1.5 rounded text-[11px] font-semibold">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="bg-green-50 border border-green-200 text-green-700 px-2.5 py-1.5 rounded text-[11px] font-semibold">
                    {success}
                  </div>
                )}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={loading}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-1.5 rounded text-xs shadow-2xs transition disabled:opacity-50 cursor-pointer"
                  >
                    {loading
                      ? t('Saving...', 'সেভ হচ্ছে...')
                      : newsId
                      ? t('Update', 'আপডেট করুন')
                      : t('Publish', 'পাবলিশ করুন')}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 4. Categories Widget */}
          <div className="bg-white border border-gray-300 rounded shadow-2xs overflow-hidden">
            <div className="bg-gray-50 border-b border-gray-200 px-3.5 py-2 flex items-center justify-between">
              <h3 className="font-bold text-gray-800 text-xs">{t('Categories', 'ক্যাটাগরি')}</h3>
              <div className="flex gap-1 text-gray-400">
                <ChevronUp size={14} className="cursor-pointer hover:text-gray-600" />
              </div>
            </div>

            <div className="p-3.5 space-y-2.5">
              {/* Tab Header: All Categories | Most Used */}
              <div className="flex border-b border-gray-200 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setCategoryTab('all')}
                  className={`px-3 py-1 border-b-2 transition ${
                    categoryTab === 'all'
                      ? 'border-blue-600 text-blue-600 bg-white font-bold'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {t('All Categories', 'সব ক্যাটাগরি')}
                </button>
                <button
                  type="button"
                  onClick={() => setCategoryTab('most_used')}
                  className={`px-3 py-1 border-b-2 transition ${
                    categoryTab === 'most_used'
                      ? 'border-blue-600 text-blue-600 bg-white font-bold'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {t('Most Used', 'জনপ্রিয়')}
                </button>
              </div>

              {/* Compact Category Search */}
              <input
                type="text"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                placeholder={t('Search category...', 'ক্যাটাগরি খুঁজুন...')}
                className="w-full border border-gray-200 rounded px-2.5 py-1 text-[11px] bg-gray-50 focus:bg-white focus:border-blue-500 outline-none"
              />

              {/* Scrollable Category List Container */}
              <div className="max-h-72 overflow-y-auto border border-gray-200 rounded p-2.5 bg-white space-y-1.5 text-[11px]">
                {(() => {
                  const q = categorySearch.trim().toLowerCase();
                  const baseList =
                    categoryTab === 'most_used'
                      ? categories.filter(
                          (c) =>
                            MOST_USED_SLUGS.has(String(c.slug || '').toLowerCase()) ||
                            MOST_USED_NAMES.has(String(c.name || '').trim())
                        )
                      : categories;
                  if (!q) return baseList;
                  return baseList.filter(
                    (c) =>
                      c.name.toLowerCase().includes(q) ||
                      c.slug.toLowerCase().includes(q) ||
                      (c.subCategories || []).some((sub) =>
                        sub.name.toLowerCase().includes(q) || sub.slug.toLowerCase().includes(q)
                      )
                  );
                })().map((c) => {
                  const isPrimaryChecked = categoryId === c.id;
                  const isTagChecked = tagsInput.split(',').map((t: string) => t.trim().toLowerCase()).includes(c.name.toLowerCase());
                  const isChecked = isPrimaryChecked || isTagChecked;
                  const isSpecialPlacementCat = (cat: { slug?: string; name?: string }) => {
                    const slug = String(cat.slug || '').toLowerCase();
                    const name = String(cat.name || '');
                    return (
                      slug === 'top-news' ||
                      name.includes('টপ নিউজ') ||
                      slug === 'feature' ||
                      slug === 'ফিচার' ||
                      name.trim() === 'ফিচার'
                    );
                  };

                  return (
                    <div key={c.id} className="space-y-1">
                      <label className="flex items-center gap-1.5 cursor-pointer hover:text-blue-700">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              const currentPrimary = categories.find((cat) => cat.id === categoryId);
                              const isCurrentPrimarySpecial =
                                currentPrimary && isSpecialPlacementCat(currentPrimary);
                              const isThisSpecial = isSpecialPlacementCat(c);

                              // Prefer real section category as primary if user checks both "টপ নিউজ"/"ফিচার" + e.g. "বাংলাদেশ"
                              if (!categoryId || (isCurrentPrimarySpecial && !isThisSpecial)) {
                                setCategoryId(c.id);
                              }
                              const currentTags = tagsInput.split(',').map((t: string) => t.trim()).filter(Boolean);
                              if (!currentTags.includes(c.name)) {
                                setTagsInput([...currentTags, c.name].join(', '));
                              }
                            } else {
                              const currentTags = tagsInput.split(',').map((t: string) => t.trim()).filter(Boolean);
                              const remainingTags = currentTags.filter((t: string) => t.toLowerCase() !== c.name.toLowerCase());
                              setTagsInput(remainingTags.join(', '));
                              if (categoryId === c.id) {
                                // Automatically promote another checked category so categoryId never becomes silently empty
                                const remSet = new Set(remainingTags.map((t: string) => t.toLowerCase()));
                                const nextRegular = categories.find(
                                  (cat) =>
                                    cat.id !== c.id &&
                                    remSet.has(cat.name.toLowerCase()) &&
                                    !isSpecialPlacementCat(cat)
                                );
                                const nextAny = categories.find(
                                  (cat) => cat.id !== c.id && remSet.has(cat.name.toLowerCase())
                                );
                                setCategoryId(nextRegular?.id || nextAny?.id || '');
                              }
                            }
                          }}
                          className="rounded border-gray-400 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                        />
                        <span className={isPrimaryChecked ? 'font-bold text-blue-700' : 'font-normal'}>
                          {c.name}
                          {(c.slug === 'top-news' || c.name.includes('টপ নিউজ')) && (
                            <span className="ml-1.5 inline-block px-1.5 py-0.2 bg-amber-100 text-amber-800 text-[10px] font-bold rounded">
                              ★ {t('Homepage Top', 'হোমপেজ টপ')}
                            </span>
                          )}
                          {(c.slug === 'feature' || c.slug === 'ফিচার' || c.name.trim() === 'ফিচার') && (
                            <span className="ml-1.5 inline-block px-1.5 py-0.2 bg-indigo-100 text-indigo-800 text-[10px] font-bold rounded">
                              ★ {t('Homepage Feature', 'হোমপেজ ফিচার')}
                            </span>
                          )}
                        </span>
                      </label>

                      {c.subCategories && c.subCategories.length > 0 && (
                        <div className="pl-4 space-y-1 border-l border-gray-200 ml-1">
                          {c.subCategories.map((sub) => {
                            const isSubPrimary = subCategoryId === sub.id;
                            const isSubTagChecked = tagsInput.split(',').map((t: string) => t.trim().toLowerCase()).includes(sub.name.toLowerCase());
                            const isSubChecked = isSubPrimary || isSubTagChecked;

                            return (
                              <label key={sub.id} className="flex items-center gap-1.5 cursor-pointer text-gray-600 hover:text-black">
                                <input
                                  type="checkbox"
                                  checked={isSubChecked}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSubCategoryId(sub.id);
                                      if (!categoryId) setCategoryId(c.id);
                                      const currentTags = tagsInput.split(',').map((t: string) => t.trim()).filter(Boolean);
                                      if (!currentTags.includes(sub.name)) {
                                        setTagsInput([...currentTags, sub.name].join(', '));
                                      }
                                    } else {
                                      if (subCategoryId === sub.id) setSubCategoryId('');
                                      const currentTags = tagsInput.split(',').map((t: string) => t.trim()).filter(Boolean);
                                      setTagsInput(currentTags.filter((t: string) => t.toLowerCase() !== sub.name.toLowerCase()).join(', '));
                                    }
                                  }}
                                  className="rounded border-gray-400 text-blue-600 focus:ring-blue-500 w-3 h-3"
                                />
                                <span className={isSubPrimary ? 'font-bold text-blue-700' : ''}>{sub.name}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* + Add Category Form / Button */}
              <div>
                {!showAddCategoryForm ? (
                  <button
                    type="button"
                    onClick={() => setShowAddCategoryForm(true)}
                    className="text-[11px] text-blue-600 hover:underline font-medium block"
                  >
                    + {t('Add Category', 'ক্যাটাগরি যোগ করুন')}
                  </button>
                ) : (
                  <div className="space-y-2 border-t border-gray-100 pt-2 text-[11px]">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder={t('Category Name', 'ক্যাটাগরির নাম')}
                      className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs outline-none focus:ring-1 focus:ring-blue-600"
                    />
                    <select
                      value={newCategoryParentId}
                      onChange={(e) => setNewCategoryParentId(e.target.value)}
                      className="w-full border border-gray-300 rounded px-2 py-1 text-[11px] outline-none bg-white"
                    >
                      <option value="">{t('— Parent Category —', '— প্যারেন্ট ক্যাটাগরি —')}</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleAddCategorySubmit}
                        disabled={addingCategory}
                        className="px-3 py-1 bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-800 font-semibold rounded text-[11px] transition disabled:opacity-50"
                      >
                        {addingCategory ? t('Adding...', 'যোগ হচ্ছে...') : t('Add Category', 'যোগ করুন')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddCategoryForm(false)}
                        className="text-gray-500 hover:underline text-[11px]"
                      >
                        {t('Cancel', 'বাতিল')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>



          {/* 6. Tags Widget */}
          <div className="bg-white border border-gray-300 rounded shadow-2xs overflow-hidden">
            <div className="bg-gray-50 border-b border-gray-200 px-3.5 py-2 flex items-center justify-between">
              <h3 className="font-bold text-gray-800 text-xs">{t('Tags', 'ট্যাগসমূহ')}</h3>
              <div className="flex gap-1 text-gray-400">
                <ChevronUp size={14} className="cursor-pointer" />
              </div>
            </div>
            <div className="p-3.5 space-y-2">
              <div className="flex gap-1">
                <input
                  type="text"
                  value={tagAddInput}
                  onChange={(e) => setTagAddInput(e.target.value)}
                  placeholder={t('Add new tag', 'নতুন ট্যাগ লিখুন')}
                  className="w-full border border-gray-300 rounded px-2.5 py-1 text-xs outline-none focus:ring-1 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={handleAddSingleTag}
                  className="px-3 py-1 bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-700 font-semibold rounded text-xs transition shrink-0"
                >
                  {t('Add', 'যোগ')}
                </button>
              </div>

              <div>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1 text-[11px] outline-none"
                  placeholder={t('Tags separated by commas', 'কমা দিয়ে ট্যাগ লিখুন')}
                />
                <p className="text-[10px] text-gray-400 mt-1">{t('Separate tags with commas', 'প্রতিটি ট্যাগ কমা (,) দিয়ে আলাদা করুন')}</p>
              </div>
            </div>
          </div>

          {/* 7. Featured Image Caption & Photo Credit Widget */}
          <div className="bg-white border border-gray-300 rounded shadow-2xs overflow-hidden">
            <div className="bg-gray-50 border-b border-gray-200 px-3.5 py-2 flex items-center justify-between">
              <h3 className="font-bold text-gray-800 text-xs">{t('Featured Image Caption', 'ছবির ক্যাপশন ও ক্রেডিট')}</h3>
              <div className="flex gap-1 text-gray-400">
                <ChevronUp size={14} className="cursor-pointer" />
              </div>
            </div>
            <div className="p-3.5 space-y-3">
              <div>
                <label className="block text-[11px] text-gray-600 mb-1 font-medium">{t('Caption text', 'ছবির ক্যাপশন')}</label>
                <textarea
                  rows={2}
                  value={imageCaption}
                  onChange={(e) => setImageCaption(e.target.value)}
                  className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-xs outline-none focus:ring-1 focus:ring-blue-600"
                  placeholder={t('Enter image caption...', 'ছবির ক্যাপশন লিখুন...')}
                />
              </div>

              <div>
                <label className="block text-[11px] text-gray-600 mb-1 font-medium">{t('Source Attribution / Credit', 'ফটো ক্রেডিট / সূত্র')}</label>
                <input
                  type="text"
                  value={photoCredit}
                  onChange={(e) => setPhotoCredit(e.target.value)}
                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-blue-600"
                  placeholder={t('e.g. NEWSphere / Staff Reporter', 'যেমন: NEWSphere / নিজস্ব প্রতিবেদক')}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Save / Update Bar (Always reachable with 1 thumb tap) */}
      <div className="lg:hidden sticky bottom-[62px] z-20 -mx-3 px-3 py-2.5 bg-white/95 backdrop-blur-sm border-t border-slate-200 shadow-lg flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            setStatus('DRAFT');
            setTimeout(() => {
              (document.querySelector('form') as HTMLFormElement)?.requestSubmit();
            }, 50);
          }}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-semibold rounded-lg text-[13px] transition disabled:opacity-50"
        >
          {t('Save Draft', 'ড্রাফট সেভ')}
        </button>

        <button
          type="submit"
          disabled={loading}
          className="flex-1 bg-[#031662] hover:bg-[#0693FF] text-white font-bold px-5 py-2 rounded-lg text-[14px] shadow-xs transition disabled:opacity-50"
        >
          {loading
            ? t('Saving...', 'সেভ হচ্ছে...')
            : newsId
            ? t('Update', 'আপডেট করুন')
            : t('Publish', 'পাবলিশ করুন')}
        </button>
      </div>

      {/* Media Modal Component for Featured Image */}
      <MediaModal
        isOpen={showFeaturedMediaModal}
        onClose={() => setShowFeaturedMediaModal(false)}
        mode="featured"
        title={t('Featured image', 'ফিচার ছবি')}
        actionButtonText={t('Set featured image', 'ফিচার ছবি যুক্ত করুন')}
        onSelectMedia={(data) => {
          setFeaturedImage(data.url);
          if (data.caption) {
            setImageCaption(data.caption);
          }
        }}
      />
    </form>
  );
}
