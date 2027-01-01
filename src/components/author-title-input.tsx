'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, History, X } from 'lucide-react';
import { DEFAULT_AUTHOR_TITLE } from '@/lib/reporter-helper';
import { useAdminLang } from '@/components/admin-lang-context';

const STORAGE_KEY = 'newsphere_saved_author_titles';

function readLocalTitles(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [DEFAULT_AUTHOR_TITLE];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const cleaned = parsed
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim());
      return dedupeTitles([DEFAULT_AUTHOR_TITLE, ...cleaned]);
    }
  } catch {
    // ignore storage errors
  }
  return [DEFAULT_AUTHOR_TITLE];
}

function writeLocalTitles(list: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 80)));
  } catch {
    // ignore storage errors
  }
}

function dedupeTitles(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    const clean = item.trim();
    if (!clean || clean === 'null') continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

export function rememberAuthorTitle(raw?: string | null) {
  const clean = String(raw || '').trim();
  if (!clean || clean === 'null') return;

  if (typeof window !== 'undefined') {
    const current = readLocalTitles();
    const next = dedupeTitles([DEFAULT_AUTHOR_TITLE, clean, ...current]);
    writeLocalTitles(next);
  }

  void fetch('/api/admin/author-titles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: clean }),
  }).catch(() => {});
}

interface AuthorTitleInputProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  inputClassName?: string;
  showHelper?: boolean;
}

export default function AuthorTitleInput({
  value,
  onChange,
  placeholder,
  inputClassName,
  showHelper = false,
}: AuthorTitleInputProps) {
  const { t } = useAdminLang();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [savedTitles, setSavedTitles] = useState<string[]>([DEFAULT_AUTHOR_TITLE]);
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    setSavedTitles(readLocalTitles());

    let active = true;
    fetch('/api/admin/author-titles', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data?.titles)) return;
        const merged = dedupeTitles([DEFAULT_AUTHOR_TITLE, ...data.titles]);
        setSavedTitles(merged);
        writeLocalTitles(merged);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filteredTitles = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return savedTitles;
    const exactMatch = savedTitles.some((item) => item.trim().toLowerCase() === q);
    if (exactMatch) return savedTitles;
    return savedTitles.filter((item) => item.toLowerCase().includes(q));
  }, [savedTitles, value]);

  const handleSelect = (title: string) => {
    onChange(title);
    setIsOpen(false);
    setIsFocused(false);
    inputRef.current?.blur();
  };

  const handleDelete = (e: React.MouseEvent, title: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (title === DEFAULT_AUTHOR_TITLE) return;
    const next = savedTitles.filter((x) => x.toLowerCase() !== title.toLowerCase());
    setSavedTitles(next);
    writeLocalTitles(next);
    void fetch('/api/admin/author-titles', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    }).catch(() => {});
  };

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onMouseEnter={() => {
        if (savedTitles.length > 0) setIsOpen(true);
      }}
      onMouseLeave={() => {
        if (!isFocused) setIsOpen(false);
      }}
    >
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
            setIsFocused(true);
            setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setIsOpen(false);
              setIsFocused(false);
            }
          }}
          autoComplete="off"
          placeholder={
            placeholder ||
            t(
              `Blank = ${DEFAULT_AUTHOR_TITLE}`,
              `ফাঁকা রাখলে "${DEFAULT_AUTHOR_TITLE}" দেখাবে`
            )
          }
          className={
            inputClassName ||
            'w-full border border-gray-300 rounded pl-2.5 pr-11 py-1 text-xs focus:ring-1 focus:ring-blue-600 outline-none bg-white'
          }
        />

        <div className="absolute right-1.5 flex items-center gap-0.5">
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                inputRef.current?.focus();
              }}
              aria-label="Clear"
              className="p-0.5 text-gray-400 hover:text-gray-700 rounded cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-label="Toggle saved titles"
            className="p-0.5 text-gray-400 hover:text-gray-700 rounded cursor-pointer"
          >
            <ChevronDown
              size={13}
              className={`transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-white border border-gray-300 rounded-md shadow-lg overflow-hidden">
          <div className="px-2.5 py-1.5 bg-gray-50 border-b border-gray-200 flex items-center gap-1.5 text-[10.5px] font-semibold text-gray-500">
            <History size={11} />
            <span>{t('Saved Author Titles', 'আগের সংরক্ষিত পদবি')}</span>
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-gray-100">
            {filteredTitles.length > 0 ? (
              filteredTitles.map((title) => {
                const isDefault = title === DEFAULT_AUTHOR_TITLE;
                const isSelected = value.trim().toLowerCase() === title.toLowerCase();
                return (
                  <div
                    key={title}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(title);
                    }}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-[12px] cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-gray-800 hover:bg-blue-50/70'
                    }`}
                  >
                    <span className="truncate flex items-center gap-1.5">
                      <span>{title}</span>
                      {isDefault && (
                        <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                          {t('Default', 'ডিফল্ট')}
                        </span>
                      )}
                    </span>
                    {!isDefault && (
                      <button
                        type="button"
                        onMouseDown={(e) => handleDelete(e, title)}
                        title={t('Remove from history', 'তালিকা থেকে সরান')}
                        className="p-0.5 text-gray-400 hover:text-rose-600 rounded shrink-0 cursor-pointer"
                      >
                        <X size={11} />
                      </button>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="px-2.5 py-2 text-[11px] text-gray-500">
                {t(
                  'New title — it will be saved automatically when you publish/update.',
                  'নতুন পদবি — সেভ/পাবলিশ করলেই অটো সংরক্ষণ হয়ে যাবে।'
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {showHelper && (
        <p className="mt-1 text-[10.5px] text-gray-500">
          {t(
            `Leave blank to show "${DEFAULT_AUTHOR_TITLE}". Hover here for previous titles.`,
            `ফাঁকা রাখলে "${DEFAULT_AUTHOR_TITLE}" দেখাবে। মাউস আনলেই আগের লেখাগুলো দেখাবে।`
          )}
        </p>
      )}
    </div>
  );
}
