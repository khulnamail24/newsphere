'use client';

import Link from 'next/link';
import {
  Newspaper,
  FileText,
  Eye,
  Plus,
  ExternalLink,
  MessageSquare,
  Radio,
  ArrowUpDown,
  Image as ImageIcon,
  Video,
  Megaphone,
  FolderKanban,
  Edit3,
  ArrowUpRight,
  CheckCircle2,
  Users,
} from 'lucide-react';
import AdminCelebrationToggle from '@/components/admin-celebration-toggle';
import { useAdminLang } from '@/components/admin-lang-context';

interface RecentNewsItem {
  id: string;
  title: string;
  featuredImage?: string | null;
  status: string;
  viewCount: number;
  createdAt: string;
  category: { id: string; name: string; slug: string };
  author: { name: string };
}

interface TopNewsItem {
  id: string;
  title: string;
  viewCount: number;
  category: { id: string; name: string; slug: string };
}

interface CategoryCountItem {
  id: string;
  name: string;
  count: number;
}

interface WeeklyBucket {
  key: string;
  weekdayIdx: number;
  isToday: boolean;
  count: number;
}

interface AdminDashboardClientProps {
  role: string;
  userName: string;
  restrictsToOwnNews: boolean;
  canManageEditorial: boolean;
  currentHour: number;
  todayIso: string;
  totalNews: number;
  draftNews: number;
  publishedNewsCount: number;
  totalCategories: number;
  totalUsers: number;
  pendingComments: number;
  totalViews: number;
  avgViews: number;
  publishRatio: number;
  weeklySeries: WeeklyBucket[];
  maxDayCount: number;
  last7Total: number;
  recentNews: RecentNewsItem[];
  topNews: TopNewsItem[];
  categoriesWithCount: CategoryCountItem[];
}

const DAY_NAMES_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

