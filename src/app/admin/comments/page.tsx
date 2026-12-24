'use client';

import { useSession } from 'next-auth/react';
import { useEffect, useState, useCallback } from 'react';
import {
  MessageSquare,
  Check,
  Trash2,
  X,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Clock,
} from 'lucide-react';
import Link from 'next/link';
import { useAdminLang } from '@/components/admin-lang-context';

interface Comment {
  id: string;
  name: string;
  comment: string;
  approved: boolean;
  createdAt: string;
  news: {
    id: string;
    title: string;
    slug: string;
  };
}

export default function CommentsModerationPage() {
  const { data: session, status } = useSession();
  const { t, fmtNum, fmtDate } = useAdminLang();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'pending' | 'approved'>('pending');
  const [deleteTarget, setDeleteTarget] = useState<Comment | null>(null);
  const [deleting, setDeleting] = useState(false);

  const userRole = (session?.user as { role?: string } | undefined)?.role || '';

  const fetchComments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const isApproved = activeTab === 'approved';
      const res = await fetch(`/api/comments?approved=${isApproved}`);
      if (!res.ok) {
        throw new Error('Failed to load comments.');
      }
      const data = await res.json();
      setComments(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred.');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    if (session && ['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(userRole)) {
      fetchComments();
    }
  }, [session, userRole, fetchComments]);

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-7 w-7 border-2 border-slate-200 border-t-[#031662]" />
      </div>
    );
  }

  if (!session || !['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(userRole)) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto my-12">
        <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center mx-auto mb-3 border border-rose-100">
          <MessageSquare size={22} />
        </div>
        <h2 className="text-[16px] font-bold text-slate-900">{t('Unauthorized Access', 'অননুমোদিত প্রবেশ')}</h2>
        <p className="text-[13px] text-slate-500 mt-1">
          {t(
            'This section is restricted to Administrators and Editors.',
            'এই সেকশনটি শুধুমাত্র অ্যাডমিন এবং এডিটরদের জন্য।'
          )}
        </p>
      </div>
    );
  }

  const handleApproveToggle = async (commentId: string, approve: boolean) => {
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approved: approve }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update comment status.');
      }

      setSuccess(approve ? 'Comment approved and published.' : 'Comment moved back to pending.');
      fetchComments();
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
      const res = await fetch(`/api/comments/${deleteTarget.id}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete comment.');
      }

      setSuccess('Comment deleted permanently.');
      setDeleteTarget(null);
      fetchComments();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[20px] sm:text-[22px] font-bold text-slate-900 tracking-tight">
              {t('Comments Moderation', 'মন্তব্য ব্যবস্থাপনা')}
            </h1>
            <span className="text-[12px] font-medium bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full border border-slate-200">
              {fmtNum(comments.length)}{' '}
              {activeTab === 'pending'
                ? t('Pending', 'অপেক্ষমাণ')
                : t('Approved', 'অনুমোদিত')}
            </span>
          </div>
          <p className="text-[13px] text-slate-500 mt-0.5">
            {t(
              'Review, approve, or remove reader comments submitted on news articles.',
              'সংবাদে পাঠকদের পাঠানো মন্তব্য পর্যালোচনা, অনুমোদন বা মুছে ফেলুন।'
            )}
          </p>
        </div>

        {/* Segmented Tabs */}
        <div className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-[12.5px] font-semibold transition ${
              activeTab === 'pending'
                ? 'bg-[#031662] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock size={14} />
            <span>{t('Pending', 'অপেক্ষমাণ')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('approved')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-[12.5px] font-semibold transition ${
              activeTab === 'approved'
                ? 'bg-[#031662] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CheckCircle2 size={14} />
            <span>{t('Approved', 'অনুমোদিত')}</span>
          </button>
        </div>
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

      {/* Comments List */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400 text-[13px]">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-slate-200 border-t-[#031662] mx-auto mb-2.5" />
          {t('Loading comments...', 'মন্তব্য লোড হচ্ছে...')}
        </div>
      ) : comments.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
          <MessageCircle size={32} className="mx-auto text-slate-300 mb-2.5" />
          <p className="text-[13px] font-medium text-slate-500">
            {activeTab === 'pending'
              ? t('No pending comments right now.', 'কোনো অপেক্ষমাণ মন্তব্য নেই।')
              : t('No approved comments right now.', 'কোনো অনুমোদিত মন্তব্য নেই।')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-2.5 min-w-0 flex-1">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-semibold text-[13px] shrink-0">
                    {comment.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 text-[14px] truncate">
                      {comment.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {fmtDate(comment.createdAt, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>

                <p className="text-[13.5px] text-slate-800 whitespace-pre-line leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                  &ldquo;{comment.comment}&rdquo;
                </p>

                {comment.news && (
                  <div className="flex items-center gap-1.5 text-[12px] min-w-0">
                    <span className="text-slate-400 shrink-0">{t('Article:', 'সংবাদ:')}</span>
                    <Link
                      href={`/${comment.news.slug}`}
                      target="_blank"
                      className="text-[#031662] hover:text-[#0693FF] hover:underline font-medium inline-flex items-center gap-1 truncate"
                    >
                      <span className="truncate">{comment.news.title}</span>
                      <ExternalLink size={12} className="shrink-0" />
                    </Link>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
                {activeTab === 'pending' ? (
                  <button
                    type="button"
                    onClick={() => handleApproveToggle(comment.id, true)}
                    className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[12.5px] font-semibold px-3.5 py-2 rounded-lg transition"
                  >
                    <Check size={14} />
                    <span>{t('Approve', 'অনুমোদন')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleApproveToggle(comment.id, false)}
                    className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-[12.5px] font-semibold px-3.5 py-2 rounded-lg transition"
                  >
                    <X size={14} />
                    <span>{t('Unapprove', 'বাতিল করুন')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeleteTarget(comment)}
                  className="inline-flex items-center justify-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[12.5px] font-semibold px-3 py-2 rounded-lg transition"
                >
                  <Trash2 size={14} />
                  <span>{t('Delete', 'মুছুন')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-5 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-bold text-slate-900">{t('Delete Comment', 'মন্তব্য মুছবেন?')}</h3>
                <p className="text-[13px] text-slate-500 mt-1">
                  {t('Permanently delete this comment by', 'স্থায়ীভাবে মুছে ফেলতে চান এই মন্তব্যটি —')}{' '}
                  <span className="font-semibold text-slate-800">{deleteTarget.name}</span>?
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
