'use client';

import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Megaphone,
  Eye,
  MousePointerClick,
  CheckCircle2,
  AlertCircle,
  X,
  Upload,
  ExternalLink,
  ArrowUp,
  ArrowDown,
  Code,
  Image as ImageIcon,
  FileText,
  GripVertical,
} from 'lucide-react';
import { useAdminLang } from '@/components/admin-lang-context';

interface Advertisement {
  id: string;
  title: string;
  imageUrl: string;
  targetUrl?: string | null;
  position: string;
  adType: string;
  codeSnippet?: string | null;
  description?: string | null;
  order: number;
  status: string;
  clicks: number;
  views: number;
  startDate?: string | null;
  endDate?: string | null;
  createdAt: string;
}

const HOME_POSITIONS = [
  { value: 'top_banner', label: 'Top Banner (Below Header)' },
  { value: 'home_after_hero', label: 'After Main Hero' },
  { value: 'home_before_bangladesh_khulna', label: 'Before Bangladesh & Khulna Section' },
  { value: 'home_before_sports', label: 'Before Sports Section' },
  { value: 'home_before_entertainment', label: 'Before Entertainment Section' },
  { value: 'middle_banner', label: 'Middle Banner (Before Politics & Economy)' },
  { value: 'home_before_international', label: 'Before International Section' },
  { value: 'home_before_education_islam', label: 'Before Education & Islam Section' },
  { value: 'home_before_technology', label: 'Before IT / Technology Section' },
  { value: 'home_before_lifestyle_health', label: 'Before Lifestyle & Health Section' },
  { value: 'home_before_literature', label: 'Before Literature Section' },
  { value: 'home_before_chitro_social', label: 'Before Social Media & Features Section' },
  { value: 'home_before_mukto_bhabna', label: 'Before Opinion Section' },
  { value: 'home_before_exclusive', label: 'Before Gazette Exclusive Section' },
  { value: 'home_before_photo_gallery', label: 'Before Photo Gallery Section' },
  { value: 'home_before_video_section', label: 'Before Video Section (Homepage Bottom)' },
];

const SIDEBAR_POSITIONS = [
  { value: 'sidebar_widget_top', label: 'Sidebar Top Widget' },
  { value: 'sidebar_widget_middle', label: 'Sidebar Middle Widget' },
  { value: 'sidebar_widget_bottom', label: 'Sidebar Bottom Widget' },
  { value: 'sidebar_banner', label: 'Sidebar Banner' },
];

const ALL_POSITIONS = [...HOME_POSITIONS, ...SIDEBAR_POSITIONS];

const AD_TYPES = [
  { id: 'IMAGE', label: 'Image Banner', icon: ImageIcon },
  { id: 'HTML_SCRIPT', label: 'HTML / AdSense', icon: Code },
  { id: 'TEXT_IMAGE', label: 'Text + Image', icon: FileText },
];

