'use client';

import { useEffect, useState, useRef } from 'react';
import {
  Pencil,
  Trash2,
  ChevronRight,
  Folder,
  FolderPlus,
  CheckCircle2,
  AlertCircle,
  Layers,
  Search,
  X,
} from 'lucide-react';
import { useAdminLang } from '@/components/admin-lang-context';

interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  order: number;
  subCategories?: Category[];
  _count?: {
    news: number;
  };
}

export default function CategoryManagement() {
  const { t, fmtNum } = useAdminLang();
  const [categories, setCategories] = useState<Category[]>([]);
  const [parentOptions, setParentOptions] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Form fields
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [parentId, setParentId] = useState('');
  const [order, setOrder] = useState('0');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const formRef = useRef<HTMLDivElement>(null);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/categories');
      const data = await res.json();
      if (res.ok) {
        setCategories(data);
        setParentOptions(data.filter((c: Category) => c.parentId === null));
      } else {
        setError(data.error || 'Failed to load categories.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleEdit = (category: Category) => {
    setEditingId(category.id);
    setName(category.name);
    setSlug(category.slug);
    setParentId(category.parentId || '');
    setOrder(category.order.toString());
    setError('');
    setSuccess('');
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setName('');
    setSlug('');
    setParentId('');
    setOrder('0');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) {
      setError('Name and slug are required.');
      return;
    }

    setFormLoading(true);
    setError('');
    setSuccess('');

    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      parentId: parentId || null,
      order: parseInt(order, 10) || 0,
    };

    try {
      const url = editingId ? `/api/categories/${editingId}` : '/api/categories';
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess(editingId ? 'Category updated successfully.' : 'New category created successfully.');
        handleCancel();
        fetchCategories();
      } else {
        setError(data.error || 'An error occurred.');
      }
    } catch {
      setError('Failed to send request.');
    } finally {
      setFormLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`/api/categories/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (res.ok) {
        setSuccess(`"${deleteTarget.name}" deleted successfully.`);
        if (editingId === deleteTarget.id) handleCancel();
        setDeleteTarget(null);
        fetchCategories();
      } else {
        setError(data.error || 'Failed to delete category.');
        setDeleteTarget(null);
      }
    } catch {
      setError('An error occurred during deletion.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const totalSubCount = categories.reduce(
    (sum, cat) => sum + (cat.subCategories?.length || 0),
    0
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredCategories = normalizedQuery
    ? categories.filter((cat) => {
        const matchParent =
          cat.name.toLowerCase().includes(normalizedQuery) ||
          cat.slug.toLowerCase().includes(normalizedQuery);
        const matchSub = cat.subCategories?.some(
          (sub) =>
            sub.name.toLowerCase().includes(normalizedQuery) ||
            sub.slug.toLowerCase().includes(normalizedQuery)
        );
        return matchParent || matchSub;
      })
    : categories;

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[20px] sm:text-[22px] font-bold text-slate-900 tracking-tight">
              {t('Categories', 'ক্যাটাগরি')}
            </h1>
            <span className="text-[12px] font-medium bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full border border-slate-200">
              {t(
                `${categories.length} Primary · ${totalSubCount} Sub`,
                `${fmtNum(categories.length)}টি মূল · ${fmtNum(totalSubCount)}টি উপ-বিভাগ`
              )}
            </span>
          </div>
          <p className="text-[13px] text-slate-500 mt-0.5">
            {t(
              'Organize primary news sections and district or topic sub-categories.',
              'মূল সংবাদ বিভাগ এবং জেলা বা বিষয়ভিত্তিক উপ-বিভাগ পরিচালনা করুন।'
            )}
          </p>
        </div>
      </div>

      {/* Feedback Alerts */}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-[13px] font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccess('')}
            className="text-emerald-600 hover:text-emerald-900 p-0.5"
            aria-label="Dismiss"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-[13px] font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            className="text-rose-600 hover:text-rose-900 p-0.5"
            aria-label="Dismiss"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Category Form */}
        <div
          ref={formRef}
          className="lg:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden lg:sticky lg:top-20"
        >
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-slate-900 flex items-center gap-2">
              <FolderPlus size={16} className="text-[#031662]" />
              <span>{editingId ? t('Edit Category', 'ক্যাটাগরি এডিট করুন') : t('Add Category', 'নতুন ক্যাটাগরি')}</span>
            </h2>
            {editingId && (
              <span className="text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-md">
                {t('Editing', 'এডিটিং')}
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                {t('Category Name', 'ক্যাটাগরির নাম')} <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[13px] bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
                placeholder={t('e.g. Bangladesh', 'যেমন: বাংলাদেশ')}
                required
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                {t('URL Slug', 'URL স্লাগ')} <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[13px] font-mono bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
                placeholder="e.g. bangladesh"
                required
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                {t('Parent Category', 'প্যারেন্ট ক্যাটাগরি')}
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[13px] bg-white text-slate-900 focus:outline-none focus:border-[#031662] transition cursor-pointer"
              >
                <option value="">{t('None (Primary Category)', 'নেই (মূল ক্যাটাগরি)')}</option>
                {parentOptions
                  .filter((opt) => opt.id !== editingId)
                  .map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                {t('Sort Order', 'সাজানোর ক্রম')}
              </label>
              <input
                type="number"
                value={order}
                onChange={(e) => setOrder(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-[13px] bg-white text-slate-900 focus:outline-none focus:border-[#031662] transition"
                placeholder="0"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={formLoading}
                className="flex-1 bg-[#031662] hover:bg-[#0693FF] text-white text-[13px] font-semibold py-2.5 px-4 rounded-lg transition disabled:opacity-50"
              >
                {formLoading
                  ? t('Saving...', 'সেভ হচ্ছে...')
                  : editingId
                  ? t('Update Category', 'আপডেট করুন')
                  : t('Create Category', 'তৈরি করুন')}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-medium py-2.5 px-3.5 rounded-lg transition"
                >
                  {t('Cancel', 'বাতিল')}
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Category Hierarchy List */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-[14px] font-semibold text-slate-900 flex items-center gap-2">
              <Layers size={16} className="text-slate-500" />
              <span>{t('Category Hierarchy', 'ক্যাটাগরি তালিকা')}</span>
            </h2>
            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Filter by name or slug...', 'নাম বা স্লাগ দিয়ে খুঁজুন...')}
                className="w-full pl-8 pr-8 py-1.5 text-[12px] bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#031662] transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="p-4 sm:p-5">
            {loading ? (
              <div className="text-center py-12 text-slate-400 text-[13px]">
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-slate-200 border-t-[#031662] mx-auto mb-2.5" />
                {t('Loading categories...', 'ক্যাটাগরি লোড হচ্ছে...')}
              </div>
            ) : filteredCategories.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-[13px]">
                {searchQuery
                  ? t('No matching categories found.', 'মিলে যাওয়া কোনো ক্যাটাগরি পাওয়া যায়নি।')
                  : t('No categories found.', 'কোনো ক্যাটাগরি পাওয়া যায়নি।')}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredCategories.map((cat) => (
                  <div
                    key={cat.id}
                    className={`border rounded-xl overflow-hidden transition ${
                      editingId === cat.id
                        ? 'border-[#031662] ring-1 ring-[#031662]/15'
                        : 'border-slate-200'
                    }`}
                  >
                    {/* Parent Row */}
                    <div className="bg-slate-50 px-3.5 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#031662] flex items-center justify-center border border-blue-100 shrink-0">
                          <Folder size={15} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 text-[14px] truncate">
                            {cat.name}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 truncate">
                            /{cat.slug}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2 pl-11 sm:pl-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                            {t(`${cat._count?.news || 0} posts`, `${fmtNum(cat._count?.news || 0)}টি পোস্ট`)}
                          </span>
                          <span className="text-[11px] font-medium text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                            #{fmtNum(cat.order)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleEdit(cat)}
                            className="p-1.5 text-slate-500 hover:text-[#031662] hover:bg-blue-50 rounded-lg transition"
                            title="Edit category"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(cat)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Delete category"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Subcategories */}
                    {cat.subCategories && cat.subCategories.length > 0 && (
                      <div className="divide-y divide-slate-100 bg-white border-t border-slate-100">
                        {cat.subCategories.map((sub) => (
                          <div
                            key={sub.id}
                            className={`pl-6 sm:pl-10 pr-3.5 sm:pr-4 py-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50 transition ${
                              editingId === sub.id ? 'bg-blue-50/50' : ''
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <ChevronRight size={14} className="text-slate-400 shrink-0" />
                              <span className="text-[13px] font-medium text-slate-800 truncate">
                                {sub.name}
                              </span>
                              <span className="text-[11px] font-mono text-slate-400 truncate hidden sm:inline">
                                /{sub.slug}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[11px] text-slate-400 font-mono">
                                #{sub.order}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleEdit(sub)}
                                className="p-1.5 text-slate-500 hover:text-[#031662] hover:bg-blue-50 rounded-lg transition"
                                title="Edit sub-category"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(sub)}
                                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                title="Delete sub-category"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-5 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-bold text-slate-900">{t('Delete Category', 'ক্যাটাগরি মুছবেন?')}</h3>
                <p className="text-[13px] text-slate-500 mt-1">
                  {t('Are you sure you want to delete', 'আপনি কি নিশ্চিত যে মুছতে চান')}{' '}
                  <span className="font-semibold text-slate-800">&ldquo;{deleteTarget.name}&rdquo;</span>?
                  {deleteTarget.subCategories && deleteTarget.subCategories.length > 0
                    ? t(
                        ` This will also remove its ${deleteTarget.subCategories.length} sub-categories.`,
                        ` এর সাথে থাকা ${fmtNum(deleteTarget.subCategories.length)}টি উপ-বিভাগও মুছে যাবে।`
                      )
                    : ''}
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
