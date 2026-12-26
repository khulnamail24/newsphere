'use client';

import { useSession } from 'next-auth/react';
import { useCallback, useEffect, useState } from 'react';
import {
  Database,
  HardDriveDownload,
  FolderArchive,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Download,
  Clock,
  Terminal,
  Cloud,
  Server,
  FileArchive,
  Loader2,
  Copy,
  Check,
} from 'lucide-react';
import { AdminPageHeader, useAdminLang } from '@/components/admin-lang-context';

interface BackupSummary {
  collections: Array<{ name: string; count: number }>;
  totalCollections: number;
  totalDocuments: number;
  uploads: {
    fileCount: number;
    totalBytes: number;
  };
  staticImages: {
    fileCount: number;
    totalBytes: number;
  };
  imageKitConfigured: boolean;
  generatedAt: string;
}

interface LastBackupInfo {
  type: 'full' | 'database' | 'uploads';
  filename: string;
  sizeBytes: number;
  downloadedAt: string;
}

const LAST_BACKUP_STORAGE_KEY = 'newsphere_last_backup';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function extractFilenameFromHeader(disposition: string | null, fallback: string): string {
  if (!disposition) return fallback;
  const utfMatch = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utfMatch?.[1]) {
    try {
      return decodeURIComponent(utfMatch[1]);
    } catch {
      return utfMatch[1];
    }
  }
  const match = disposition.match(/filename="([^"]+)"/i) || disposition.match(/filename=([^;]+)/i);
  return match?.[1]?.trim() || fallback;
}

