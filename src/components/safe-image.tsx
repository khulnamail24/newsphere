'use client';

import React, { useState, useEffect, useRef } from 'react';

export const DEFAULT_NEWS_IMAGE = '/default-news.jpg?v=2';

export function normalizeImgUrl(url?: string | null, fallback = DEFAULT_NEWS_IMAGE): string {
  if (!url || typeof url !== 'string' || !url.trim()) return fallback;
  let clean = url.trim();

  // Ensure relative local paths start with /
  if (!clean.startsWith('http://') && !clean.startsWith('https://') && !clean.startsWith('data:') && !clean.startsWith('/')) {
    clean = '/' + clean;
  }

  // Convert /uploads/ paths to jsDelivr GitHub CDN URL if NEXT_PUBLIC_GITHUB_CDN_URL is configured
  const githubCdnBase = process.env.NEXT_PUBLIC_GITHUB_CDN_URL;
  if (githubCdnBase && clean.startsWith('/uploads/')) {
    clean = `${githubCdnBase.replace(/\/$/, '')}${clean}`;
  }

  return clean;
}

interface SafeImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null;
  fallbackSrc?: string;
}

export default function SafeImage({
  src,
  fallbackSrc = DEFAULT_NEWS_IMAGE,
  alt = '',
  className = '',
  ...props
}: SafeImageProps) {
  const initial = normalizeImgUrl(src, fallbackSrc);
  const [imgSrc, setImgSrc] = useState<string>(initial);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setImgSrc(normalizeImgUrl(src, fallbackSrc));
  }, [src, fallbackSrc]);

  // Catch images that already failed to load during SSR before React hydration
  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth === 0 && imgSrc !== fallbackSrc) {
      setImgSrc(fallbackSrc);
    }
  }, [imgSrc, fallbackSrc]);

  const handleError = () => {
    if (imgSrc !== fallbackSrc) {
      setImgSrc(fallbackSrc);
    }
  };

  return (
    <img
      ref={imgRef}
      loading={props.loading || 'lazy'}
      decoding={props.decoding || 'async'}
      {...props}
      src={imgSrc || fallbackSrc}
      alt={alt}
      className={className}
      onError={handleError}
    />
  );
}
