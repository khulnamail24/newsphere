import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { findNewsLight } from '@/lib/news-image';
import AdminDashboardClient from '@/components/admin-dashboard-client';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function AdminDashboard() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string } | undefined)?.role || 'REPORTER';
  const restrictsToOwnNews = ['REPORTER', 'CONTRIBUTOR'].includes(role);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  const authorOnlyFilter = restrictsToOwnNews ? { authorId: userId } : {};
  const newsFilter = { ...authorOnlyFilter, status: { not: 'TRASHED' } };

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
    categoriesWithCountRaw,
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
    id: n.id,
    title: n.title,
    featuredImage: n.featuredImage || null,
    status: n.status,
    viewCount: n.viewCount || 0,
    createdAt: new Date(n.createdAt).toISOString(),
    category: catMap.get(n.categoryId) || { id: n.categoryId, name: 'News', slug: 'bangladesh' },
    author: userMap.get(n.authorId) || { name: 'NEWSphere Desk' },
  }));

  const topNews = topRaw.map((n) => ({
    id: n.id,
    title: n.title,
    viewCount: n.viewCount || 0,
    category: catMap.get(n.categoryId) || { id: n.categoryId, name: 'News', slug: 'bangladesh' },
  }));

  const categoriesWithCount = categoriesWithCountRaw.map((c) => ({
    id: c.id,
    name: c.name,
    count: c._count.news,
  }));

  const totalViews = viewsAggregate._sum.viewCount || 0;
  const avgViews = totalNews > 0 ? Math.round(totalViews / totalNews) : 0;
  const publishRatio = totalNews > 0 ? Math.round((publishedNewsCount / totalNews) * 100) : 0;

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
      weekdayIdx,
      isToday: i === 6,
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

  const canManageEditorial = ['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'SUB_EDITOR'].includes(role);

  return (
    <AdminDashboardClient
      role={role}
      userName={session?.user?.name || 'Admin'}
      restrictsToOwnNews={restrictsToOwnNews}
      canManageEditorial={canManageEditorial}
      currentHour={currentHour}
      todayIso={new Date().toISOString()}
      totalNews={totalNews}
      draftNews={draftNews}
      publishedNewsCount={publishedNewsCount}
      totalCategories={totalCategories}
      totalUsers={totalUsers}
      pendingComments={pendingComments}
      totalViews={totalViews}
      avgViews={avgViews}
      publishRatio={publishRatio}
      weeklySeries={weeklySeries}
      maxDayCount={maxDayCount}
      last7Total={last7Total}
      recentNews={recentNews}
      topNews={topNews}
      categoriesWithCount={categoriesWithCount}
    />
  );
}