export default function AdminBackupPage() {
  const { data: session, status } = useSession();
  const { t, fmtNum, fmtDate } = useAdminLang();

  const [summary, setSummary] = useState<BackupSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloading, setDownloading] = useState<'full' | 'database' | 'uploads' | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [lastBackup, setLastBackup] = useState<LastBackupInfo | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const sessionUser = session?.user as { role?: string } | undefined;
  const role = sessionUser?.role || '';
  const isAuthorized = ['SUPER_ADMIN', 'ADMIN'].includes(role);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LAST_BACKUP_STORAGE_KEY);
      if (saved) {
        setLastBackup(JSON.parse(saved) as LastBackupInfo);
      }
    } catch {
      // ignore invalid storage values
    }
  }, []);

  const fetchSummary = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const res = await fetch('/api/admin/backup?type=summary', {
          cache: 'no-store',
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || t('Failed to load backup summary.', 'ব্যাকআপ তথ্য লোড করতে সমস্যা হয়েছে।'));
        }
        const data = (await res.json()) as BackupSummary;
        setSummary(data);
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : t('Failed to load backup summary.', 'ব্যাকআপ তথ্য লোড করতে সমস্যা হয়েছে।')
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [t]
  );

  useEffect(() => {
    if (session && isAuthorized) {
      void fetchSummary(false);
    } else if (status !== 'loading') {
      setLoading(false);
    }
  }, [session, isAuthorized, status, fetchSummary]);

  const handleDownload = async (type: 'full' | 'database' | 'uploads') => {
    if (downloading) return;
    setDownloading(type);
    setError('');
    setSuccess('');

    const fallbackName =
      type === 'database'
        ? 'newsphere-db-backup.zip'
        : type === 'uploads'
          ? 'newsphere-media-backup.zip'
          : 'newsphere-full-backup.zip';

    try {
      const res = await fetch(`/api/admin/backup?type=${type}`, {
        cache: 'no-store',
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          data.error ||
            t('Failed to generate backup file.', 'ব্যাকআপ ফাইল তৈরি করতে সমস্যা হয়েছে।')
        );
      }

      const filename = extractFilenameFromHeader(
        res.headers.get('Content-Disposition'),
        fallbackName
      );
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);

      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);

      const info: LastBackupInfo = {
        type,
        filename,
        sizeBytes: blob.size,
        downloadedAt: new Date().toISOString(),
      };
      setLastBackup(info);
      try {
        localStorage.setItem(LAST_BACKUP_STORAGE_KEY, JSON.stringify(info));
      } catch {
        // ignore storage quota errors
      }

      setSuccess(
        t(
          `Downloaded ${filename} (${formatBytes(blob.size)}) successfully.`,
          `${filename} (${formatBytes(blob.size)}) সফলভাবে ডাউনলোড হয়েছে।`
        )
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : t('Backup download failed.', 'ব্যাকআপ ডাউনলোড ব্যর্থ হয়েছে।')
      );
    } finally {
      setDownloading(null);
    }
  };

  const handleCopyCommand = async () => {
    const cmd = 'scripts\\backup-from-vps.bat';
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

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
            'Backup & Restore is restricted to Admin and Super Admin accounts.',
            'ব্যাকআপ ও রিস্টোর সেকশনটি শুধুমাত্র অ্যাডমিন ও সুপার অ্যাডমিনদের জন্য।'
          )}
        </p>
      </div>
    );
  }

  const backupTypeLabel = (type: LastBackupInfo['type']) => {
    if (type === 'full') return t('Complete Backup (.zip)', 'সম্পূর্ণ ব্যাকআপ (.zip)');
    if (type === 'database') return t('Database Only (.zip)', 'শুধু ডেটাবেস (.zip)');
    return t('All Images & Media (.zip)', 'সব ছবি ও মিডিয়া (.zip)');
  };

  const totalMediaCount =
    (summary?.uploads.fileCount ?? 0) + (summary?.staticImages?.fileCount ?? 0);
  const totalMediaBytes =
    (summary?.uploads.totalBytes ?? 0) + (summary?.staticImages?.totalBytes ?? 0);

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <AdminPageHeader
          enTitle="Backup & Restore"
          bnTitle="ব্যাকআপ ও রিস্টোর"
          enSubtitle="Download a 1-click .zip backup of all news, database records, and images directly from the dashboard."
          bnSubtitle="ড্যাশবোর্ড থেকে ১-ক্লিকেই সব নিউজ, ডেটাবেস ও ছবি একটি .zip ফাইলে ব্যাকআপ ডাউনলোড করুন।"
        />
        <button
          type="button"
          onClick={() => void fetchSummary(true)}
          disabled={refreshing || loading}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-[13px] font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
          {t('Refresh Summary', 'তথ্য রিফ্রেশ করুন')}
        </button>
      </div>

      {/* Status Banners */}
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

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">
              {t('Database Records', 'ডেটাবেস রেকর্ড')}
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#031662] flex items-center justify-center border border-blue-100">
              <Database size={16} />
            </div>
          </div>
          {loading ? (
            <div className="h-8 w-24 bg-slate-100 rounded animate-pulse" />
          ) : (
            <>
              <div className="text-2xl font-bold text-slate-900">
                {fmtNum(summary?.totalDocuments ?? 0)}
              </div>
              <p className="text-[12px] text-slate-500 mt-1">
                {t(
                  `Across ${summary?.totalCollections ?? 0} MongoDB collections`,
                  `মোট ${fmtNum(summary?.totalCollections ?? 0)}টি MongoDB কালেকশনে`
                )}
              </p>
            </>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">
              {t('All Server Images & Media', 'সার্ভারের সব ছবি ও মিডিয়া')}
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
              <FolderArchive size={16} />
            </div>
          </div>
          {loading ? (
            <div className="h-8 w-24 bg-slate-100 rounded animate-pulse" />
          ) : (
            <>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-2xl font-bold text-slate-900">
                  {fmtNum(totalMediaCount)}
                </span>
                <span className="text-[13px] font-medium text-slate-500">
                  ({formatBytes(totalMediaBytes)})
                </span>
              </div>
              <p className="text-[12px] text-slate-500 mt-1">
                {t(
                  `${summary?.uploads.fileCount ?? 0} uploaded • ${summary?.staticImages?.fileCount ?? 0} static`,
                  `${fmtNum(summary?.uploads.fileCount ?? 0)}টি আপলোড • ${fmtNum(summary?.staticImages?.fileCount ?? 0)}টি স্ট্যাটিক`
                )}
              </p>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                    summary?.imageKitConfigured
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  <Cloud size={11} />
                  {summary?.imageKitConfigured
                    ? t('ImageKit Active', 'ImageKit চালু আছে')
                    : t('ImageKit Inactive', 'ImageKit বন্ধ আছে')}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">
              {t('Last Download', 'সর্বশেষ ডাউনলোড')}
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <Clock size={16} />
            </div>
          </div>
          {lastBackup ? (
            <>
              <div className="text-[15px] font-bold text-slate-900">
                {fmtDate(lastBackup.downloadedAt, {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
              <p className="text-[12px] text-slate-500 mt-1 truncate" title={lastBackup.filename}>
                {backupTypeLabel(lastBackup.type)} • {formatBytes(lastBackup.sizeBytes)}
              </p>
            </>
          ) : (
            <>
              <div className="text-[16px] font-bold text-slate-900">
                {t('Not yet downloaded', 'এখনো নেওয়া হয়নি')}
              </div>
              <p className="text-[12px] text-slate-500 mt-1">
                {t(
                  'Recommended: download a backup once a week.',
                  'পরামর্শ: সপ্তাহে অন্তত একবার ব্যাকআপ রাখুন।'
                )}
              </p>
            </>
          )}
        </div>
      </div>

      {/* 1-Click Download Options */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Complete Backup */}
        <div className="bg-white border-2 border-[#031662]/25 rounded-xl p-5 flex flex-col justify-between relative">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="w-10 h-10 rounded-xl bg-[#031662]/10 text-[#031662] flex items-center justify-center">
                <HardDriveDownload size={20} />
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#031662] text-white">
                <ShieldCheck size={12} />
                {t('Recommended', 'সাজেস্টেড')}
              </span>
            </div>
            <h3 className="text-[15px] font-bold text-slate-900">
              {t('Complete Backup (.zip)', 'সম্পূর্ণ ব্যাকআপ (.zip)')}
            </h3>
            <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">
              {t(
                'Packages all MongoDB collections (database.json), uploaded photos (uploads/), static site & gallery images (images/), and restore guide into one Windows-ready .zip file.',
                'একটি .zip ফাইলেই সব নিউজ ও ডেটাবেস (database.json), আপলোড করা সব ছবি (uploads/), স্ট্যাটিক ও গ্যালারি ছবি (images/) এবং রিস্টোর নির্দেশনা পাবেন।'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleDownload('full')}
            disabled={downloading !== null || loading}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#031662] hover:bg-[#05238f] text-white text-[13px] font-semibold transition-colors disabled:opacity-60"
          >
            {downloading === 'full' ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                {t('Preparing ZIP...', 'ZIP তৈরি হচ্ছে...')}
              </>
            ) : (
              <>
                <Download size={16} />
                {t('Download Full .zip Backup', 'সম্পূর্ণ .zip ব্যাকআপ ডাউনলোড')}
              </>
            )}
          </button>
        </div>

        {/* Database Only */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <Database size={20} />
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">
                .zip
              </span>
            </div>
            <h3 className="text-[15px] font-bold text-slate-900">
              {t('Database Only (.zip)', 'শুধু ডেটাবেস (.zip)')}
            </h3>
            <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">
              {t(
                'Fast compressed .zip export of all news articles, categories, users, comments, ads, galleries, breaking news, prayer times, and Base64 DB images.',
                'সব নিউজ, ক্যাটাগরি, ইউজার, কমেন্ট, বিজ্ঞাপন, গ্যালারি, ব্রেকিং নিউজ, নামাজের সময়সূচি ও ডেটাবেসে থাকা ছবির দ্রুত .zip ব্যাকআপ।'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleDownload('database')}
            disabled={downloading !== null || loading}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[13px] font-semibold transition-colors disabled:opacity-60"
          >
            {downloading === 'database' ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                {t('Exporting Database...', 'ডেটাবেস এক্সপোর্ট হচ্ছে...')}
              </>
            ) : (
              <>
                <Download size={16} />
                {t('Download Database (.zip)', 'ডেটাবেস ডাউনলোড (.zip)')}
              </>
            )}
          </button>
        </div>

        {/* All Images & Media Only */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <FileArchive size={20} />
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">
                .zip
              </span>
            </div>
            <h3 className="text-[15px] font-bold text-slate-900">
              {t('All Images & Media (.zip)', 'সব ছবি ও মিডিয়া (.zip)')}
            </h3>
            <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">
              {summary && totalMediaCount === 0
                ? t(
                    'No local files were found in public/uploads/ or public/images/ right now.',
                    'এই মুহূর্তে public/uploads/ বা public/images/ ফোল্ডারে কোনো ফাইল নেই।'
                  )
                : t(
                    'Downloads all uploaded news photos (uploads/) and static site/gallery images (images/) in a single Windows-compatible .zip file.',
                    'আপলোড করা সব নিউজের ছবি (uploads/) এবং সাইটের স্ট্যাটিক ও গ্যালারি ছবি (images/) একটি .zip ফাইলে ডাউনলোড করুন।'
                  )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleDownload('uploads')}
            disabled={
              downloading !== null ||
              loading ||
              !summary ||
              totalMediaCount === 0
            }
            className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-[13px] font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {downloading === 'uploads' ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                {t('Creating ZIP...', 'ZIP তৈরি হচ্ছে...')}
              </>
            ) : (
              <>
                <Download size={16} />
                {summary && totalMediaCount === 0
                  ? t('No Image Files Available', 'কোনো ছবি ফাইল নেই')
                  : t('Download Images (.zip)', 'ছবি ডাউনলোড (.zip)')}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Collections Breakdown */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-[14px] font-bold text-slate-900">
              {t('Database Collections Breakdown', 'ডেটাবেস কালেকশন তালিকা')}
            </h3>
            <p className="text-[12px] text-slate-500 mt-0.5">
              {t(
                'Every non-system collection below is automatically included in your backup.',
                'নিচের প্রতিটি কালেকশন স্বয়ংক্রিয়ভাবে আপনার ব্যাকআপে যুক্ত থাকবে।'
              )}
            </p>
          </div>
          {summary && (
            <span className="text-[11px] font-medium text-slate-500 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-full shrink-0">
              {fmtNum(summary.totalCollections)} {t('collections', 'কালেকশন')}
            </span>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : summary && summary.collections.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
            {summary.collections.map((col) => (
              <div
                key={col.name}
                className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200"
              >
                <span className="text-[12px] font-medium text-slate-700 truncate" title={col.name}>
                  {col.name}
                </span>
                <span className="text-[12px] font-bold text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded-md shrink-0">
                  {fmtNum(col.count)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[13px] text-slate-500">
            {t('No collections found.', 'কোনো কালেকশন পাওয়া যায়নি।')}
          </p>
        )}
      </div>

      {/* Security & Windows Full-Server Backup Info */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row gap-4">
        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-[#031662] flex items-center justify-center shrink-0">
          <Server size={20} />
        </div>
        <div className="space-y-2.5 flex-1 min-w-0">
          <h3 className="text-[14px] font-bold text-slate-900">
            {t(
              'Security Note & Full VPS Backup (Windows 1-Click Script)',
              'নিরাপত্তা নোট ও সম্পূর্ণ VPS ব্যাকআপ (Windows ১-ক্লিক স্ক্রিপ্ট)'
            )}
          </h3>
          <p className="text-[13px] text-slate-600 leading-relaxed">
            {t(
              'For security, secret server files (.env passwords, API keys, and Nginx configuration) are never exposed through the browser. To pull a complete server backup—including .env, Nginx config, redeploy.sh, public/uploads/, and database.json—straight to D:\\NEWSphere-Backups on your Windows PC, double-click:',
              'নিরাপত্তার কারণে গোপন সার্ভার ফাইল (.env পাসওয়ার্ড, API কী ও Nginx কনফিগ) ব্রাউজার দিয়ে ডাউনলোড করা হয় না। .env, Nginx কনফিগ, redeploy.sh, public/uploads/ এবং database.json সহ সম্পূর্ণ ব্যাকআপ সরাসরি আপনার Windows পিসির D:\\NEWSphere-Backups ফোল্ডারে নিতে নিচের ফাইলটি ডাবল-ক্লিক করুন:'
            )}
          </p>
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 max-w-md">
            <Terminal size={14} className="text-slate-400 shrink-0" />
            <code className="text-[12px] font-mono text-slate-800 truncate flex-1">
              scripts\backup-from-vps.bat
            </code>
            <button
              type="button"
              onClick={() => void handleCopyCommand()}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 rounded hover:bg-slate-100 transition-colors shrink-0"
            >
              {copiedCmd ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
              {copiedCmd ? t('Copied', 'কপি হয়েছে') : t('Copy', 'কপি')}
            </button>
          </div>
          <p className="text-[12px] text-slate-500">
            {t(
              'Tip: Always store at least one backup copy outside your VPS (your PC or Google Drive).',
              'পরামর্শ: VPS নষ্ট হলেও ডেটা সুরক্ষিত রাখতে সবসময় অন্তত একটি ব্যাকআপ কপি নিজের পিসি বা Google Drive-এ রাখুন।'
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
