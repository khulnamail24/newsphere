'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';

export type AdminLang = 'en' | 'bn';

interface AdminLangContextValue {
  lang: AdminLang;
  setLang: (next: AdminLang) => void;
  toggleLang: () => void;
  t: (en: string, bn: string) => string;
  fmtNum: (val: number | string) => string;
  fmtDate: (
    dateInput: string | Date,
    options?: Intl.DateTimeFormatOptions
  ) => string;
}

const BN_DIGIT_MAP: Record<string, string> = {
  '0': '০',
  '1': '১',
  '2': '২',
  '3': '৩',
  '4': '৪',
  '5': '৫',
  '6': '৬',
  '7': '৭',
  '8': '৮',
  '9': '৯',
};

function toBnDigits(input: number | string): string {
  return String(input).replace(/[0-9]/g, (d) => BN_DIGIT_MAP[d] || d);
}

const defaultContext: AdminLangContextValue = {
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  t: (en) => en,
  fmtNum: (val) => String(val),
  fmtDate: (dateInput, options) => {
    const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    if (isNaN(d.getTime())) return String(dateInput);
    return d.toLocaleDateString('en-US', {
      timeZone: 'Asia/Dhaka',
      ...options,
    });
  },
};

const AdminLangContext = createContext<AdminLangContextValue>(defaultContext);

const STORAGE_KEY = 'newsphere_admin_lang';

export function AdminLangProvider({ children }: { children: ReactNode }) {
  // Always start with 'en' so English is the default and SSR matches client hydration
  const [lang, setLangState] = useState<AdminLang>('en');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'bn' || saved === 'en') {
        setLangState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setLang = useCallback((next: AdminLang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: AdminLang = prev === 'en' ? 'bn' : 'en';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const t = useCallback(
    (en: string, bn: string) => (lang === 'bn' ? bn : en),
    [lang]
  );

  const fmtNum = useCallback(
    (val: number | string) => (lang === 'bn' ? toBnDigits(val) : String(val)),
    [lang]
  );

  const fmtDate = useCallback(
    (dateInput: string | Date, options?: Intl.DateTimeFormatOptions) => {
      const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
      if (isNaN(d.getTime())) return String(dateInput);
      return d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
        timeZone: 'Asia/Dhaka',
        ...options,
      });
    },
    [lang]
  );

  return (
    <AdminLangContext.Provider
      value={{ lang, setLang, toggleLang, t, fmtNum, fmtDate }}
    >
      {children}
    </AdminLangContext.Provider>
  );
}

export function useAdminLang() {
  return useContext(AdminLangContext);
}

interface AdminPageHeaderProps {
  enTitle: string;
  bnTitle: string;
  enSubtitle?: string;
  bnSubtitle?: string;
}

export function AdminPageHeader({
  enTitle,
  bnTitle,
  enSubtitle,
  bnSubtitle,
}: AdminPageHeaderProps) {
  const { t } = useAdminLang();
  return (
    <div>
      <h2 className="text-xl font-bold text-slate-900">
        {t(enTitle, bnTitle)}
      </h2>
      {(enSubtitle || bnSubtitle) && (
        <p className="text-sm text-slate-500 mt-0.5">
          {t(enSubtitle || '', bnSubtitle || '')}
        </p>
      )}
    </div>
  );
}