export default function AdminDashboardClient({
  role,
  userName,
  restrictsToOwnNews,
  canManageEditorial,
  currentHour,
  todayIso,
  totalNews,
  draftNews,
  publishedNewsCount,
  totalCategories,
  totalUsers,
  pendingComments,
  totalViews,
  avgViews,
  publishRatio,
  weeklySeries,
  maxDayCount,
  last7Total,
  recentNews,
  topNews,
  categoriesWithCount,
}: AdminDashboardClientProps) {
  const { lang, t, fmtNum, fmtDate } = useAdminLang();

  const greeting =
    currentHour >= 5 && currentHour < 12
      ? t('Good Morning', 'শুভ সকাল')
      : currentHour >= 12 && currentHour < 16
      ? t('Good Afternoon', 'শুভ দুপুর')
      : currentHour >= 16 && currentHour < 19
      ? t('Good Afternoon', 'শুভ বিকাল')
      : t('Good Evening', 'শুভ সন্ধ্যা');

  const formattedToday = fmtDate(todayIso, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const dayNames = lang === 'bn' ? DAY_NAMES_BN : DAY_NAMES_EN;
  const isCommentModerator = ['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(role);
  const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(role);

  return (
    <div className="space-y-6">
      {/* 1. Editorial Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <p className="text-[12.5px] font-medium text-slate-500">{formattedToday}</p>
          <h1 className="text-[22px] sm:text-[24px] font-bold text-slate-900 tracking-tight mt-0.5">
            {greeting}, {userName || 'Admin'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageEditorial && (
            <>
              <Link
                href="/admin/reorder"
                className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-[13px] font-medium px-3 py-2 rounded-lg transition-colors"
              >
                <ArrowUpDown size={14} className="text-slate-500" />
                <span>{t('Reorder Homepage', 'হোমপেজ সাজান')}</span>
              </Link>
              <Link
                href="/admin/breaking-news"
                className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-[13px] font-medium px-3 py-2 rounded-lg transition-colors"
              >
                <Radio size={14} className="text-rose-500" />
                <span>{t('Breaking News', 'ব্রেকিং নিউজ')}</span>
              </Link>
            </>
          )}
          <Link
            href="/admin/news/new"
            className="inline-flex items-center gap-1.5 bg-[#031662] hover:bg-[#0693FF] text-white text-[13px] font-semibold px-3.5 py-2 rounded-lg transition-colors"
          >
            <Plus size={15} strokeWidth={2.4} />
            <span>{t('New Post', 'নতুন পোস্ট লিখুন')}</span>
          </Link>
        </div>
      </div>

      {/* 2. Launch Celebration Toggle */}
      {isCommentModerator && <AdminCelebrationToggle />}

      {/* 3. KPI Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <Link
          href="/admin/news"
          className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition-colors group"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[12.5px] font-medium">
              {restrictsToOwnNews
                ? t('My Total Posts', 'আমার মোট পোস্ট')
                : t('Total Posts', 'মোট পোস্ট')}
            </span>
            <Newspaper
              size={16}
              className="text-slate-400 group-hover:text-[#031662] transition-colors"
            />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
            <span className="text-[26px] font-bold text-slate-900 tabular-nums leading-none">
              {fmtNum(totalNews)}
            </span>
            <span className="text-[12px] font-medium text-emerald-700">
              {fmtNum(publishedNewsCount)} {t('published', 'প্রকাশিত')}
            </span>
          </div>
          <div className="mt-3 h-1 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#031662] rounded-full"
              style={{ width: `${publishRatio}%` }}
            />
          </div>
        </Link>

        <Link
          href="/admin/news"
          className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition-colors group"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[12.5px] font-medium">
              {t('Drafts / Unpublished', 'ড্রাফট / অপ্রকাশিত')}
            </span>
            <FileText
              size={16}
              className="text-slate-400 group-hover:text-amber-600 transition-colors"
            />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
            <span className="text-[26px] font-bold text-slate-900 tabular-nums leading-none">
              {fmtNum(draftNews)}
            </span>
            <span className="text-[12px] text-slate-500">
              {draftNews > 0
                ? t('awaiting review', 'রিভিউ অপেক্ষমাণ')
                : t('all published', 'সব প্রকাশিত')}
            </span>
          </div>
          <p className="mt-3 text-[11.5px] text-slate-400">
            {t(
              `Last 7 days: ${last7Total} new posts`,
              `গত ৭ দিনে নতুন পোস্ট: ${fmtNum(last7Total)}টি`
            )}
          </p>
        </Link>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[12.5px] font-medium">
              {t('Total Views', 'মোট পাঠক (ভিউ)')}
            </span>
            <Eye size={16} className="text-slate-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-[26px] font-bold text-slate-900 tabular-nums leading-none">
              {fmtNum(totalViews.toLocaleString('en-US'))}
            </span>
          </div>
          <p className="mt-3 text-[11.5px] text-slate-400">
            {t(
              `Avg ${avgViews} views per post`,
              `প্রতি পোস্টে গড় ${fmtNum(avgViews)} ভিউ`
            )}
          </p>
        </div>

        {isCommentModerator ? (
          <Link
            href="/admin/comments"
            className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition-colors group"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[12.5px] font-medium">
                {t('Pending Comments', 'অপেক্ষমাণ মন্তব্য')}
              </span>
              <MessageSquare
                size={16}
                className="text-slate-400 group-hover:text-rose-600 transition-colors"
              />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
              <span className="text-[26px] font-bold text-slate-900 tabular-nums leading-none">
                {fmtNum(pendingComments)}
              </span>
              {pendingComments > 0 ? (
                <span className="text-[12px] font-medium text-rose-600">
                  {t('needs approval', 'অনুমোদন প্রয়োজন')}
                </span>
              ) : (
                <span className="text-[12px] font-medium text-emerald-700 inline-flex items-center gap-1">
                  <CheckCircle2 size={12} /> {t('All clear', 'সব পরিষ্কার')}
                </span>
              )}
            </div>
            <p className="mt-3 text-[11.5px] text-slate-400">
              {isAdmin
                ? t(
                    `Active team members: ${totalUsers}`,
                    `সক্রিয় টিম মেম্বার: ${fmtNum(totalUsers)} জন`
                  )
                : t(
                    `Total categories: ${totalCategories}`,
                    `মোট ক্যাটাগরি: ${fmtNum(totalCategories)}টি`
                  )}
            </p>
          </Link>
        ) : (
          <Link
            href="/admin/categories"
            className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition-colors"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[12.5px] font-medium">
                {t('Total Categories', 'মোট ক্যাটাগরি')}
              </span>
              <FolderKanban size={16} className="text-slate-400" />
            </div>
            <div className="mt-2.5">
              <span className="text-[26px] font-bold text-slate-900 tabular-nums leading-none">
                {fmtNum(totalCategories)}
              </span>
            </div>
            <p className="mt-3 text-[11.5px] text-slate-400">
              {t('Active news sections', 'সক্রিয় সংবাদ বিভাগ')}
            </p>
          </Link>
        )}
      </div>

      {/* 4. Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Recent Posts */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-bold text-slate-900">
                  {restrictsToOwnNews
                    ? t('My Recent Posts', 'আমার সাম্প্রতিক পোস্ট')
                    : t('Recent Posts', 'সাম্প্রতিক পোস্টসমূহ')}
                </h2>
                <p className="text-[12px] text-slate-500">
                  {t(
                    'Quickly review and edit the latest published articles',
                    'সর্বশেষ আপলোড হওয়া সংবাদগুলো এখান থেকে সরাসরি এডিট করুন'
                  )}
                </p>
              </div>
              <Link
                href="/admin/news"
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#031662] hover:text-[#0693FF] transition-colors shrink-0"
              >
                <span>{t('All Posts', 'সব পোস্ট')}</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-slate-100">
              {recentNews.length === 0 ? (
                <div className="px-4 py-10 text-center text-slate-400 text-sm">
                  {t('No posts yet.', 'এখনো কোনো পোস্ট নেই।')}
                </div>
              ) : (
                recentNews.map((news) => (
                  <div key={`mob-${news.id}`} className="p-3.5 space-y-2.5">
                    <div className="flex items-start gap-3">
                      <div className="w-16 h-11 bg-slate-100 border border-slate-200 shrink-0 overflow-hidden">
                        {news.featuredImage ? (
                          <img
                            src={news.featuredImage}
                            alt={news.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-300">
                            <ImageIcon size={16} />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/admin/news/${news.id}/edit`}
                          className="text-[14px] font-semibold text-slate-900 hover:text-[#0693FF] leading-snug line-clamp-2 block"
                        >
                          {news.title}
                        </Link>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-[11.5px] text-slate-500">
                          <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-medium">
                            {news.category?.name || t('General', 'সাধারণ')}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              news.status === 'PUBLISHED'
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                news.status === 'PUBLISHED'
                                  ? 'bg-emerald-500'
                                  : 'bg-amber-500'
                              }`}
                            />
                            {news.status === 'PUBLISHED'
                              ? t('Published', 'প্রকাশিত')
                              : t('Draft', 'ড্রাফট')}
                          </span>
                          <span className="tabular-nums">
                            · {fmtNum(news.viewCount)} {t('views', 'ভিউ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="text-[11.5px] text-slate-400">
                        {fmtDate(news.createdAt, {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                      <div className="flex items-center gap-2">
                        {news.status === 'PUBLISHED' && (
                          <Link
                            href={`/${news.category?.slug || 'news'}/${news.id}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg"
                          >
                            <ExternalLink size={12} />
                            <span>{t('View', 'দেখুন')}</span>
                          </Link>
                        )}
                        <Link
                          href={`/admin/news/${news.id}/edit`}
                          className="inline-flex items-center gap-1 text-[12px] font-semibold text-white bg-[#031662] px-3 py-1.5 rounded-lg"
                        >
                          <Edit3 size={12} />
                          <span>{t('Edit', 'এডিট')}</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Clean Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11.5px] font-semibold text-slate-500">
                    <th className="px-4 sm:px-5 py-2.5">{t('Headline', 'শিরোনাম')}</th>
                    <th className="px-3 py-2.5">{t('Category', 'ক্যাটাগরি')}</th>
                    <th className="px-3 py-2.5">{t('Status', 'স্ট্যাটাস')}</th>
                    <th className="px-3 py-2.5 text-right">{t('Views', 'ভিউ')}</th>
                    <th className="px-4 sm:px-5 py-2.5 text-right">{t('Action', 'অ্যাকশন')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13.5px]">
                  {recentNews.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                        {t('No posts yet.', 'এখনো কোনো পোস্ট নেই।')}
                      </td>
                    </tr>
                  ) : (
                    recentNews.map((news) => (
                      <tr
                        key={news.id}
                        className="hover:bg-slate-50/80 transition-colors group"
                      >
                        <td className="px-4 sm:px-5 py-3">
                          <div className="flex items-center gap-3 min-w-[220px]">
                            <div className="w-12 h-8 bg-slate-100 border border-slate-200 shrink-0 overflow-hidden">
                              {news.featuredImage ? (
                                <img
                                  src={news.featuredImage}
                                  alt={news.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                  <ImageIcon size={14} />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <Link
                                href={`/admin/news/${news.id}/edit`}
                                className="font-semibold text-slate-900 hover:text-[#0693FF] transition-colors line-clamp-1 block leading-snug"
                              >
                                {news.title}
                              </Link>
                              <span className="text-[11.5px] text-slate-400 block mt-0.5">
                                {news.author?.name || 'NEWSphere'} ·{' '}
                                {fmtDate(news.createdAt, {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span className="text-[12px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                            {news.category?.name || t('General', 'সাধারণ')}
                          </span>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
                              news.status === 'PUBLISHED'
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                news.status === 'PUBLISHED'
                                  ? 'bg-emerald-500'
                                  : 'bg-amber-500'
                              }`}
                            />
                            {news.status === 'PUBLISHED'
                              ? t('Published', 'প্রকাশিত')
                              : t('Draft', 'ড্রাফট')}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right text-[13px] font-medium text-slate-600 tabular-nums whitespace-nowrap">
                          {fmtNum(news.viewCount)}
                        </td>
                        <td className="px-4 sm:px-5 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/admin/news/${news.id}/edit`}
                              className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-700 hover:text-[#031662] bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md transition-colors"
                            >
                              <Edit3 size={12} />
                              <span>{t('Edit', 'এডিট')}</span>
                            </Link>
                            {news.status === 'PUBLISHED' && (
                              <Link
                                href={`/${news.category?.slug || 'news'}/${news.id}`}
                                target="_blank"
                                title={t('View live', 'লাইভ দেখুন')}
                                className="p-1.5 text-slate-400 hover:text-[#0693FF] hover:bg-slate-100 rounded-md transition-colors"
                              >
                                <ExternalLink size={13} />
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* 7-Day Publishing Activity */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-[15px] font-bold text-slate-900">
                  {t('Last 7 Days Publishing', 'গত ৭ দিনের প্রকাশনা')}
                </h2>
                <p className="text-[12px] text-slate-500">
                  {t(
                    'Daily uploaded article count from database',
                    'ডেটাবেস অনুযায়ী প্রতিদিন আপলোড হওয়া সংবাদের সংখ্যা'
                  )}
                </p>
              </div>
              <span className="text-[12px] font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md tabular-nums shrink-0">
                {t(
                  `Total ${last7Total} posts`,
                  `মোট ${fmtNum(last7Total)}টি পোস্ট`
                )}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-36 pt-5 border-t border-slate-100">
              {weeklySeries.map((day) => {
                const heightPct =
                  day.count > 0
                    ? Math.max(14, Math.round((day.count / maxDayCount) * 100))
                    : 4;
                const label = day.isToday
                  ? t('Today', 'আজ')
                  : dayNames[day.weekdayIdx] || '';
                return (
                  <div
                    key={day.key}
                    className="flex flex-col items-center gap-1.5 h-full justify-end"
                  >
                    <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                      {fmtNum(day.count)}
                    </span>
                    <div className="w-full max-w-[38px] bg-slate-100 rounded-t-md h-24 flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-t-md transition-all ${
                          day.count === 0
                            ? 'bg-slate-200'
                            : day.isToday
                            ? 'bg-[#0693FF]'
                            : 'bg-[#031662]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`text-[11.5px] ${
                        day.isToday
                          ? 'font-bold text-[#031662]'
                          : 'font-medium text-slate-500'
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 space-y-5">
          {/* Quick Actions */}
          <section className="bg-white border border-slate-200 rounded-xl p-4">
            <h2 className="text-[14px] font-bold text-slate-900 mb-3">
              {t('Quick Actions', 'দ্রুত কাজ')}
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/admin/news/new"
                className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
              >
                <Plus size={15} className="text-[#031662] shrink-0" />
                <span className="truncate">{t('New Post', 'নতুন পোস্ট')}</span>
              </Link>
              {canManageEditorial && (
                <>
                  <Link
                    href="/admin/breaking-news"
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
                  >
                    <Radio size={15} className="text-rose-600 shrink-0" />
                    <span className="truncate">{t('Breaking News', 'ব্রেকিং নিউজ')}</span>
                  </Link>
                  <Link
                    href="/admin/reorder"
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
                  >
                    <ArrowUpDown size={15} className="text-[#0693FF] shrink-0" />
                    <span className="truncate">{t('Reorder Home', 'হোমপেজ রি-অর্ডার')}</span>
                  </Link>
                  <Link
                    href="/admin/photos"
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
                  >
                    <ImageIcon size={15} className="text-emerald-600 shrink-0" />
                    <span className="truncate">{t('Photo Gallery', 'ফটো গ্যালারি')}</span>
                  </Link>
                  <Link
                    href="/admin/videos"
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
                  >
                    <Video size={15} className="text-indigo-600 shrink-0" />
                    <span className="truncate">{t('Video Gallery', 'ভিডিও গ্যালারি')}</span>
                  </Link>
                  <Link
                    href="/admin/advertisements"
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
                  >
                    <Megaphone size={15} className="text-amber-600 shrink-0" />
                    <span className="truncate">{t('Advertisements', 'বিজ্ঞাপন')}</span>
                  </Link>
                </>
              )}
              {isAdmin && (
                <Link
                  href="/admin/users"
                  className="col-span-2 flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
                >
                  <span className="inline-flex items-center gap-2">
                    <Users size={15} className="text-slate-600 shrink-0" />
                    <span>{t('Team & User Management', 'টিম ও ইউজার ম্যানেজমেন্ট')}</span>
                  </span>
                  <span className="text-[11.5px] text-slate-400 tabular-nums">
                    {t(`${totalUsers} members`, `${fmtNum(totalUsers)} জন`)}
                  </span>
                </Link>
              )}
            </div>
          </section>

          {/* Most Read */}
          {topNews.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-[14px] font-bold text-slate-900">
                  {t('Most Read', 'সর্বাধিক পঠিত')}
                </h2>
                <span className="text-[11.5px] text-slate-400">
                  {t(`Top ${topNews.length}`, `শীর্ষ ${fmtNum(topNews.length)}`)}
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {topNews.map((item, idx) => (
                  <Link
                    key={item.id}
                    href={`/admin/news/${item.id}/edit`}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 transition-colors group"
                  >
                    <span className="text-[13px] font-bold text-slate-400 tabular-nums w-4 shrink-0 pt-0.5">
                      {fmtNum(idx + 1)}.
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-slate-800 group-hover:text-[#0693FF] transition-colors line-clamp-2 leading-snug">
                        {item.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-[11.5px] text-slate-400">
                        <span>{item.category?.name || t('News', 'সংবাদ')}</span>
                        <span>·</span>
                        <span className="tabular-nums">
                          {fmtNum(item.viewCount)} {t('views', 'ভিউ')}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Posts by Category */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-bold text-slate-900">
                {t('Posts by Category', 'বিভাগ অনুযায়ী পোস্ট')}
              </h2>
              <Link
                href="/admin/categories"
                className="text-[12px] font-medium text-[#031662] hover:text-[#0693FF]"
              >
                {t('View all', 'সব দেখুন')}
              </Link>
            </div>
            <div className="space-y-3">
              {categoriesWithCount.map((cat) => {
                const count = cat.count;
                const pct = totalNews > 0 ? Math.round((count / totalNews) * 100) : 0;
                return (
                  <div key={cat.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-medium text-slate-700 truncate">{cat.name}</span>
                      <span className="text-slate-500 tabular-nums shrink-0">
                        {fmtNum(count)} ({fmtNum(pct)}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#031662] rounded-full"
                        style={{ width: `${Math.max(pct, count > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
