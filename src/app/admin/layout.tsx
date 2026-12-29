'use client';

import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FolderKanban,
  Newspaper,
  Image as ImageIcon,
  Video,
  Clock,
  LogOut,
  User as UserIcon,
  Menu,
  X,
  Users,
  Megaphone,
  MessageSquare,
  Radio,
  ExternalLink,
  Globe,
  ArrowUpDown,
  Plus,
  Search,
  Briefcase,
  ChevronRight,
  Sun,
  Moon,
  HardDriveDownload,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { AdminLangProvider, useAdminLang } from '@/components/admin-lang-context';

interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  badge?: number | null;
  badgeTone?: 'amber' | 'rose';
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, t, fmtNum } = useAdminLang();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('newsphere_admin_theme');
      if (saved === 'dark' || saved === 'light') {
        setTheme(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      try {
        localStorage.setItem('newsphere_admin_theme', next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const [counts, setCounts] = useState<{ pendingComments: number; draftNews: number }>({
    pendingComments: 0,
    draftNews: 0,
  });

  const role = (session?.user as { role?: string } | undefined)?.role || 'REPORTER';
  const canCreatePost = [
    'SUPER_ADMIN',
    'ADMIN',
    'EDITOR',
    'SUB_EDITOR',
    'REPORTER',
    'CONTRIBUTOR',
  ].includes(role);

  useEffect(() => {
    if (status === 'authenticated' && role === 'SUBSCRIBER') {
      router.replace('/');
    }
  }, [status, role, router]);

  useEffect(() => {
    if (status === 'authenticated') {
      fetch('/api/admin/counts')
        .then((res) => res.json())
        .then((data) => {
          if (data && typeof data.pendingComments === 'number') {
            setCounts(data);
          }
        })
        .catch(() => {});
    }
  }, [status, pathname]);

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (status === 'authenticated' && role === 'SUBSCRIBER') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-300 border-t-[#031662]" />
      </div>
    );
  }

  const navGroups: NavGroup[] = [];

  const deskItems: NavItem[] = [
    { name: t('Dashboard', 'ড্যাশবোর্ড'), href: '/admin', icon: LayoutDashboard },
  ];
  if (canCreatePost) {
    deskItems.push({
      name: t('All Posts', 'সব পোস্ট'),
      href: '/admin/news',
      icon: Newspaper,
      badge: counts.draftNews > 0 ? counts.draftNews : null,
      badgeTone: 'amber',
    });
  }
  if (['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'SUB_EDITOR'].includes(role)) {
    deskItems.push(
      { name: t('Breaking News', 'ব্রেকিং নিউজ'), href: '/admin/breaking-news', icon: Radio },
      {
        name: t('Homepage Reorder', 'হোমপেজ রি-অর্ডার'),
        href: '/admin/reorder',
        icon: ArrowUpDown,
      },
      {
        name: t('Feature Section', 'ফিচার সেকশন'),
        href: '/admin/feature-section',
        icon: Sparkles,
      }
    );
  }
  navGroups.push({ label: t('News Desk', 'সংবাদ ডেস্ক'), items: deskItems });

  if (['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'SUB_EDITOR'].includes(role)) {
    navGroups.push({
      label: t('Content & Media', 'কনটেন্ট ও মিডিয়া'),
      items: [
        { name: t('Categories', 'ক্যাটাগরি'), href: '/admin/categories', icon: FolderKanban },
        { name: t('Navbar Menu', 'ন্যাভবার মেনু'), href: '/admin/navbar-menu', icon: Globe },
        { name: t('Photo Gallery', 'ফটো গ্যালারি'), href: '/admin/photos', icon: ImageIcon },
        { name: t('Video Gallery', 'ভিডিও গ্যালারি'), href: '/admin/videos', icon: Video },
        { name: t('Prayer Times', 'নামাজের সময়সূচি'), href: '/admin/prayer-times', icon: Clock },
      ],
    });
  }

  const opsItems: NavItem[] = [];
  if (
    ['SUPER_ADMIN', 'ADMIN', 'ADVERTISEMENT_MANAGER', 'EDITOR', 'SUB_EDITOR'].includes(role)
  ) {
    opsItems.push({
      name: t('Advertisements', 'বিজ্ঞাপন'),
      href: '/admin/advertisements',
      icon: Megaphone,
    });
  }
  if (['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(role)) {
    opsItems.push(
      {
        name: t('Comments', 'মন্তব্য'),
        href: '/admin/comments',
        icon: MessageSquare,
        badge: counts.pendingComments > 0 ? counts.pendingComments : null,
        badgeTone: 'rose',
      },
      {
        name: t('Job Applications', 'চাকরির আবেদন'),
        href: '/admin/job-applications',
        icon: Briefcase,
      }
    );
  }
  if (['SUPER_ADMIN', 'ADMIN'].includes(role)) {
    opsItems.push(
      {
        name: t('Team & Users', 'টিম ও ইউজার'),
        href: '/admin/users',
        icon: Users,
      },
      {
        name: t('Backup & Restore', 'ব্যাকআপ ও রিস্টোর'),
        href: '/admin/backup',
        icon: HardDriveDownload,
      }
    );
  }
  if (opsItems.length > 0) {
    navGroups.push({ label: t('Management', 'ম্যানেজমেন্ট'), items: opsItems });
  }

  const allNavItems = navGroups.flatMap((g) => g.items);
  const activeItem = allNavItems.find((item) =>
    item.href === '/admin'
      ? pathname === '/admin'
      : pathname === item.href || pathname?.startsWith(item.href + '/')
  );

  let activeTitle = activeItem?.name || t('Admin Panel', 'অ্যাডমিন প্যানেল');
  if (pathname === '/admin/news/new') activeTitle = t('New Post', 'নতুন পোস্ট লিখুন');
  else if (pathname?.includes('/edit')) activeTitle = t('Edit Post', 'পোস্ট এডিট করুন');

  const roleLabel = (() => {
    switch (role) {
      case 'SUPER_ADMIN':
        return 'Super Admin';
      case 'ADMIN':
        return 'Admin';
      case 'EDITOR':
        return 'Editor';
      case 'SUB_EDITOR':
        return 'Sub-Editor';
      case 'REPORTER':
        return 'Reporter';
      case 'CONTRIBUTOR':
        return 'Contributor';
      case 'ADVERTISEMENT_MANAGER':
        return 'Ad Manager';
      default:
        return 'Staff';
    }
  })();

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    if (!q) return;
    router.push(`/admin/news?q=${encodeURIComponent(q)}`);
    setQuickSearch('');
    setMobileSearchOpen(false);
  };

  return (
    <div
      className={`admin-portal ${theme === 'dark' ? 'admin-dark' : ''} min-h-screen bg-[#f8fafc] flex text-slate-900 transition-colors duration-200`}
    >
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Editorial Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[248px] bg-white border-r border-slate-200 flex flex-col justify-between transform transition-transform duration-200 ease-out lg:static lg:translate-x-0 shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header */}
          <div className="h-14 flex items-center justify-between px-4 border-b border-slate-200 shrink-0">
            <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
              <img
                src="/favicon.png"
                alt="NEWSphere"
                width={26}
                height={26}
                className="w-[26px] h-[26px] object-contain shrink-0"
              />
              <div className="flex items-baseline gap-1.5 min-w-0">
                <span className="text-[15px] font-bold tracking-tight text-[#031662] truncate">
                  NEWSphere
                </span>
                <span className="text-[11px] font-semibold text-slate-400">Desk</span>
              </div>
            </Link>
            <button
              type="button"
              className="lg:hidden text-slate-500 hover:text-slate-900 p-1 rounded-md hover:bg-slate-100"
              onClick={() => setSidebarOpen(false)}
              aria-label={t('Close sidebar', 'সাইডবার বন্ধ করুন')}
            >
              <X size={18} />
            </button>
          </div>

          {/* Primary Create Post CTA */}
          {canCreatePost && (
            <div className="px-3.5 pt-3.5 pb-1">
              <Link
                href="/admin/news/new"
                onClick={() => setSidebarOpen(false)}
                className="w-full flex items-center justify-center gap-2 bg-[#031662] hover:bg-[#0693FF] text-white text-[13px] font-semibold py-2 px-3 rounded-lg transition-colors"
              >
                <Plus size={15} strokeWidth={2.4} />
                <span>{t('New Post', 'নতুন পোস্ট লিখুন')}</span>
              </Link>
            </div>
          )}

          {/* Grouped Navigation */}
          <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
            {navGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                <div className="px-2.5 text-[11px] font-semibold text-slate-400 tracking-wide uppercase">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active =
                      item.href === '/admin'
                        ? pathname === '/admin'
                        : pathname === item.href || pathname?.startsWith(item.href + '/');

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`relative flex items-center justify-between px-2.5 py-2 rounded-lg text-[13.5px] transition-colors ${
                          active
                            ? 'bg-[#031662]/[0.07] text-[#031662] font-semibold'
                            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 font-medium'
                        }`}
                      >
                        {active && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#0693FF]" />
                        )}
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            size={16}
                            strokeWidth={active ? 2.2 : 1.8}
                            className={
                              active
                                ? 'text-[#031662] shrink-0'
                                : 'text-slate-400 shrink-0'
                            }
                          />
                          <span className="truncate">{item.name}</span>
                        </div>

                        {item.badge != null && (
                          <span
                            className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-md tabular-nums ${
                              item.badgeTone === 'rose'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200/80'
                                : 'bg-amber-50 text-amber-700 border border-amber-200/80'
                            }`}
                          >
                            {fmtNum(item.badge)}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* User Footer */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/60 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#031662] text-white flex items-center justify-center text-xs font-semibold shrink-0">
                {session?.user?.name ? (
                  session.user.name.charAt(0).toUpperCase()
                ) : (
                  <UserIcon size={15} />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-slate-900 truncate leading-tight">
                  {session?.user?.name || 'Admin'}
                </p>
                <p className="text-[11px] text-slate-500 truncate leading-tight mt-0.5">
                  {roleLabel}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/admin/login' })}
              title={t('Log out', 'লগ আউট')}
              aria-label={t('Log out', 'লগ আউট')}
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer shrink-0"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Header */}
        <header className="h-14 bg-white/95 backdrop-blur-xs border-b border-slate-200 sticky top-0 z-30 flex items-center justify-between gap-2 px-3 sm:px-6 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 border border-slate-200 shrink-0"
              onClick={() => setSidebarOpen(true)}
              aria-label={t('Open menu', 'মেনু খুলুন')}
            >
              <Menu size={18} />
            </button>

            <div className="flex items-center gap-1.5 text-[13px] min-w-0">
              <Link
                href="/admin"
                className="text-slate-400 hover:text-slate-700 hidden sm:inline shrink-0"
              >
                {t('Desk', 'ডেস্ক')}
              </Link>
              <ChevronRight size={13} className="text-slate-300 hidden sm:inline shrink-0" />
              <span className="font-semibold text-slate-900 truncate">{activeTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Desktop Instant Post Search */}
            <form onSubmit={handleQuickSearch} className="hidden md:flex items-center relative">
              <Search
                size={14}
                className="absolute left-2.5 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder={t('Search posts...', 'পোস্ট খুঁজুন...')}
                className="w-44 lg:w-60 pl-8 pr-3 py-1.5 text-[13px] bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0693FF] transition"
              />
            </form>

            {/* Mobile Search Toggle */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              title={t('Search posts', 'পোস্ট খুঁজুন')}
              aria-label={t('Search posts', 'পোস্ট খুঁজুন')}
              className="md:hidden inline-flex items-center justify-center p-1.5 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              {mobileSearchOpen ? <X size={16} /> : <Search size={16} />}
            </button>

            {/* Language Toggle: EN | বাংলা */}
            <div
              role="group"
              aria-label={t('Dashboard Language', 'ড্যাশবোর্ডের ভাষা')}
              className="inline-flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5 shrink-0"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer leading-none ${
                  lang === 'en'
                    ? 'bg-[#031662] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                aria-pressed={lang === 'en'}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer leading-none ${
                  lang === 'bn'
                    ? 'bg-[#031662] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                aria-pressed={lang === 'bn'}
              >
                বাংলা
              </button>
            </div>

            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={
                theme === 'dark'
                  ? t('Switch to light mode', 'লাইট মোড চালু করুন')
                  : t('Switch to dark mode', 'ডার্ক মোড চালু করুন')
              }
              aria-label={
                theme === 'dark'
                  ? t('Switch to light mode', 'লাইট মোড চালু করুন')
                  : t('Switch to dark mode', 'ডার্ক মোড চালু করুন')
              }
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 px-2 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun size={15} className="text-amber-400" />
                  <span className="hidden xl:inline">{t('Light', 'লাইট')}</span>
                </>
              ) : (
                <>
                  <Moon size={15} className="text-slate-500" />
                  <span className="hidden xl:inline">{t('Dark', 'ডার্ক')}</span>
                </>
              )}
            </button>

            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1 text-[12px] sm:text-[12.5px] font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 px-2 sm:px-3 py-1.5 rounded-lg transition-colors"
              title={t('Open live website', 'লাইভ ওয়েবসাইট দেখুন')}
            >
              <span className="hidden sm:inline">{t('Live Site', 'লাইভ ওয়েবসাইট')}</span>
              <span className="sm:hidden sr-only">{t('Site', 'সাইট')}</span>
              <ExternalLink size={14} className="text-slate-500 sm:text-slate-400" />
            </Link>

            {canCreatePost && pathname !== '/admin/news/new' && (
              <Link
                href="/admin/news/new"
                className="hidden sm:inline-flex items-center gap-1 bg-[#031662] hover:bg-[#0693FF] text-white text-[12.5px] font-semibold px-3 py-1.5 rounded-lg transition-colors"
              >
                <Plus size={14} strokeWidth={2.4} />
                <span>{t('New Post', 'নতুন পোস্ট')}</span>
              </Link>
            )}
          </div>
        </header>

        {/* Mobile Expandable Search Strip */}
        {mobileSearchOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 px-3 py-2.5 sticky top-14 z-20">
            <form onSubmit={handleQuickSearch} className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder={t('Search by headline...', 'শিরোনাম লিখে পোস্ট খুঁজুন...')}
                  autoFocus
                  className="w-full pl-9 pr-3 py-2 text-[14px] bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0693FF]"
                />
              </div>
              <button
                type="submit"
                className="bg-[#031662] text-white text-[13px] font-semibold px-3.5 py-2 rounded-lg shrink-0"
              >
                {t('Search', 'খুঁজুন')}
              </button>
            </form>
          </div>
        )}

        {/* Workspace Content */}
        <main
          className={`flex-1 overflow-y-auto pb-24 lg:pb-7 ${
            pathname.startsWith('/admin/news')
              ? 'p-3 sm:p-5 bg-[#f8fafc]'
              : 'p-3.5 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto'
          }`}
        >
          {children}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Mobile admin navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-sm border-t border-slate-200 px-1 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))]"
        >
          <div className="grid grid-cols-5 items-center max-w-lg mx-auto">
            <Link
              href="/admin"
              className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                pathname === '/admin' ? 'text-[#031662] font-semibold' : 'text-slate-500'
              }`}
            >
              <LayoutDashboard size={19} strokeWidth={pathname === '/admin' ? 2.3 : 1.8} />
              <span>{t('Home', 'হোম')}</span>
            </Link>

            <Link
              href="/admin/news"
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                pathname === '/admin/news' ? 'text-[#031662] font-semibold' : 'text-slate-500'
              }`}
            >
              <Newspaper size={19} strokeWidth={pathname === '/admin/news' ? 2.3 : 1.8} />
              <span>{t('Posts', 'পোস্ট')}</span>
              {counts.draftNews > 0 && (
                <span className="absolute top-0.5 right-3 min-w-[15px] h-[15px] px-1 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {fmtNum(counts.draftNews)}
                </span>
              )}
            </Link>

            {canCreatePost ? (
              <Link
                href="/admin/news/new"
                className="flex flex-col items-center justify-center -mt-3"
              >
                <span className="w-11 h-11 rounded-full bg-[#031662] hover:bg-[#0693FF] text-white shadow-md flex items-center justify-center transition-colors">
                  <Plus size={22} strokeWidth={2.5} />
                </span>
                <span className="text-[10.5px] font-semibold text-[#031662] mt-0.5">
                  {t('Write', 'লিখুন')}
                </span>
              </Link>
            ) : (
              <Link
                href="/admin/advertisements"
                className="flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg text-[11px] font-medium text-slate-500"
              >
                <Megaphone size={19} />
                <span>{t('Ads', 'বিজ্ঞাপন')}</span>
              </Link>
            )}

            {['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'SUB_EDITOR'].includes(role) ? (
              <Link
                href="/admin/breaking-news"
                className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  pathname?.startsWith('/admin/breaking-news')
                    ? 'text-[#031662] font-semibold'
                    : 'text-slate-500'
                }`}
              >
                <Radio
                  size={19}
                  strokeWidth={pathname?.startsWith('/admin/breaking-news') ? 2.3 : 1.8}
                />
                <span>{t('Breaking', 'ব্রেকিং')}</span>
              </Link>
            ) : (
              <Link
                href="/"
                target="_blank"
                className="flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg text-[11px] font-medium text-slate-500"
              >
                <Globe size={19} />
                <span>{t('Site', 'সাইট')}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg text-[11px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <Menu size={19} />
              <span>{t('Menu', 'মেনু')}</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminLangProvider>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </AdminLangProvider>
  );
}