export default function AdvertisementManagementPage() {
  const { data: session, status } = useSession();
  const { t, fmtNum } = useAdminLang();
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [activeTab, setActiveTab] = useState<'ALL' | 'HOME' | 'SIDEBAR'>('ALL');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [currentAd, setCurrentAd] = useState<Advertisement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Advertisement | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    title: '',
    imageUrl: '',
    targetUrl: '',
    position: 'sidebar_widget_top',
    adType: 'IMAGE',
    codeSnippet: '',
    description: '',
    status: 'ACTIVE',
    startDate: '',
    endDate: '',
  });

  const fetchAds = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/advertisements');
      if (!res.ok) {
        throw new Error('Failed to load ad list.');
      }
      const data = await res.json();
      setAds(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const userRole = (session?.user as { role?: string } | undefined)?.role;

  useEffect(() => {
    if (status === 'authenticated') {
      fetchAds();
    } else if (status === 'unauthenticated') {
      setLoading(false);
    }
  }, [status]);

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-7 w-7 border-2 border-slate-200 border-t-[#031662]" />
      </div>
    );
  }

  const normalizedRole = userRole ? String(userRole).toUpperCase() : '';
  const isAllowed =
    session &&
    [
      'SUPER_ADMIN',
      'ADMIN',
      'ADVERTISEMENT_MANAGER',
      'EDITOR',
      'SUB_EDITOR',
      'REPORTER',
    ].includes(normalizedRole);

  if (!isAllowed) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto my-12">
        <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center mx-auto mb-3 border border-rose-100">
          <Megaphone size={22} />
        </div>
        <h2 className="text-[16px] font-bold text-slate-900">{t('Unauthorized Access', 'অননুমোদিত প্রবেশ')}</h2>
        <p className="text-[13px] text-slate-500 mt-1">
          {t(
            'This section is restricted to Ad Managers and Newsroom Admins.',
            'এই সেকশনটি শুধুমাত্র অ্যাড ম্যানেজার এবং অ্যাডমিনদের জন্য।'
          )}
        </p>
      </div>
    );
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError('');

    const uploadFormData = new FormData();
    uploadFormData.append('file', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: uploadFormData,
      });
      const data = await res.json();
      if (res.ok) {
        setFormData((prev) => ({ ...prev, imageUrl: data.url }));
      } else {
        setError(data.error || 'Image upload failed.');
      }
    } catch {
      setError('Network error during image upload.');
    } finally {
      setUploading(false);
    }
  };

  const resetFormData = () => {
    setFormData({
      title: '',
      imageUrl: '',
      targetUrl: '',
      position: 'sidebar_widget_top',
      adType: 'IMAGE',
      codeSnippet: '',
      description: '',
      status: 'ACTIVE',
      startDate: '',
      endDate: '',
    });
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/advertisements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          order: ads.length,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create ad/widget.');
      }

      setSuccess('New ad / custom widget added successfully.');
      setIsAddModalOpen(false);
      resetFormData();
      fetchAds();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred.');
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentAd) return;

    try {
      const res = await fetch(`/api/advertisements/${currentAd.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update ad.');
      }

      setSuccess('Advertisement updated successfully.');
      setIsEditModalOpen(false);
      resetFormData();
      setCurrentAd(null);
      fetchAds();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`/api/advertisements/${deleteTarget.id}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete ad.');
      }

      setSuccess('Advertisement deleted successfully.');
      setDeleteTarget(null);
      fetchAds();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleMove = async (adId: string, direction: 'up' | 'down') => {
    const index = ads.findIndex((a) => a.id === adId);
    if (index === -1) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= ads.length) return;

    const newAds = [...ads];
    const temp = newAds[index];
    newAds[index] = newAds[targetIndex];
    newAds[targetIndex] = temp;

    const reorderedItems = newAds.map((ad, idx) => ({
      ...ad,
      order: idx,
    }));

    setAds(reorderedItems);
    setReordering(true);

    try {
      const res = await fetch('/api/advertisements/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: reorderedItems.map((item) => ({ id: item.id, order: item.order })),
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to save order.');
      }
      setSuccess('Ad position sequence updated.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error updating sequence.');
      fetchAds();
    } finally {
      setReordering(false);
    }
  };

  const openEditModal = (ad: Advertisement) => {
    setCurrentAd(ad);
    setFormData({
      title: ad.title,
      imageUrl: ad.imageUrl || '',
      targetUrl: ad.targetUrl || '',
      position: ad.position,
      adType: ad.adType || 'IMAGE',
      codeSnippet: ad.codeSnippet || '',
      description: ad.description || '',
      status: ad.status,
      startDate: ad.startDate ? new Date(ad.startDate).toISOString().slice(0, 10) : '',
      endDate: ad.endDate ? new Date(ad.endDate).toISOString().slice(0, 10) : '',
    });
    setIsEditModalOpen(true);
  };

  const getPositionLabel = (pos: string) => {
    const found = ALL_POSITIONS.find((p) => p.value === pos);
    return found ? found.label : pos;
  };

  const getAdTypeLabel = (type: string) => {
    switch (type) {
      case 'IMAGE':
        return t('Image Banner', 'ছবির ব্যানার');
      case 'HTML_SCRIPT':
        return t('HTML / AdSense', 'HTML / অ্যাডসেন্স');
      case 'TEXT_IMAGE':
        return t('Text + Image', 'টেক্সট + ছবি');
      default:
        return type;
    }
  };

  const homeAdsCount = ads.filter((a) => !a.position.startsWith('sidebar')).length;
  const sidebarAdsCount = ads.filter((a) => a.position.startsWith('sidebar')).length;

  const filteredAds = ads.filter((ad) => {
    if (activeTab === 'HOME') return !ad.position.startsWith('sidebar');
    if (activeTab === 'SIDEBAR') return ad.position.startsWith('sidebar');
    return true;
  });

  const renderFormFields = () => (
    <>
      <div>
        <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">{t('Ad Format', 'বিজ্ঞাপনের ধরন')}</label>
        <div className="grid grid-cols-3 gap-2">
          {AD_TYPES.map((type) => {
            const Icon = type.icon;
            const selected = formData.adType === type.id;
            return (
              <button
                key={type.id}
                type="button"
                onClick={() => setFormData({ ...formData, adType: type.id })}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border text-[11.5px] font-semibold transition text-center ${
                  selected
                    ? 'bg-[#031662] text-white border-[#031662]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon size={13} className="shrink-0" />
                <span className="truncate">{getAdTypeLabel(type.id)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
          {t('Ad Title / Name (Optional)', 'বিজ্ঞাপনের নাম (ঐচ্ছিক)')}
        </label>
        <input
          type="text"
          placeholder={t('e.g. Special Campaign Banner', 'যেমন: বিশেষ ক্যাম্পেইন ব্যানার')}
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
        />
      </div>

      {formData.adType === 'HTML_SCRIPT' ? (
        <div>
          <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
            {t('Custom HTML / AdSense Script Code', 'কাস্টম HTML / অ্যাডসেন্স স্ক্রিপ্ট')} <span className="text-rose-600">*</span>
          </label>
          <textarea
            rows={5}
            required
            placeholder="<script async src='https://pagead2.googlesyndication.com/...'></script>"
            value={formData.codeSnippet}
            onChange={(e) => setFormData({ ...formData, codeSnippet: e.target.value })}
            className="w-full px-3 py-2 bg-slate-900 text-amber-300 font-mono border border-slate-700 rounded-lg focus:outline-none focus:border-[#0693FF] text-[12px] transition"
          />
        </div>
      ) : (
        <>
          <div>
            <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
              {t('Banner Image', 'ব্যানার ছবি')}
            </label>
            {formData.imageUrl ? (
              <div className="relative border border-slate-200 rounded-lg overflow-hidden bg-slate-50 aspect-[3/1] flex items-center justify-center">
                <img
                  src={formData.imageUrl}
                  alt="Ad Preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, imageUrl: '' }))}
                  className="absolute top-2 right-2 bg-slate-900/80 hover:bg-rose-600 text-white p-1.5 rounded-lg transition"
                  title={t('Remove image', 'ছবি সরান')}
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <label className="border-2 border-dashed border-slate-300 rounded-lg h-24 flex flex-col items-center justify-center cursor-pointer hover:border-[#031662] hover:bg-blue-50/30 transition bg-slate-50">
                <Upload className="text-slate-400 mb-1" size={18} />
                <span className="text-[12px] text-slate-600 font-medium">
                  {uploading ? t('Uploading...', 'আপলোড হচ্ছে...') : t('Click to upload banner image', 'ব্যানার ছবি আপলোড করুন')}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            )}
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
              {t('Target URL (On Click)', 'টার্গেট URL (ক্লিক লিংক)')}
            </label>
            <input
              type="url"
              placeholder="https://example.com"
              value={formData.targetUrl}
              onChange={(e) => setFormData({ ...formData, targetUrl: e.target.value })}
              className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
            />
          </div>
        </>
      )}

      {formData.adType === 'TEXT_IMAGE' && (
        <div>
          <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
            {t('Description / Content', 'বিবরণ / কন্টেন্ট')}
          </label>
          <textarea
            rows={3}
            placeholder={t('Enter ad description text...', 'বিজ্ঞাপনের বিবরণ লিখুন...')}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
          />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
            {t('Ad Position Slot', 'অবস্থান / স্লট')}
          </label>
          <select
            value={formData.position}
            onChange={(e) => setFormData({ ...formData, position: e.target.value })}
            className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#031662] cursor-pointer"
          >
            <optgroup label={t('Home Section Ads', 'হোমপেজ সেকশন')}>
              {HOME_POSITIONS.map((pos) => (
                <option key={pos.value} value={pos.value}>
                  {pos.label}
                </option>
              ))}
            </optgroup>
            <optgroup label={t('Sidebar Ads', 'সাইডবার')}>
              {SIDEBAR_POSITIONS.map((pos) => (
                <option key={pos.value} value={pos.value}>
                  {pos.label}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">{t('Status', 'স্ট্যাটাস')}</label>
          <select
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#031662] cursor-pointer"
          >
            <option value="ACTIVE">{t('Active', 'সক্রিয়')}</option>
            <option value="INACTIVE">{t('Inactive', 'নিষ্ক্রিয়')}</option>
          </select>
        </div>
      </div>
    </>
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[20px] sm:text-[22px] font-bold text-slate-900 tracking-tight">
              {t('Advertisements & Widgets', 'বিজ্ঞাপন ও উইজেট')}
            </h1>
            <span className="text-[12px] font-medium bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full border border-slate-200">
              {t(`${ads.length} Slots`, `${fmtNum(ads.length)}টি স্লট`)}
            </span>
          </div>
          <p className="text-[13px] text-slate-500 mt-0.5">
            {t(
              'Manage banner campaigns, AdSense scripts, and sidebar placements across the portal.',
              'ব্যানার ক্যাম্পেইন, অ্যাডসেন্স স্ক্রিপ্ট এবং সাইডবার প্লেসমেন্ট পরিচালনা করুন।'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetFormData();
            setIsAddModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 bg-[#031662] hover:bg-[#0693FF] text-white font-semibold text-[13px] px-4 py-2 rounded-lg transition self-start sm:self-auto"
        >
          <Plus size={15} strokeWidth={2.4} />
          <span>{t('Add Ad / Widget', 'নতুন বিজ্ঞাপন')}</span>
        </button>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-[13px] font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError('')} className="text-rose-600 p-0.5">
            <X size={15} />
          </button>
        </div>
      )}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-[13px] font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
          <button type="button" onClick={() => setSuccess('')} className="text-emerald-600 p-0.5">
            <X size={15} />
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200 w-full sm:w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('ALL')}
          className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-md text-[12.5px] font-semibold transition ${
            activeTab === 'ALL'
              ? 'bg-[#031662] text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t(`All (${ads.length})`, `সব (${fmtNum(ads.length)})`)}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('HOME')}
          className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-md text-[12.5px] font-semibold transition ${
            activeTab === 'HOME'
              ? 'bg-[#031662] text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t(`Home (${homeAdsCount})`, `হোম (${fmtNum(homeAdsCount)})`)}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('SIDEBAR')}
          className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-md text-[12.5px] font-semibold transition ${
            activeTab === 'SIDEBAR'
              ? 'bg-[#031662] text-white shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t(`Sidebar (${sidebarAdsCount})`, `সাইডবার (${fmtNum(sidebarAdsCount)})`)}
        </button>
      </div>

      {/* Ads Grid */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400 text-[13px]">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-slate-200 border-t-[#031662] mx-auto mb-2.5" />
          {t('Loading advertisements...', 'বিজ্ঞাপন লোড হচ্ছে...')}
        </div>
      ) : filteredAds.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
          <Megaphone size={32} className="mx-auto text-slate-300 mb-2.5" />
          <p className="text-[13px] font-medium text-slate-500">
            {t('No advertisements found in this section.', 'এই সেকশনে কোনো বিজ্ঞাপন নেই।')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredAds.map((ad) => {
            const fullIndex = ads.findIndex((a) => a.id === ad.id);
            return (
              <div
                key={ad.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  {/* Card Top Bar */}
                  <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-600">
                      <GripVertical size={14} className="text-slate-400" />
                      <span>{t(`Slot #${fullIndex + 1}`, `স্লট #${fmtNum(fullIndex + 1)}`)}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={fullIndex <= 0 || reordering}
                        onClick={() => handleMove(ad.id, 'up')}
                        className="p-1.5 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-[#031662] hover:border-blue-200 disabled:opacity-30 transition"
                        title="Move up"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={fullIndex >= ads.length - 1 || reordering}
                        onClick={() => handleMove(ad.id, 'down')}
                        className="p-1.5 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-[#031662] hover:border-blue-200 disabled:opacity-30 transition"
                        title="Move down"
                      >
                        <ArrowDown size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Preview */}
                  <div className="aspect-[3/1] bg-slate-900 border-b border-slate-100 relative overflow-hidden flex items-center justify-center text-white">
                    {ad.adType === 'HTML_SCRIPT' ? (
                      <div className="p-3 text-center text-[12px] font-mono text-amber-300 w-full truncate">
                        <Code size={18} className="mx-auto mb-1 text-amber-400" />
                        <span>HTML / AdSense Script</span>
                      </div>
                    ) : ad.imageUrl ? (
                      <img
                        src={ad.imageUrl}
                        alt={ad.title || 'Advertisement'}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-300"
                      />
                    ) : (
                      <div className="p-3 text-center text-[12px] text-slate-400">
                        <ImageIcon size={20} className="mx-auto mb-1 opacity-50" />
                        No image set
                      </div>
                    )}

                    <span
                      className={`absolute top-2 right-2 text-[10.5px] font-semibold px-2 py-0.5 rounded-md ${
                        ad.status === 'ACTIVE'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-900/80 text-slate-200'
                      }`}
                    >
                      {ad.status === 'ACTIVE' ? t('Active', 'সক্রিয়') : t('Inactive', 'নিষ্ক্রিয়')}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="p-4 space-y-3">
                    <div>
                      <h3 className="font-semibold text-slate-900 text-[14px] line-clamp-1">
                        {ad.title || t('Untitled Advertisement', 'শিরোনামহীন বিজ্ঞাপন')}
                      </h3>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        <span className="text-[11px] font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                          {getPositionLabel(ad.position)}
                        </span>
                        <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                          {getAdTypeLabel(ad.adType)}
                        </span>
                      </div>
                    </div>

                    {ad.description && (
                      <p className="text-[12px] text-slate-600 line-clamp-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        {ad.description}
                      </p>
                    )}

                    {ad.targetUrl && (
                      <div className="flex items-center gap-1.5 text-[12px] text-[#031662] hover:underline">
                        <ExternalLink size={12} className="shrink-0" />
                        <a
                          href={ad.targetUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="truncate"
                        >
                          {ad.targetUrl}
                        </a>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11.5px] text-slate-600">
                      <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg">
                        <Eye size={13} className="text-slate-400" />
                        <span>{t(`${ad.views || 0} Views`, `${fmtNum(ad.views || 0)} ভিউ`)}</span>
                      </div>
                      <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg">
                        <MousePointerClick size={13} className="text-slate-400" />
                        <span>{t(`${ad.clicks || 0} Clicks`, `${fmtNum(ad.clicks || 0)} ক্লিক`)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(ad)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-[#031662] hover:border-blue-200 font-medium text-[12px] transition"
                  >
                    <Pencil size={13} />
                    <span>{t('Edit', 'এডিট')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ad)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 font-medium text-[12px] transition"
                  >
                    <Trash2 size={13} />
                    <span>{t('Delete', 'মুছুন')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <div className="bg-white rounded-xl max-w-lg w-full shadow-xl overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="font-bold text-slate-900 text-[15px] flex items-center gap-2">
                <Megaphone size={16} className="text-[#031662]" />
                <span>{t('Create New Ad / Widget', 'নতুন বিজ্ঞাপন যোগ করুন')}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-5 space-y-4 overflow-y-auto">
              {renderFormFields()}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-medium rounded-lg transition"
                >
                  {t('Cancel', 'বাতিল')}
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-4 py-2 bg-[#031662] hover:bg-[#0693FF] text-white text-[13px] font-semibold rounded-lg transition disabled:opacity-50"
                >
                  {t('Add Widget', 'যোগ করুন')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && currentAd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <div className="bg-white rounded-xl max-w-lg w-full shadow-xl overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="font-bold text-slate-900 text-[15px] flex items-center gap-2">
                <Pencil size={16} className="text-[#031662]" />
                <span>{t('Edit Advertisement', 'বিজ্ঞাপন এডিট করুন')}</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsEditModalOpen(false);
                  setCurrentAd(null);
                }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-5 space-y-4 overflow-y-auto">
              {renderFormFields()}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setCurrentAd(null);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-medium rounded-lg transition"
                >
                  {t('Cancel', 'বাতিল')}
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-4 py-2 bg-[#031662] hover:bg-[#0693FF] text-white text-[13px] font-semibold rounded-lg transition disabled:opacity-50"
                >
                  {t('Update Ad', 'আপডেট করুন')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-5 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-bold text-slate-900">{t('Delete Advertisement', 'বিজ্ঞাপন মুছবেন?')}</h3>
                <p className="text-[13px] text-slate-500 mt-1">
                  {t('Are you sure you want to delete', 'আপনি কি নিশ্চিত যে মুছতে চান')}{' '}
                  <span className="font-semibold text-slate-800">
                    &ldquo;{deleteTarget.title || t('this ad', 'এই বিজ্ঞাপনটি')}&rdquo;
                  </span>
                  ?
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-3.5 py-2 text-[13px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
              >
                {t('Cancel', 'বাতিল')}
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="px-3.5 py-2 text-[13px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition disabled:opacity-50"
              >
                {deleting ? t('Deleting...', 'মুছে ফেলা হচ্ছে...') : t('Delete', 'মুছুন')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
