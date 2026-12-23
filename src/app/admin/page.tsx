import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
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
import { findNewsLight } from '@/lib/news-image';
import AdminCelebrationToggle from '@/components/admin-celebration-toggle';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function toBnDigits(input: number | string): string {
  const map: Record<string, string> = {
    '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
    '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯',
  };
  return String(input).replace(/[0-9]/g, (d) => map[d] || d);
}

export default async function AdminDashboard() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role || 'REPORTER';
  const restrictsToOwnNews = ['REPORTER', 'CONTRIBUTOR'].includes(role);
  const userId = (session?.user as any)?.id;
  const authorOnlyFilter = restrictsToOwnNews ? { authorId: userId } : {};
  const newsFilter = { ...authorOnlyFilter, status: { not: 'TRASHED' } };

  // Real 7-day window for actual publishing activity (no dummy data)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalNews,
    draftNews,
    publishedNewsCount,
    totalCategories,
    totalUsers,
    pendingComments,
    viewsAggregate,
    last7DaysRaw,
    recentRaw,
    topRaw,
    categoriesWithCount,
    allCats,
    allUsers,
  ] = await Promise.all([
    prisma.news.count({ where: newsFilter }),
    prisma.news.count({ where: { ...authorOnlyFilter, status: 'DRAFT' } }),
    prisma.news.count({ where: { ...authorOnlyFilter, status: 'PUBLISHED' } }),
    prisma.category.count(),
    ['SUPER_ADMIN', 'ADMIN'].includes(role) ? prisma.user.count() : Promise.resolve(0),
    ['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(role)
      ? prisma.comment.count({ where: { approved: false } })
      : Promise.resolve(0),
    prisma.news.aggregate({
      where: newsFilter,
      _sum: { viewCount: true },
    }),
    prisma.news.findMany({
      where: { ...newsFilter, createdAt: { gte: sevenDaysAgo } },
      select: { createdAt: true },
    }),
    findNewsLight({
      match:
        restrictsToOwnNews && userId
          ? { authorId: userId, status: { $ne: 'TRASHED' } }
          : { status: { $ne: 'TRASHED' } },
      sort: { createdAt: -1 },
      limit: 8,
    }),
    findNewsLight({
      match:
        restrictsToOwnNews && userId
          ? { status: 'PUBLISHED', authorId: userId }
          : { status: 'PUBLISHED' },
      sort: { viewCount: -1 },
      limit: 5,
    }),
    prisma.category.findMany({
      take: 6,
      include: { _count: { select: { news: true } } },
      orderBy: { news: { _count: 'desc' } },
    }),
    prisma.category.findMany({ select: { id: true, name: true, slug: true } }),
    prisma.user.findMany({ select: { id: true, name: true } }),
  ]);

  const catMap = new Map(allCats.map((c) => [c.id, c]));
  const userMap = new Map(allUsers.map((u) => [u.id, u]));

  const recentNews = recentRaw.map((n) => ({
    ...n,
    category: catMap.get(n.categoryId) || { id: n.categoryId, name: 'সংবাদ', slug: 'bangladesh' },
    author: userMap.get(n.authorId) || { name: 'NEWSphere ডেস্ক' },
  }));

  const topNews = topRaw.map((n) => ({
    ...n,
    category: catMap.get(n.categoryId) || { id: n.categoryId, name: 'সংবাদ', slug: 'bangladesh' },
  }));

  const totalViews = viewsAggregate._sum.viewCount || 0;
  const avgViews = totalNews > 0 ? Math.round(totalViews / totalNews) : 0;
  const publishRatio = totalNews > 0 ? Math.round((publishedNewsCount / totalNews) * 100) : 0;

  // Build real last-7-days chart buckets in Asia/Dhaka timezone
  const dayNamesBn = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
  const toDhakaDateKey = (d: Date) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);

  const countByDay = new Map<string, number>();
  for (const row of last7DaysRaw) {
    const key = toDhakaDateKey(new Date(row.createdAt));
    countByDay.set(key, (countByDay.get(key) || 0) + 1);
  }

  const weeklySeries = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = toDhakaDateKey(d);
    const weekdayIdx = new Date(
      d.toLocaleString('en-US', { timeZone: 'Asia/Dhaka' })
    ).getDay();
    return {
      key,
      label: i === 6 ? 'আজ' : dayNamesBn[weekdayIdx],
      count: countByDay.get(key) || 0,
    };
  });
  const maxDayCount = Math.max(1, ...weeklySeries.map((d) => d.count));
  const last7Total = weeklySeries.reduce((s, d) => s + d.count, 0);

  const currentHour = parseInt(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka',
      hour: 'numeric',
      hour12: false,
    }).format(new Date()),
    10
  );
  const greetingBn =
    currentHour >= 5 && currentHour < 12
      ? 'শুভ সকাল'
      : currentHour >= 12 && currentHour < 16
      ? 'শুভ দুপুর'
      : currentHour >= 16 && currentHour < 19
      ? 'শুভ বিকাল'
      : 'শুভ সন্ধ্যা';

  const todayBn = new Date().toLocaleDateString('bn-BD', {
    timeZone: 'Asia/Dhaka',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const canManageEditorial = ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'SUB_EDITOR'].includes(role);

  return (
    <div className="space-y-6">
      {/* 1. Clean Editorial Page Header (No bloated dark hero card) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <p className="text-[12.5px] font-medium text-slate-500">{todayBn}</p>
          <h1 className="text-[22px] sm:text-[24px] font-bold text-slate-900 tracking-tight mt-0.5">
            {greetingBn}, {session?.user?.name || 'Admin'}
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
                <span>হোমপেজ সাজান</span>
              </Link>
              <Link
                href="/admin/breaking-news"
                className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-[13px] font-medium px-3 py-2 rounded-lg transition-colors"
              >
                <Radio size={14} className="text-rose-500" />
                <span>ব্রেকিং নিউজ</span>
              </Link>
            </>
          )}
          <Link
            href="/admin/news/new"
            className="inline-flex items-center gap-1.5 bg-[#031662] hover:bg-[#0693FF] text-white text-[13px] font-semibold px-3.5 py-2 rounded-lg transition-colors"
          >
            <Plus size={15} strokeWidth={2.4} />
            <span>নতুন পোস্ট লিখুন</span>
          </Link>
        </div>
      </div>

      {/* 2. Compact Launch Celebration Control */}
      {['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(role) && (
        <AdminCelebrationToggle />
      )}

      {/* 3. Crisp KPI Metric Strip (Hairline cards, clickable, zero clutter) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <Link
          href="/admin/news"
          className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition-colors group"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[12.5px] font-medium">
              {restrictsToOwnNews ? 'আমার মোট পোস্ট' : 'মোট পোস্ট'}
            </span>
            <Newspaper size={16} className="text-slate-400 group-hover:text-[#031662] transition-colors" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-[26px] font-bold text-slate-900 tabular-nums leading-none">
              {toBnDigits(totalNews)}
            </span>
            <span className="text-[12px] font-medium text-emerald-700">
              {toBnDigits(publishedNewsCount)} প্রকাশিত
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
            <span className="text-[12.5px] font-medium">ড্রাফট / অপ্রকাশিত</span>
            <FileText size={16} className="text-slate-400 group-hover:text-amber-600 transition-colors" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-[26px] font-bold text-slate-900 tabular-nums leading-none">
              {toBnDigits(draftNews)}
            </span>
            <span className="text-[12px] text-slate-500">
              {draftNews > 0 ? 'রিভিউ অপেক্ষমাণ' : 'সব প্রকাশিত'}
            </span>
          </div>
          <p className="mt-3 text-[11.5px] text-slate-400">
            গত ৭ দিনে নতুন পোস্ট: {toBnDigits(last7Total)}টি
          </p>
        </Link>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[12.5px] font-medium">মোট পাঠক (ভিউ)</span>
            <Eye size={16} className="text-slate-400" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-[26px] font-bold text-slate-900 tabular-nums leading-none">
              {toBnDigits(totalViews.toLocaleString('en-US'))}
            </span>
          </div>
          <p className="mt-3 text-[11.5px] text-slate-400">
            প্রতি পোস্টে গড় {toBnDigits(avgViews)} ভিউ
          </p>
        </div>

        {['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(role) ? (
          <Link
            href="/admin/comments"
            className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition-colors group"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[12.5px] font-medium">অপেক্ষমাণ মন্তব্য</span>
              <MessageSquare size={16} className="text-slate-400 group-hover:text-rose-600 transition-colors" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-[26px] font-bold text-slate-900 tabular-nums leading-none">
                {toBnDigits(pendingComments)}
              </span>
              {pendingComments > 0 ? (
                <span className="text-[12px] font-medium text-rose-600">অনুমোদন প্রয়োজন</span>
              ) : (
                <span className="text-[12px] font-medium text-emerald-700 inline-flex items-center gap-1">
                  <CheckCircle2 size={12} /> সব পরিষ্কার
                </span>
              )}
            </div>
            <p className="mt-3 text-[11.5px] text-slate-400">
              {['SUPER_ADMIN', 'ADMIN'].includes(role)
                ? `সক্রিয় টিম মেম্বার: ${toBnDigits(totalUsers)} জন`
                : `মোট ক্যাটাগরি: ${toBnDigits(totalCategories)}টি`}
            </p>
          </Link>
        ) : (
          <Link
            href="/admin/categories"
            className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 transition-colors"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[12.5px] font-medium">মোট ক্যাটাগরি</span>
              <FolderKanban size={16} className="text-slate-400" />
            </div>
            <div className="mt-2.5">
              <span className="text-[26px] font-bold text-slate-900 tabular-nums leading-none">
                {toBnDigits(totalCategories)}
              </span>
            </div>
            <p className="mt-3 text-[11.5px] text-slate-400">সক্রিয় সংবাদ বিভাগ</p>
          </Link>
        )}
      </div>

      {/* 4. Main Workspace Grid (8 cols Primary Content + 4 cols Editorial Tools) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Recent Posts Table + Real 7-Day Activity */}
        <div className="lg:col-span-8 space-y-5">
          {/* Recent Posts Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-bold text-slate-900">
                  {restrictsToOwnNews ? 'আমার সাম্প্রতিক পোস্ট' : 'সাম্প্রতিক পোস্টসমূহ'}
                </h2>
                <p className="text-[12px] text-slate-500">সর্বশেষ আপলোড হওয়া সংবাদগুলো এখান থেকে সরাসরি এডিট করুন</p>
              </div>
              <Link
                href="/admin/news"
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#031662] hover:text-[#0693FF] transition-colors shrink-0"
              >
                <span>সব পোস্ট</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>

            {/* Mobile Card List (Zero horizontal scroll, thumb-friendly actions) */}
            <div className="md:hidden divide-y divide-slate-100">
              {recentNews.length === 0 ? (
                <div className="px-4 py-10 text-center text-slate-400 text-sm">
                  এখনো কোনো পোস্ট নেই।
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
                            {news.category?.name || 'সাধারণ'}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              news.status === 'PUBLISHED' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                news.status === 'PUBLISHED' ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                            />
                            {news.status === 'PUBLISHED' ? 'প্রকাশিত' : 'ড্রাফট'}
                          </span>
                          <span className="tabular-nums">· {toBnDigits(news.viewCount)} ভিউ</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="text-[11.5px] text-slate-400">
                        {new Date(news.createdAt).toLocaleDateString('bn-BD', {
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
                            <span>দেখুন</span>
                          </Link>
                        )}
                        <Link
                          href={`/admin/news/${news.id}/edit`}
                          className="inline-flex items-center gap-1 text-[12px] font-semibold text-white bg-[#031662] px-3 py-1.5 rounded-lg"
                        >
                          <Edit3 size={12} />
                          <span>এডিট</span>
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
                    <th className="px-4 sm:px-5 py-2.5">শিরোনাম</th>
                    <th className="px-3 py-2.5">ক্যাটাগরি</th>
                    <th className="px-3 py-2.5">স্ট্যাটাস</th>
                    <th className="px-3 py-2.5 text-right">ভিউ</th>
                    <th className="px-4 sm:px-5 py-2.5 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13.5px]">
                  {recentNews.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                        এখনো কোনো পোস্ট নেই।
                      </td>
                    </tr>
                  ) : (
                    recentNews.map((news) => (
                      <tr key={news.id} className="hover:bg-slate-50/80 transition-colors group">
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
                                {new Date(news.createdAt).toLocaleDateString('bn-BD', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span className="text-[12px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                            {news.category?.name || 'সাধারণ'}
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
                                news.status === 'PUBLISHED' ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                            />
                            {news.status === 'PUBLISHED' ? 'প্রকাশিত' : 'ড্রাফট'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right text-[13px] font-medium text-slate-600 tabular-nums whitespace-nowrap">
                          {toBnDigits(news.viewCount)}
                        </td>
                        <td className="px-4 sm:px-5 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/admin/news/${news.id}/edit`}
                              className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-700 hover:text-[#031662] bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md transition-colors"
                            >
                              <Edit3 size={12} />
                              <span>এডিট</span>
                            </Link>
                            {news.status === 'PUBLISHED' && (
                              <Link
                                href={`/${news.category?.slug || 'news'}/${news.id}`}
                                target="_blank"
                                title="লাইভ দেখুন"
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

          {/* Real Last-7-Days Publishing Activity */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-[15px] font-bold text-slate-900">গত ৭ দিনের প্রকাশনা</h2>
                <p className="text-[12px] text-slate-500">ডেটাবেস অনুযায়ী প্রতিদিন আপলোড হওয়া সংবাদের সংখ্যা</p>
              </div>
              <span className="text-[12px] font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md tabular-nums">
                মোট {toBnDigits(last7Total)}টি পোস্ট
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-36 pt-5 border-t border-slate-100">
              {weeklySeries.map((day, idx) => {
                const heightPct = day.count > 0 ? Math.max(14, Math.round((day.count / maxDayCount) * 100)) : 4;
                const isToday = idx === 6;
                return (
                  <div key={day.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                      {toBnDigits(day.count)}
                    </span>
                    <div className="w-full max-w-[38px] bg-slate-100 rounded-t-md h-24 flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-t-md transition-all ${
                          day.count === 0
                            ? 'bg-slate-200'
                            : isToday
                            ? 'bg-[#0693FF]'
                            : 'bg-[#031662]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className={`text-[11.5px] ${isToday ? 'font-bold text-[#031662]' : 'font-medium text-slate-500'}`}>
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Quick Desk Tools + Top Read + Category Breakdown */}
        <div className="lg:col-span-4 space-y-5">
          {/* Quick Desk Shortcuts (Compact 2x2 / 2x3 Grid) */}
          <section className="bg-white border border-slate-200 rounded-xl p-4">
            <h2 className="text-[14px] font-bold text-slate-900 mb-3">দ্রুত কাজ</h2>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/admin/news/new"
                className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
              >
                <Plus size={15} className="text-[#031662] shrink-0" />
                <span className="truncate">নতুন পোস্ট</span>
              </Link>
              {canManageEditorial && (
                <>
                  <Link
                    href="/admin/breaking-news"
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
                  >
                    <Radio size={15} className="text-rose-600 shrink-0" />
                    <span className="truncate">ব্রেকিং নিউজ</span>
                  </Link>
                  <Link
                    href="/admin/reorder"
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
                  >
                    <ArrowUpDown size={15} className="text-[#0693FF] shrink-0" />
                    <span className="truncate">হোমপেজ রি-অর্ডার</span>
                  </Link>
                  <Link
                    href="/admin/photos"
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
                  >
                    <ImageIcon size={15} className="text-emerald-600 shrink-0" />
                    <span className="truncate">ফটো গ্যালারি</span>
                  </Link>
                  <Link
                    href="/admin/videos"
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
                  >
                    <Video size={15} className="text-indigo-600 shrink-0" />
                    <span className="truncate">ভিডিও গ্যালারি</span>
                  </Link>
                  <Link
                    href="/admin/advertisements"
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
                  >
                    <Megaphone size={15} className="text-amber-600 shrink-0" />
                    <span className="truncate">বিজ্ঞাপন</span>
                  </Link>
                </>
              )}
              {['SUPER_ADMIN', 'ADMIN'].includes(role) && (
                <Link
                  href="/admin/users"
                  className="col-span-2 flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-[#0693FF] hover:bg-slate-50 transition-colors text-[12.5px] font-medium text-slate-800"
                >
                  <span className="inline-flex items-center gap-2">
                    <Users size={15} className="text-slate-600 shrink-0" />
                    <span>টিম ও ইউজার ম্যানেজমেন্ট</span>
                  </span>
                  <span className="text-[11.5px] text-slate-400 tabular-nums">{toBnDigits(totalUsers)} জন</span>
                </Link>
              )}
            </div>
          </section>

          {/* Top Read Articles (Clean White Ranked List) */}
          {topNews.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-[14px] font-bold text-slate-900">সর্বাধিক পঠিত</h2>
                <span className="text-[11.5px] text-slate-400">শীর্ষ {toBnDigits(topNews.length)}</span>
              </div>
              <div className="divide-y divide-slate-100">
                {topNews.map((item, idx) => (
                  <Link
                    key={item.id}
                    href={`/admin/news/${item.id}/edit`}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 transition-colors group"
                  >
                    <span className="text-[13px] font-bold text-slate-400 tabular-nums w-4 shrink-0 pt-0.5">
                      {toBnDigits(idx + 1)}.
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-slate-800 group-hover:text-[#0693FF] transition-colors line-clamp-2 leading-snug">
                        {item.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-[11.5px] text-slate-400">
                        <span>{item.category?.name || 'সংবাদ'}</span>
                        <span>·</span>
                        <span className="tabular-nums">{toBnDigits(item.viewCount)} ভিউ</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Category Distribution */}
          <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-bold text-slate-900">বিভাগ অনুযায়ী পোস্ট</h2>
              <Link
                href="/admin/categories"
                className="text-[12px] font-medium text-[#031662] hover:text-[#0693FF]"
              >
                সব দেখুন
              </Link>
            </div>
            <div className="space-y-3">
              {categoriesWithCount.map((cat) => {
                const count = cat._count.news;
                const pct = totalNews > 0 ? Math.round((count / totalNews) * 100) : 0;
                return (
                  <div key={cat.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-medium text-slate-700 truncate">{cat.name}</span>
                      <span className="text-slate-500 tabular-nums shrink-0">
                        {toBnDigits(count)} ({toBnDigits(pct)}%)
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
