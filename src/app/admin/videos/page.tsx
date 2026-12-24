'use client';

import { useEffect, useState } from 'react';
import {
  Trash2,
  Video,
  Play,
  CheckCircle2,
  AlertCircle,
  Film,
  X,
  ExternalLink,
} from 'lucide-react';

interface GalleryVideo {
  id: string;
  youtubeUrl: string;
  title: string;
  categoryTag?: string;
  description?: string;
  order: number;
}

export default function VideoGalleryManagement() {
  const [videos, setVideos] = useState<GalleryVideo[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [title, setTitle] = useState('');
  const [categoryTag, setCategoryTag] = useState('');
  const [description, setDescription] = useState('');
  const [order, setOrder] = useState('0');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<GalleryVideo | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchVideos = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/videos');
      const data = await res.json();
      if (res.ok) {
        setVideos(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  const getYoutubeId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  };

  const isFacebookUrl = (url: string) => /facebook\.com|fb\.watch/i.test(url);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!youtubeUrl.trim() || !title.trim()) {
      setError('Video URL and Title are required.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          youtubeUrl: youtubeUrl.trim(),
          title: title.trim(),
          categoryTag: categoryTag.trim(),
          description: description.trim(),
          order: parseInt(order, 10) || 0,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSuccess('Video added to gallery successfully.');
        setYoutubeUrl('');
        setTitle('');
        setCategoryTag('');
        setDescription('');
        setOrder('0');
        fetchVideos();
      } else {
        setError(data.error || 'Failed to save video.');
      }
    } catch {
      setError('Failed to send request.');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      const res = await fetch(`/api/videos/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setSuccess('Video deleted successfully.');
        setDeleteTarget(null);
        fetchVideos();
      } else {
        const err = await res.json();
        setError(err.error || 'Failed to delete video.');
        setDeleteTarget(null);
      }
    } catch {
      setError('Network error.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const previewYtId = youtubeUrl ? getYoutubeId(youtubeUrl) : null;

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[20px] sm:text-[22px] font-bold text-slate-900 tracking-tight">
              Video Gallery
            </h1>
            <span className="text-[12px] font-medium bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full border border-slate-200">
              {videos.length} Videos
            </span>
          </div>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Publish YouTube or Facebook video links for the homepage and video gallery section.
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
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add Video Form */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden lg:sticky lg:top-20">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
            <Film size={16} className="text-[#031662]" />
            <h2 className="text-[14px] font-semibold text-slate-900">Add New Video</h2>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                Video Title <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. বিশেষ প্রতিবেদন"
                className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                Video URL (YouTube or Facebook) <span className="text-rose-600">*</span>
              </label>
              <input
                type="url"
                required
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.facebook.com/share/v/... or YouTube URL"
                className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
              />
            </div>

            {previewYtId && (
              <div className="aspect-video rounded-lg overflow-hidden border border-slate-200 bg-black">
                <iframe
                  src={`https://www.youtube.com/embed/${previewYtId}`}
                  className="w-full h-full"
                  title="YouTube Preview"
                />
              </div>
            )}

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                Tag / Label (Optional)
              </label>
              <input
                type="text"
                value={categoryTag}
                onChange={(e) => setCategoryTag(e.target.value)}
                placeholder="e.g. NEWSphere Video"
                className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                Thumbnail Path or Summary (Optional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Paste custom thumbnail URL (/images/...) or short summary"
                className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                Sort Order
              </label>
              <input
                type="number"
                value={order}
                onChange={(e) => setOrder(e.target.value)}
                className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#031662] transition"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#031662] hover:bg-[#0693FF] text-white font-semibold text-[13px] py-2.5 px-4 rounded-lg transition disabled:opacity-50"
            >
              {submitting ? 'Adding...' : 'Add to Gallery'}
            </button>
          </form>
        </div>

        {/* Video List */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-slate-900 flex items-center gap-2">
              <Video size={16} className="text-slate-500" />
              <span>Published Videos</span>
            </h2>
            <span className="text-[12px] text-slate-400">{videos.length} total</span>
          </div>

          <div className="p-4 sm:p-5">
            {loading ? (
              <div className="text-center py-12 text-slate-400 text-[13px]">
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-slate-200 border-t-[#031662] mx-auto mb-2.5" />
                Loading videos...
              </div>
            ) : videos.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-[13px]">
                No videos added yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {videos.map((vid) => {
                  const ytId = getYoutubeId(vid.youtubeUrl);
                  const isFb = isFacebookUrl(vid.youtubeUrl);
                  const thumbUrl =
                    vid.description &&
                    (vid.description.startsWith('/') || vid.description.startsWith('http'))
                      ? vid.description
                      : ytId
                      ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
                      : null;

                  return (
                    <div
                      key={vid.id}
                      className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col justify-between group"
                    >
                      <div>
                        <div className="aspect-video bg-slate-900 overflow-hidden relative flex items-center justify-center">
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={vid.title}
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-300 opacity-90"
                            />
                          ) : (
                            <Video size={28} className="text-slate-500" />
                          )}
                          <div className="w-10 h-10 rounded-full bg-[#031662]/90 text-white flex items-center justify-center absolute shadow-md group-hover:scale-105 transition">
                            <Play size={16} className="fill-white ml-0.5" />
                          </div>
                          <span className="absolute top-2 left-2 bg-slate-900/80 text-white text-[11px] font-medium px-2 py-0.5 rounded-md">
                            #{vid.order}
                          </span>
                          <span className="absolute top-2 right-2 bg-slate-900/80 text-white text-[10px] font-semibold px-2 py-0.5 rounded-md">
                            {isFb ? 'Facebook' : ytId ? 'YouTube' : 'Video'}
                          </span>
                        </div>
                        <div className="p-3.5 space-y-1">
                          <h4 className="font-semibold text-slate-900 text-[13px] line-clamp-2 leading-snug">
                            {vid.title}
                          </h4>
                          {vid.categoryTag && (
                            <span className="inline-block text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                              {vid.categoryTag}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="px-3.5 py-2.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-2">
                        <a
                          href={vid.youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-600 hover:text-[#031662] transition"
                        >
                          <ExternalLink size={13} />
                          <span>Open link</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(vid)}
                          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-rose-600 hover:bg-rose-50 px-2.5 py-1 rounded-lg transition"
                        >
                          <Trash2 size={14} />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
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
                <h3 className="text-[15px] font-bold text-slate-900">Delete Video</h3>
                <p className="text-[13px] text-slate-500 mt-1">
                  Remove{' '}
                  <span className="font-semibold text-slate-800">&ldquo;{deleteTarget.title}&rdquo;</span>{' '}
                  from the video gallery?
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
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="px-3.5 py-2 text-[13px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
