'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Pencil,
  Trash2,
  ExternalLink,
  Star,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Search,
  Check,
  X,
  Save,
} from 'lucide-react';
import SafeImage from '@/components/safe-image';

interface NewsItem {
  id: string;
  title: string;
  subtitle?: string | null;
  slug: string;
  featuredImage?: string | null;
  categoryId?: string;
  subCategoryId?: string | null;
  category: { id: string; name: string; slug: string };
  subCategory?: { id: string; name: string; slug: string } | null;
  author: { name: string };
  authorTitle?: string | null;
  status: string;
  viewCount: number;
  createdAt: string;
  publishedAt?: string | null;
}

const toBn = (num: number | string) => {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/\d/g, (d) => bnDigits[parseInt(d)]);
};

const formatWPDate = (dateStr?: string | null) => {
  if (!dateStr) return { date: '—', time: '' };
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return { date: dateStr, time: '' };
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  let hours = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'pm' : 'am';
  hours = hours % 12 || 12;
  return {
    date: `${yyyy}/${mm}/${dd}`,
    time: `at ${hours}:${mins} ${ampm}`,
  };
};

export default function NewsManagementList() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [allCount, setAllCount] = useState(0);
  const [publishedCount, setPublishedCount] = useState(0);
  const [draftCount, setDraftCount] = useState(0);
  const [trashCount, setTrashCount] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectAllMatching, setSelectAllMatching] = useState(false);
  const [bulkAction, setBulkAction] = useState('');
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const [topNewsIds, setTopNewsIds] = useState<string[]>([]);
  const [topActionId, setTopActionId] = useState<string | null>(null);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    message: string;
    tone: 'success' | 'error';
    undoId?: string;
    undoStatus?: string;
  } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Quick Edit Modal State
  const [quickEditItem, setQuickEditItem] = useState<NewsItem | null>(null);
  const [quickForm, setQuickForm] = useState({
    title: '',
    subtitle: '',
    categoryId: '',
    status: 'PUBLISHED',
    authorTitle: '',
  });
  const [quickEditSaving, setQuickEditSaving] = useState(false);

  const limit = 15;

  const fetchTopNewsIds = async () => {
    try {
      const res = await fetch('/api/reorder?category=top_news', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.savedIds)) {
        setTopNewsIds(data.savedIds);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlQ = new URLSearchParams(window.location.search).get('q');
      if (urlQ && urlQ.trim()) {
        setQuery(urlQ.trim());
        setSearchInput(urlQ.trim());
      }
    }
    fetch('/api/categories')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setCategories(data);
      })
      .catch((err) => console.error(err));
    fetchTopNewsIds();
  }, []);

  const fetchNewsList = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        query,
        status: statusFilter,
        categoryId: categoryFilter,
      });

      const res = await fetch(`/api/news?${params}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        setNews(data.items || []);
        setTotal(data.total || 0);
        setAllCount(data.allCount ?? data.total ?? 0);
        setPublishedCount(data.publishedCount || 0);
        setDraftCount(data.draftCount || 0);
        setTrashCount(data.trashCount || 0);
      } else {
        console.error('API return error:', data.error);
        setNews([]);
      }
    } catch (err) {
      console.error('Fetch error:', err);
      setNews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedIds([]);
    setSelectAllMatching(false);
    fetchNewsList();
  }, [page, statusFilter, categoryFilter, query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery(searchInput);
    setPage(1);
  };

  const handleTopAction = async (
    newsItem: NewsItem,
    action: 'top' | 'untop' | 'make_lead'
  ) => {
    if (action !== 'untop' && newsItem.status !== 'PUBLISHED') {
      alert('শুধুমাত্র প্রকাশিত (Published) সংবাদই Top বা Lead করা যাবে।');
      return;
    }

    setTopActionId(newsItem.id);
    try {
      const res = await fetch('/api/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'top_news',
          action,
          newsId: newsItem.id,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        if (Array.isArray(data.savedIds)) {
          setTopNewsIds(data.savedIds);
        } else {
          await fetchTopNewsIds();
        }
      } else {
        alert(data.error || 'অপারেশন সম্পন্ন করতে সমস্যা হয়েছে।');
      }
    } catch {
      alert('সার্ভারে সমস্যা হয়েছে');
    } finally {
      setTopActionId(null);
    }
  };

  // Move single post to Trash (instant, reversible via Undo or Trash tab)
  const handleMoveToTrash = async (item: NewsItem) => {
    setBusyRowId(item.id);
    setActionNotice(null);
    try {
      const res = await fetch(`/api/news/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'TRASHED' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        await Promise.all([fetchNewsList(), fetchTopNewsIds()]);
        setActionNotice({
          message: 'পোস্টটি Trash-এ পাঠানো হয়েছে।',
          tone: 'success',
          undoId: item.id,
          undoStatus: item.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
        });
      } else {
        setActionNotice({
          message: data.error || 'পোস্টটি Trash-এ পাঠানো যায়নি।',
          tone: 'error',
        });
      }
    } catch {
      setActionNotice({ message: 'সার্ভারে সংযোগ করতে সমস্যা হয়েছে।', tone: 'error' });
    } finally {
      setBusyRowId(null);
    }
  };

  // Restore post from Trash
  const handleRestore = async (id: string, restoreStatus: 'PUBLISHED' | 'DRAFT' = 'PUBLISHED') => {
    setBusyRowId(id);
    setActionNotice(null);
    try {
      const res = await fetch(`/api/news/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: restoreStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        await fetchNewsList();
        setActionNotice({
          message:
            restoreStatus === 'PUBLISHED'
              ? 'পোস্টটি সফলভাবে ফিরিয়ে এনে প্রকাশ করা হয়েছে!'
              : 'পোস্টটি ড্রাফটে ফিরিয়ে আনা হয়েছে!',
          tone: 'success',
        });
      } else {
        setActionNotice({
          message: data.error || 'পোস্ট ফিরিয়ে আনতে সমস্যা হয়েছে।',
          tone: 'error',
        });
      }
    } catch {
      setActionNotice({ message: 'সার্ভারে সংযোগ করতে সমস্যা হয়েছে।', tone: 'error' });
    } finally {
      setBusyRowId(null);
    }
  };

  // Permanently delete a single post (with clean in-app confirmation modal)
  const handlePermanentDelete = (item: NewsItem) => {
    setConfirmModal({
      title: 'স্থায়ীভাবে মুছে ফেলবেন?',
      message: `"${item.title}" পোস্টটি স্থায়ীভাবে মুছে ফেলা হবে। এটি আর ফিরিয়ে আনা যাবে না।`,
      confirmLabel: 'স্থায়ীভাবে মুছুন',
      onConfirm: async () => {
        setBusyRowId(item.id);
        try {
          const res = await fetch(`/api/news/${item.id}`, { method: 'DELETE' });
          const data = await res.json().catch(() => ({}));
          if (res.ok) {
            await Promise.all([fetchNewsList(), fetchTopNewsIds()]);
            setActionNotice({ message: 'পোস্টটি স্থায়ীভাবে মুছে ফেলা হয়েছে।', tone: 'success' });
          } else {
            setActionNotice({ message: data.error || 'পোস্ট ডিলিট করতে ব্যর্থ হয়েছে।', tone: 'error' });
          }
        } catch {
          setActionNotice({ message: 'একটি সমস্যা ঘটেছে।', tone: 'error' });
        } finally {
          setBusyRowId(null);
        }
      },
    });
  };

  // Empty entire Trash tab in one click
  const handleEmptyTrash = () => {
    if (trashCount === 0) return;
    setConfirmModal({
      title: 'Trash সম্পূর্ণ খালি করবেন?',
      message: `Trash-এ থাকা সব ${toBn(trashCount)}টি পোস্ট স্থায়ীভাবে মুছে ফেলা হবে। এটি আর ফিরিয়ে আনা যাবে না।`,
      confirmLabel: 'সব মুছে ফেলুন',
      onConfirm: async () => {
        setBulkDeleting(true);
        try {
          const res = await fetch('/api/news', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ emptyTrash: true }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok) {
            setSelectedIds([]);
            setPage(1);
            await Promise.all([fetchNewsList(), fetchTopNewsIds()]);
            setActionNotice({
              message: `Trash থেকে ${toBn(data.deletedCount ?? trashCount)}টি পোস্ট স্থায়ীভাবে মুছে ফেলা হয়েছে।`,
              tone: 'success',
            });
          } else {
            setActionNotice({ message: data.error || 'Trash খালি করতে সমস্যা হয়েছে।', tone: 'error' });
          }
        } catch {
          setActionNotice({ message: 'সার্ভারে সমস্যা হয়েছে।', tone: 'error' });
        } finally {
          setBulkDeleting(false);
        }
      },
    });
  };

  const handleBulkDelete = (deleteAllAcrossPages = false) => {
    const countToDelete = deleteAllAcrossPages ? total : selectedIds.length;
    if (countToDelete === 0) {
      setActionNotice({ message: 'অনুগ্রহ করে অন্তত একটি পোস্ট নির্বাচন করুন।', tone: 'error' });
      return;
    }

    const isTrashView = statusFilter === 'TRASHED';
    setConfirmModal({
      title: isTrashView ? 'স্থায়ীভাবে ডিলিট করবেন?' : 'পোস্টগুলো ডিলিট করবেন?',
      message: deleteAllAcrossPages
        ? `সতর্কতা! সব ${toBn(countToDelete)} টি পোস্ট স্থায়ীভাবে মুছে ফেলা হবে। এটি আর ফিরিয়ে আনা যাবে না!`
        : `নির্বাচিত ${toBn(countToDelete)} টি পোস্ট স্থায়ীভাবে মুছে ফেলা হবে।`,
      confirmLabel: 'স্থায়ীভাবে মুছুন',
      onConfirm: async () => {
        setBulkDeleting(true);
        try {
          const res = await fetch('/api/news', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(
              deleteAllAcrossPages
                ? {
                    deleteAll: true,
                    categoryId: categoryFilter || undefined,
                    status: statusFilter || undefined,
                    query: query || undefined,
                  }
                : { ids: selectedIds }
            ),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok) {
            setSelectedIds([]);
            setSelectAllMatching(false);
            setBulkAction('');
            if (deleteAllAcrossPages || selectedIds.length === news.length) {
              setPage(1);
            }
            await Promise.all([fetchNewsList(), fetchTopNewsIds()]);
            setActionNotice({
              message: `সফলভাবে ${toBn(data.deletedCount ?? countToDelete)} টি পোস্ট স্থায়ীভাবে মুছে ফেলা হয়েছে।`,
              tone: 'success',
            });
          } else {
            setActionNotice({ message: data.error || 'পোস্টগুলো মুছে ফেলতে ব্যর্থ হয়েছে।', tone: 'error' });
          }
        } catch {
          setActionNotice({ message: 'পোস্টগুলো মুছে ফেলার সময় সমস্যা হয়েছে।', tone: 'error' });
        } finally {
          setBulkDeleting(false);
        }
      },
    });
  };

  const handleBulkApply = async () => {
    if (!selectAllMatching && selectedIds.length === 0) {
      setActionNotice({ message: 'অনুগ্রহ করে অন্তত একটি পোস্ট নির্বাচন করুন।', tone: 'error' });
      return;
    }
    if (!bulkAction) {
      setActionNotice({ message: 'অনুগ্রহ করে একটি Bulk action নির্বাচন করুন।', tone: 'error' });
      return;
    }

    if (bulkAction === 'delete_permanently') {
      handleBulkDelete(selectAllMatching);
    } else if (bulkAction === 'trash') {
      setBulkDeleting(true);
      try {
        for (const id of selectedIds) {
          await fetch(`/api/news/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'TRASHED' }),
          });
        }
        const movedCount = selectedIds.length;
        setSelectedIds([]);
        setSelectAllMatching(false);
        setBulkAction('');
        await Promise.all([fetchNewsList(), fetchTopNewsIds()]);
        setActionNotice({
          message: `${toBn(movedCount)} টি পোস্ট Trash-এ পাঠানো হয়েছে।`,
          tone: 'success',
        });
      } finally {
        setBulkDeleting(false);
      }
    } else if (bulkAction === 'publish' || bulkAction === 'draft') {
      const newStatus = bulkAction === 'publish' ? 'PUBLISHED' : 'DRAFT';
      setBulkDeleting(true);
      try {
        for (const id of selectedIds) {
          await fetch(`/api/news/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus }),
          });
        }
        const updatedCount = selectedIds.length;
        setSelectedIds([]);
        setSelectAllMatching(false);
        setBulkAction('');
        await fetchNewsList();
        setActionNotice({
          message: `${toBn(updatedCount)} টি পোস্ট আপডেট করা হয়েছে।`,
          tone: 'success',
        });
      } finally {
        setBulkDeleting(false);
      }
    }
  };

  const handleOpenQuickEdit = (item: NewsItem) => {
    setQuickEditItem(item);
    setQuickForm({
      title: item.title,
      subtitle: item.subtitle || '',
      categoryId: item.categoryId || item.category?.id || '',
      status: item.status,
      authorTitle: item.authorTitle || '',
    });
  };

  const handleSaveQuickEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickEditItem) return;
    setQuickEditSaving(true);
    try {
      const res = await fetch(`/api/news/${quickEditItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: quickForm.title,
          subtitle: quickForm.subtitle,
          categoryId: quickForm.categoryId,
          status: quickForm.status,
          authorTitle: quickForm.authorTitle,
        }),
      });

      if (res.ok) {
        setQuickEditItem(null);
        await fetchNewsList();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Quick edit আপডেট করতে ব্যর্থ হয়েছে।');
      }
    } catch {
      alert('সংবাদ আপডেট করতে সমস্যা হয়েছে।');
    } finally {
      setQuickEditSaving(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === news.length && news.length > 0) {
      setSelectedIds([]);
      setSelectAllMatching(false);
    } else {
      setSelectedIds(news.map((n) => n.id));
      setSelectAllMatching(false);
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectAllMatching(false);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="bg-[#f0f0f1] min-h-screen font-sans text-[#2c3338] w-full max-w-full overflow-x-hidden p-0 m-0">
      {/* WordPress Top Page Title Bar */}
      <div className="flex items-center justify-between mb-2 pr-2 sm:pr-3">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-normal text-[#1d2327]">Posts</h1>
          <Link
            href="/admin/news/new"
            className="border border-[#2271b1] text-[#2271b1] hover:bg-[#2271b1] hover:text-white font-semibold text-xs px-2.5 py-0.5 rounded-[3px] bg-[#f6f7f7] transition"
          >
            Add Post
          </Link>
        </div>
      </div>

      {/* WordPress Status Filter Links (All | Published | Draft | Trash) */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pr-2 sm:pr-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#50575e]">
          <button
            type="button"
            onClick={() => {
              setStatusFilter('');
              setPage(1);
            }}
            className={`cursor-pointer ${
              statusFilter === ''
                ? 'font-bold text-[#000000]'
                : 'text-[#2271b1] hover:text-[#135e96]'
            }`}
          >
            All <span className="text-[#50575e]">({toBn(allCount)})</span>
          </button>
          <span>|</span>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('PUBLISHED');
              setPage(1);
            }}
            className={`cursor-pointer ${
              statusFilter === 'PUBLISHED'
                ? 'font-bold text-[#000000]'
                : 'text-[#2271b1] hover:text-[#135e96]'
            }`}
          >
            Published <span className="text-[#50575e]">({toBn(publishedCount)})</span>
          </button>
          <span>|</span>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('DRAFT');
              setPage(1);
            }}
            className={`cursor-pointer ${
              statusFilter === 'DRAFT'
                ? 'font-bold text-[#000000]'
                : 'text-[#2271b1] hover:text-[#135e96]'
            }`}
          >
            Draft <span className="text-[#50575e]">({toBn(draftCount)})</span>
          </button>
          <span>|</span>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('TRASHED');
              setPage(1);
            }}
            className={`cursor-pointer ${
              statusFilter === 'TRASHED'
                ? 'font-bold text-rose-700'
                : 'text-[#b32d2e] hover:text-rose-800'
            }`}
          >
            Trash <span className="text-[#50575e]">({toBn(trashCount)})</span>
          </button>
        </div>

        {statusFilter === 'TRASHED' && trashCount > 0 && (
          <button
            type="button"
            disabled={bulkDeleting}
            onClick={handleEmptyTrash}
            className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold px-3 py-1 rounded-md transition cursor-pointer"
          >
            <Trash2 size={13} />
            <span>Empty Trash ({toBn(trashCount)})</span>
          </button>
        )}
      </div>

      {/* Instant Action Notice / Undo Banner */}
      {actionNotice && (
        <div
          className={`mb-2.5 mr-1 sm:mr-2 px-3.5 py-2 rounded-lg border text-xs font-semibold flex flex-wrap items-center justify-between gap-2 ${
            actionNotice.tone === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <span>{actionNotice.message}</span>
          <div className="flex items-center gap-2">
            {actionNotice.undoId && (
              <button
                type="button"
                onClick={() =>
                  handleRestore(
                    actionNotice.undoId!,
                    (actionNotice.undoStatus as 'PUBLISHED' | 'DRAFT') || 'PUBLISHED'
                  )
                }
                className="underline font-bold text-[#031662] hover:text-[#0693FF] cursor-pointer"
              >
                ফিরিয়ে আনুন (Undo)
              </button>
            )}
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* WordPress Table Action Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2 mb-2 text-xs pr-1 sm:pr-2">
        {/* Left Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={bulkAction}
            onChange={(e) => setBulkAction(e.target.value)}
            className="border border-[#8c8f94] bg-white text-[#2c3338] rounded-[3px] px-2 py-0.5 outline-none text-xs"
          >
            <option value="">Bulk actions</option>
            {statusFilter === 'TRASHED' ? (
              <>
                <option value="publish">Restore &amp; Publish</option>
                <option value="draft">Restore to Draft</option>
                <option value="delete_permanently">Delete Permanently</option>
              </>
            ) : (
              <>
                <option value="publish">Publish Selected</option>
                <option value="draft">Move to Draft</option>
                <option value="trash">Move to Trash</option>
                <option value="delete_permanently">Delete Permanently</option>
              </>
            )}
          </select>
          <button
            type="button"
            onClick={handleBulkApply}
            className="border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#2271b1] hover:text-white px-2.5 py-0.5 rounded-[3px] transition font-semibold"
          >
            Apply
          </button>

          <select className="hidden md:inline-block border border-[#8c8f94] bg-white text-[#2c3338] rounded-[3px] px-2 py-0.5 outline-none text-xs">
            <option value="">All dates</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="border border-[#8c8f94] bg-white text-[#2c3338] rounded-[3px] px-2 py-1.5 md:py-0.5 outline-none text-xs flex-1 sm:flex-none"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select className="hidden md:inline-block border border-[#8c8f94] bg-white text-[#2c3338] rounded-[3px] px-2 py-0.5 outline-none text-xs">
            <option value="">All formats</option>
          </select>

          <button
            type="button"
            onClick={() => setPage(1)}
            className="border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#2271b1] hover:text-white px-2.5 py-0.5 rounded-[3px] transition font-semibold"
          >
            Filter
          </button>
        </div>

        {/* Right Search & Pagination */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder=""
              className="border border-[#8c8f94] bg-white rounded-[3px] px-2 py-0.5 text-xs outline-none focus:border-[#2271b1] w-32 sm:w-40"
            />
            <button
              type="submit"
              className="border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#2271b1] hover:text-white px-2.5 py-0.5 rounded-[3px] transition font-semibold whitespace-nowrap"
            >
              Search Posts
            </button>
          </form>

          {/* Top Pagination Count */}
          <div className="flex items-center gap-1.5 text-xs text-[#50575e]">
            <span>{toBn(total)} items</span>
            <div className="flex items-center gap-0.5 border border-[#8c8f94] bg-white rounded-[3px] px-1 py-0.5">
              <button
                type="button"
                onClick={() => setPage(1)}
                disabled={page === 1}
                className="px-1 text-[#2271b1] disabled:text-[#a7aaad] font-bold"
              >
                «
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page === 1}
                className="px-1 text-[#2271b1] disabled:text-[#a7aaad] font-bold"
              >
                ‹
              </button>
              <span className="px-1 font-semibold text-[#1d2327]">
                {toBn(page)} of {toBn(totalPages)}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                disabled={page === totalPages}
                className="px-1 text-[#2271b1] disabled:text-[#a7aaad] font-bold"
              >
                ›
              </button>
              <button
                type="button"
                onClick={() => setPage(totalPages)}
                disabled={page === totalPages}
                className="px-1 text-[#2271b1] disabled:text-[#a7aaad] font-bold"
              >
                »
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Smart Bulk Selection & Delete All Banner */}
      {(selectedIds.length > 0 || selectAllMatching) && (
        <div className="mb-2 mr-1 sm:mr-2 bg-red-50 border border-red-200 px-3 py-2 rounded-[3px] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-[#1d2327]">
            {selectAllMatching ? (
              <span className="font-bold text-red-700">
                সব {toBn(total)} টি পোস্ট একসাথে নির্বাচিত হয়েছে।
              </span>
            ) : (
              <>
                <span className="font-semibold">
                  এই পেজের {toBn(selectedIds.length)} টি পোস্ট নির্বাচিত হয়েছে।
                </span>
                {selectedIds.length === news.length && total > news.length && (
                  <button
                    type="button"
                    onClick={() => setSelectAllMatching(true)}
                    className="text-[#2271b1] hover:underline font-bold cursor-pointer"
                  >
                    সব {toBn(total)} টি পোস্ট একসাথে সিলেক্ট করুন
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedIds([]);
                setSelectAllMatching(false);
              }}
              className="text-[#50575e] hover:text-black underline cursor-pointer"
            >
              বাতিল করুন
            </button>
          </div>

          <button
            type="button"
            disabled={bulkDeleting}
            onClick={() => handleBulkDelete(selectAllMatching)}
            className="inline-flex items-center gap-1.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold px-3 py-1 rounded-[3px] transition cursor-pointer"
          >
            <Trash2 size={13} />
            <span>
              {bulkDeleting
                ? 'ডিলিট হচ্ছে...'
                : selectAllMatching
                  ? `সব ${toBn(total)} টি পোস্ট ডিলিট করুন`
                  : `নির্বাচিত ${toBn(selectedIds.length)} টি ডিলিট করুন`}
            </span>
          </button>
        </div>
      )}

      {/* Mobile Post Cards (Zero horizontal scroll, all actions touch-ready) */}
      <div className="md:hidden space-y-2.5">
        <div className="flex items-center justify-between px-1 text-xs text-slate-600">
          <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={selectedIds.length === news.length && news.length > 0}
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded border-slate-300"
            />
            <span>সব সিলেক্ট করুন</span>
          </label>
          <span>মোট {toBn(total)}টি পোস্ট</span>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500 text-sm">
            পোস্ট লোড হচ্ছে...
          </div>
        ) : news.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500 text-sm">
            কোনো পোস্ট পাওয়া যায়নি।
          </div>
        ) : (
          news.map((item) => {
            const isChecked = selectedIds.includes(item.id);
            const categoriesText = [item.category?.name, item.subCategory?.name]
              .filter(Boolean)
              .join(', ');
            const formatted = formatWPDate(item.publishedAt || item.createdAt);
            const topIdx = topNewsIds.indexOf(item.id);
            const isLead = topIdx === 0;
            const isTop = topIdx >= 0;
            const isBusy = topActionId === item.id;

            return (
              <div
                key={`mob-post-${item.id}`}
                className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5 shadow-2xs"
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleSelectOne(item.id)}
                    className="w-4 h-4 mt-1 rounded border-slate-300 shrink-0"
                  />

                  <div className="w-16 h-11 bg-slate-100 border border-slate-200 shrink-0 overflow-hidden">
                    {item.featuredImage ? (
                      <img
                        src={item.featuredImage}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-[10px]">
                        No Img
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/admin/news/${item.id}/edit`}
                      className="text-[14px] font-bold text-slate-900 leading-snug line-clamp-2 block"
                    >
                      {item.title}
                    </Link>

                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px]">
                      {isLead && (
                        <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">
                          ⭐ লিড #১
                        </span>
                      )}
                      {!isLead && isTop && (
                        <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-bold">
                          📌 টপ #{toBn(topIdx + 1)}
                        </span>
                      )}
                      <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-medium">
                        {categoriesText || 'Uncategorized'}
                      </span>
                      <span
                        className={`font-semibold ${
                          item.status === 'PUBLISHED' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {item.status === 'PUBLISHED' ? '● প্রকাশিত' : '● ড্রাফট'}
                      </span>
                      <span className="text-slate-400">{formatted.date}</span>
                    </div>
                  </div>
                </div>

                {/* Touch-Friendly Mobile Action Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                  {statusFilter === 'TRASHED' ? (
                    <>
                      <button
                        type="button"
                        disabled={busyRowId === item.id}
                        onClick={() => handleRestore(item.id, 'PUBLISHED')}
                        className="inline-flex items-center gap-1 bg-emerald-600 text-white text-[12px] font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50"
                      >
                        <span>ফিরিয়ে আনুন</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyRowId === item.id}
                        onClick={() => handleRestore(item.id, 'DRAFT')}
                        className="inline-flex items-center gap-1 bg-slate-100 text-slate-800 border border-slate-200 text-[12px] font-medium px-2.5 py-1.5 rounded-lg disabled:opacity-50"
                      >
                        <span>ড্রাফটে নিন</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyRowId === item.id}
                        onClick={() => handlePermanentDelete(item)}
                        className="ml-auto inline-flex items-center gap-1 text-[12px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-lg disabled:opacity-50"
                      >
                        <Trash2 size={12} />
                        <span>স্থায়ীভাবে মুছুন</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        href={`/admin/news/${item.id}/edit`}
                        className="inline-flex items-center gap-1 bg-[#031662] text-white text-[12px] font-semibold px-3 py-1.5 rounded-lg"
                      >
                        <Pencil size={12} />
                        <span>এডিট</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleOpenQuickEdit(item)}
                        className="inline-flex items-center gap-1 bg-slate-100 text-slate-800 border border-slate-200 text-[12px] font-medium px-2.5 py-1.5 rounded-lg"
                      >
                        <span>Quick Edit</span>
                      </button>
                      {item.status === 'PUBLISHED' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleTopAction(item, isTop ? 'untop' : 'top')}
                            className={`text-[12px] font-semibold px-2.5 py-1.5 rounded-lg border disabled:opacity-50 ${
                              isTop
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}
                          >
                            {isBusy ? '...' : isTop ? 'Untop' : '📌 Top'}
                          </button>
                          {!isLead && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleTopAction(item, 'make_lead')}
                              className="text-[12px] font-semibold px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 disabled:opacity-50"
                            >
                              ⭐ লিড
                            </button>
                          )}
                          <Link
                            href={`/${item.category?.slug || 'news'}/${item.id}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-600 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg"
                          >
                            <ExternalLink size={12} />
                            <span>দেখুন</span>
                          </Link>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={busyRowId === item.id}
                        onClick={() => handleMoveToTrash(item)}
                        className="ml-auto inline-flex items-center gap-1 text-[12px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-lg disabled:opacity-50"
                      >
                        <Trash2 size={12} />
                        <span>{busyRowId === item.id ? '...' : 'Trash'}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop WordPress Main Table */}
      <div className="hidden md:block bg-white border border-[#c3c4c7] shadow-2xs rounded-[2px] overflow-hidden w-full border-r-0 rounded-r-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs text-[#2c3338] min-w-[760px]">
            <thead>
              <tr className="border-b border-[#c3c4c7] bg-white font-bold text-[#1d2327]">
                <th className="p-2 w-8 text-center">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === news.length && news.length > 0}
                    onChange={toggleSelectAll}
                    className="rounded-[2px] border-[#8c8f94]"
                  />
                </th>
                <th className="p-2 font-bold cursor-pointer hover:text-[#2271b1] min-w-[200px]">
                  Title ⇅
                </th>
                <th className="p-2 font-bold min-w-[100px]">Secondary Title</th>
                <th className="p-2 font-bold min-w-[110px]">Author</th>
                <th className="p-2 font-bold min-w-[100px]">Categories</th>
                <th className="p-2 w-10 text-center font-bold">💬 ⇅</th>
                <th className="p-2 font-bold cursor-pointer hover:text-[#2271b1] min-w-[130px]">
                  Date ⇅
                </th>
                <th className="p-2 w-24 text-center font-bold">Image</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-[#50575e]">
                    Loading Posts...
                  </td>
                </tr>
              ) : news.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-[#50575e]">
                    No posts found.
                  </td>
                </tr>
              ) : (
                news.map((item, idx) => {
                  const isChecked = selectedIds.includes(item.id);
                  const isHovered = hoveredRowId === item.id;
                  const categoriesText = [item.category?.name, item.subCategory?.name]
                    .filter(Boolean)
                    .join(', ');
                  const formatted = formatWPDate(item.publishedAt || item.createdAt);
                  const authorDisplay = item.authorTitle || item.author?.name || 'সম্পাদক ও প্রকাশক';

                  return (
                    <tr
                      key={item.id}
                      onMouseEnter={() => setHoveredRowId(item.id)}
                      onMouseLeave={() => setHoveredRowId(null)}
                      className={`border-b border-[#f0f0f1] transition ${
                        idx % 2 === 1 ? 'bg-[#f6f7f7]' : 'bg-white'
                      } ${isChecked ? 'bg-[#f0f6fc]' : ''}`}
                    >
                      {/* Checkbox */}
                      <td className="p-2 text-center align-top pt-2.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(item.id)}
                          className="rounded-[2px] border-[#8c8f94]"
                        />
                      </td>

                      {/* Title & Row Actions */}
                      <td className="p-2 align-top space-y-1">
                        {(() => {
                          const topIdx = topNewsIds.indexOf(item.id);
                          const isTop = topIdx !== -1;
                          const isLead = topIdx === 0;
                          const isBusy = topActionId === item.id;
                          return (
                            <>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {isLead ? (
                                  <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold bg-amber-500 text-white rounded-[2px]">
                                    ★ লিড (#১)
                                  </span>
                                ) : isTop ? (
                                  <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-bold bg-[#031662] text-white rounded-[2px]">
                                    TOP #{toBn(topIdx + 1)}
                                  </span>
                                ) : null}
                                <Link
                                  href={`/admin/news/${item.id}/edit`}
                                  className="font-bold text-[#2271b1] hover:text-[#135e96] text-[13px] leading-snug"
                                >
                                  {item.title}
                                </Link>
                              </div>

                              {/* WordPress Row Action Links (always visible and clickable) */}
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#a7aaad] pt-0.5">
                                {statusFilter === 'TRASHED' ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busyRowId === item.id}
                                      onClick={() => handleRestore(item.id, 'PUBLISHED')}
                                      className="text-emerald-700 hover:underline font-semibold cursor-pointer disabled:opacity-50"
                                    >
                                      {busyRowId === item.id ? '...' : 'Restore (প্রকাশ করুন)'}
                                    </button>
                                    <span>|</span>
                                    <button
                                      type="button"
                                      disabled={busyRowId === item.id}
                                      onClick={() => handleRestore(item.id, 'DRAFT')}
                                      className="text-[#2271b1] hover:underline cursor-pointer disabled:opacity-50"
                                    >
                                      Restore as Draft
                                    </button>
                                    <span>|</span>
                                    <button
                                      type="button"
                                      disabled={busyRowId === item.id}
                                      onClick={() => handlePermanentDelete(item)}
                                      className="text-[#b32d2e] hover:underline font-semibold cursor-pointer disabled:opacity-50"
                                    >
                                      Delete Permanently
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <Link
                                      href={`/admin/news/${item.id}/edit`}
                                      className="text-[#2271b1] hover:text-[#135e96]"
                                    >
                                      Edit
                                    </Link>
                                    <span>|</span>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenQuickEdit(item)}
                                      className="text-[#2271b1] hover:text-[#135e96] cursor-pointer"
                                    >
                                      Quick Edit
                                    </button>
                                    <span>|</span>
                                    <button
                                      type="button"
                                      disabled={busyRowId === item.id}
                                      onClick={() => handleMoveToTrash(item)}
                                      className="text-[#b32d2e] hover:text-[#8a2424] cursor-pointer disabled:opacity-50"
                                    >
                                      {busyRowId === item.id ? 'Moving...' : 'Trash'}
                                    </button>
                                    <span>|</span>
                                    <Link
                                      href={`/${item.category?.slug || 'news'}/${item.id}`}
                                      target="_blank"
                                      className="text-[#2271b1] hover:text-[#135e96]"
                                    >
                                      View
                                    </Link>
                                    {item.status === 'PUBLISHED' && (
                                      <>
                                        <span>|</span>
                                        {isTop ? (
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => handleTopAction(item, 'untop')}
                                            className="text-red-600 font-bold hover:underline disabled:opacity-50 cursor-pointer"
                                          >
                                            {isBusy ? '...' : '✕ Untop'}
                                          </button>
                                        ) : (
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => handleTopAction(item, 'top')}
                                            className="text-[#031662] font-bold hover:underline disabled:opacity-50 cursor-pointer"
                                          >
                                            {isBusy ? '...' : '📌 Top করুন'}
                                          </button>
                                        )}
                                        {!isLead && (
                                          <>
                                            <span>|</span>
                                            <button
                                              type="button"
                                              disabled={isBusy}
                                              onClick={() => handleTopAction(item, 'make_lead')}
                                              className="text-[#d69e2e] font-bold hover:underline disabled:opacity-50 cursor-pointer"
                                            >
                                              ⭐ লিড (#১)
                                            </button>
                                          </>
                                        )}
                                      </>
                                    )}
                                  </>
                                )}
                              </div>
                            </>
                          );
                        })()}
                      </td>

                      {/* Secondary Title */}
                      <td className="p-2 align-top text-[#50575e]">
                        {item.subtitle || '—'}
                      </td>

                      {/* Author */}
                      <td className="p-2 align-top text-[#2271b1] hover:text-[#135e96] whitespace-pre-line leading-tight">
                        {authorDisplay}
                      </td>

                      {/* Categories */}
                      <td className="p-2 align-top text-[#2271b1] hover:text-[#135e96]">
                        {categoriesText || 'Uncategorized'}
                      </td>

                      {/* Comment */}
                      <td className="p-2 align-top text-center text-[#50575e]">
                        —
                      </td>

                      {/* Date */}
                      <td className="p-2 align-top text-[#50575e] leading-tight">
                        <div className="font-normal text-[#2c3338]">
                          {item.status === 'PUBLISHED' ? 'Published' : 'Draft'}
                        </div>
                        <div className="text-[11px] text-[#50575e]">
                          {formatted.date}
                        </div>
                        {formatted.time && (
                          <div className="text-[11px] text-[#50575e]">
                            {formatted.time}
                          </div>
                        )}
                      </td>

                      {/* Image Thumbnail */}
                      <td className="p-2 align-top text-center">
                        {item.featuredImage ? (
                          <div className="w-16 h-11 rounded-[2px] overflow-hidden border border-[#c3c4c7] bg-[#f0f0f1] mx-auto">
                            <img
                              src={item.featuredImage}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <span className="text-[#a7aaad] text-[11px]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Table Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 mt-2 text-xs pr-1 sm:pr-2">
        <div className="flex items-center gap-1.5">
          <select
            value={bulkAction}
            onChange={(e) => setBulkAction(e.target.value)}
            className="border border-[#8c8f94] bg-white text-[#2c3338] rounded-[3px] px-2 py-0.5 outline-none text-xs"
          >
            <option value="">Bulk actions</option>
            {statusFilter === 'TRASHED' ? (
              <>
                <option value="publish">Restore &amp; Publish</option>
                <option value="draft">Restore to Draft</option>
                <option value="delete_permanently">Delete Permanently</option>
              </>
            ) : (
              <>
                <option value="publish">Publish Selected</option>
                <option value="draft">Move to Draft</option>
                <option value="trash">Move to Trash</option>
                <option value="delete_permanently">Delete Permanently</option>
              </>
            )}
          </select>
          <button
            type="button"
            onClick={handleBulkApply}
            className="border border-[#2271b1] bg-[#f6f7f7] text-[#2271b1] hover:bg-[#2271b1] hover:text-white px-2.5 py-0.5 rounded-[3px] transition font-semibold"
          >
            Apply
          </button>
        </div>

        {/* Bottom Pagination */}
        <div className="flex items-center gap-2 text-xs text-[#50575e]">
          <span>{toBn(total)} items</span>
          <div className="flex items-center gap-0.5 border border-[#8c8f94] bg-white rounded-[3px] px-1 py-0.5">
            <button
              type="button"
              onClick={() => setPage(1)}
              disabled={page === 1}
              className="px-1 text-[#2271b1] disabled:text-[#a7aaad] font-bold"
            >
              «
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page === 1}
              className="px-1 text-[#2271b1] disabled:text-[#a7aaad] font-bold"
            >
              ‹
            </button>
            <span className="px-1.5 font-semibold text-[#1d2327]">
              {toBn(page)} of {toBn(totalPages)}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page === totalPages}
              className="px-1 text-[#2271b1] disabled:text-[#a7aaad] font-bold"
            >
              ›
            </button>
            <button
              type="button"
              onClick={() => setPage(totalPages)}
              disabled={page === totalPages}
              className="px-1 text-[#2271b1] disabled:text-[#a7aaad] font-bold"
            >
              »
            </button>
          </div>
        </div>
      </div>

      {/* Clean In-App Confirmation Modal (No blocked browser confirm() dialogs) */}
      {confirmModal && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={() => setConfirmModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-5 space-y-4"
          >
            <h3 className="text-[16px] font-bold text-slate-900">{confirmModal.title}</h3>
            <p className="text-[13.5px] text-slate-600 leading-relaxed">{confirmModal.message}</p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 text-[13px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmModal.onConfirm;
                  setConfirmModal(null);
                  await fn();
                }}
                className="px-4 py-2 text-[13px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition cursor-pointer"
              >
                {confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Edit Modal */}
      {quickEditItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#c3c4c7] rounded-sm shadow-xl max-w-xl w-full p-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-[#dcdcde] mb-3">
              <h2 className="text-sm font-bold text-[#1d2327]">QUICK EDIT</h2>
              <button
                type="button"
                onClick={() => setQuickEditItem(null)}
                className="text-gray-500 hover:text-red-600"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveQuickEdit} className="space-y-3">
              <div>
                <label className="block font-bold mb-1 text-[#2c3338]">Title (শিরোনাম)</label>
                <input
                  type="text"
                  value={quickForm.title}
                  onChange={(e) => setQuickForm({ ...quickForm, title: e.target.value })}
                  required
                  className="w-full border border-[#8c8f94] p-1.5 rounded-[3px] text-xs outline-none focus:border-[#2271b1]"
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-[#2c3338]">Secondary Title (উপ-শিরোনাম)</label>
                <input
                  type="text"
                  value={quickForm.subtitle}
                  onChange={(e) => setQuickForm({ ...quickForm, subtitle: e.target.value })}
                  className="w-full border border-[#8c8f94] p-1.5 rounded-[3px] text-xs outline-none focus:border-[#2271b1]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-[#2c3338]">Category (ক্যাটাগরি)</label>
                  <select
                    value={quickForm.categoryId}
                    onChange={(e) => setQuickForm({ ...quickForm, categoryId: e.target.value })}
                    required
                    className="w-full border border-[#8c8f94] p-1.5 rounded-[3px] text-xs outline-none focus:border-[#2271b1]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1 text-[#2c3338]">Status (স্ট্যাটাস)</label>
                  <select
                    value={quickForm.status}
                    onChange={(e) => setQuickForm({ ...quickForm, status: e.target.value })}
                    className="w-full border border-[#8c8f94] p-1.5 rounded-[3px] text-xs outline-none focus:border-[#2271b1]"
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 text-[#2c3338]">Author Title (রিপোর্টার/লেখকের পদবি)</label>
                <input
                  type="text"
                  value={quickForm.authorTitle}
                  onChange={(e) => setQuickForm({ ...quickForm, authorTitle: e.target.value })}
                  placeholder="যেমন: সম্পাদক ও প্রকাশক / বিশেষ প্রতিনিধি"
                  className="w-full border border-[#8c8f94] p-1.5 rounded-[3px] text-xs outline-none focus:border-[#2271b1]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#dcdcde]">
                <button
                  type="button"
                  onClick={() => setQuickEditItem(null)}
                  className="border border-[#8c8f94] px-3 py-1 rounded-[3px] hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={quickEditSaving}
                  className="bg-[#2271b1] hover:bg-[#135e96] text-white px-4 py-1 rounded-[3px] font-semibold transition"
                >
                  {quickEditSaving ? 'Saving...' : 'Update Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
