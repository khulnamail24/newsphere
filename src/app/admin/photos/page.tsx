'use client';

import { useEffect, useState } from 'react';
import {
  Upload,
  X,
  Trash2,
  Camera,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
} from 'lucide-react';

interface GalleryPhoto {
  id: string;
  imageUrl: string;
  caption?: string;
  credit?: string;
  order: number;
}

export default function PhotoGalleryManagement() {
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [imageUrl, setImageUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [credit, setCredit] = useState('');
  const [order, setOrder] = useState('0');

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<GalleryPhoto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPhotos = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/photos');
      const data = await res.json();
      if (res.ok) {
        setPhotos(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPhotos();
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setImageUrl(data.url);
      } else {
        setError(data.error || 'Failed to upload photo.');
      }
    } catch {
      setError('Upload error occurred.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl) {
      setError('Photo upload is required.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/photos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl,
          caption: caption.trim() || null,
          credit: credit.trim() || null,
          order: parseInt(order, 10) || 0,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSuccess('Photo added to gallery successfully.');
        setImageUrl('');
        setCaption('');
        setCredit('');
        setOrder('0');
        fetchPhotos();
      } else {
        setError(data.error || 'Failed to save photo.');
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
      const res = await fetch(`/api/photos/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setSuccess('Photo deleted successfully.');
        setDeleteTarget(null);
        fetchPhotos();
      } else {
        const err = await res.json();
        setError(err.error || 'Failed to delete photo.');
        setDeleteTarget(null);
      }
    } catch {
      setError('Network error occurred.');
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
              Photo Gallery
            </h1>
            <span className="text-[12px] font-medium bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full border border-slate-200">
              {photos.length} Photos
            </span>
          </div>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Upload editorial photos, captions, and credits for the homepage and photo gallery.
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
        {/* Upload Form */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden lg:sticky lg:top-20">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
            <Camera size={16} className="text-[#031662]" />
            <h2 className="text-[14px] font-semibold text-slate-900">Upload New Photo</h2>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                Gallery Image <span className="text-rose-600">*</span>
              </label>
              {imageUrl ? (
                <div className="relative aspect-video rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
                  <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="absolute top-2 right-2 bg-slate-900/80 hover:bg-rose-600 text-white p-1.5 rounded-lg transition"
                    title="Remove photo"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <label className="aspect-video border-2 border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-[#031662] hover:bg-blue-50/30 transition bg-slate-50 px-4 text-center">
                  {uploading ? (
                    <span className="text-[12px] font-semibold text-[#031662]">Uploading...</span>
                  ) : (
                    <>
                      <Upload size={20} className="text-slate-400 mb-1.5" />
                      <span className="text-[13px] font-semibold text-slate-700">
                        Click to select photo
                      </span>
                      <span className="text-[11px] text-slate-400 mt-0.5">
                        JPG, PNG, or WebP
                      </span>
                    </>
                  )}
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
                Caption (Optional)
              </label>
              <textarea
                rows={2}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write a concise photo caption..."
                className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                  Photo Credit (Optional)
                </label>
                <input
                  type="text"
                  value={credit}
                  onChange={(e) => setCredit(e.target.value)}
                  placeholder="e.g. NEWSphere / PID"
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
            </div>

            <button
              type="submit"
              disabled={submitting || uploading}
              className="w-full bg-[#031662] hover:bg-[#0693FF] text-white font-semibold text-[13px] py-2.5 px-4 rounded-lg transition disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Add to Gallery'}
            </button>
          </form>
        </div>

        {/* Gallery Grid */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-slate-900 flex items-center gap-2">
              <ImageIcon size={16} className="text-slate-500" />
              <span>Published Photos</span>
            </h2>
            <span className="text-[12px] text-slate-400">{photos.length} total</span>
          </div>

          <div className="p-4 sm:p-5">
            {loading ? (
              <div className="text-center py-12 text-slate-400 text-[13px]">
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-slate-200 border-t-[#031662] mx-auto mb-2.5" />
                Loading gallery...
              </div>
            ) : photos.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-[13px]">
                No photos uploaded yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col justify-between group"
                  >
                    <div>
                      <div className="aspect-video bg-slate-100 overflow-hidden relative">
                        <img
                          src={photo.imageUrl}
                          alt={photo.caption || 'Gallery photo'}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-300"
                        />
                        <span className="absolute top-2 left-2 bg-slate-900/80 text-white text-[11px] font-medium px-2 py-0.5 rounded-md">
                          #{photo.order}
                        </span>
                      </div>
                      <div className="p-3.5">
                        <p className="text-[13px] font-medium text-slate-800 line-clamp-2 leading-snug">
                          {photo.caption || 'Untitled photo'}
                        </p>
                        {photo.credit && (
                          <span className="text-[11px] text-slate-400 block mt-1">
                            Credit: {photo.credit}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="px-3.5 py-2.5 border-t border-slate-100 bg-slate-50 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(photo)}
                        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-rose-600 hover:bg-rose-50 px-2.5 py-1 rounded-lg transition"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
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
                <h3 className="text-[15px] font-bold text-slate-900">Delete Photo</h3>
                <p className="text-[13px] text-slate-500 mt-1">
                  Remove this photo from the gallery permanently?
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
