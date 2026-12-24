import { prisma } from '@/lib/prisma';
import { toNewsImageUrl } from '@/lib/news-image';
import NewsForm from '@/components/news-form';
import { AdminPageHeader } from '@/components/admin-lang-context';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function EditNewsPage({ params }: { params: { id: string } }) {
  const news = await prisma.news.findUnique({
    where: { id: params.id },
    include: {
      tags: {
        include: {
          tag: true,
        },
      },
    },
  });

  if (!news) {
    notFound();
  }

  const serializedNews = {
    ...news,
    featuredImage: toNewsImageUrl(news.id, news.featuredImage, news.updatedAt),
    tags: (news.tags || [])
      .map((t: { tag?: { id?: string; name?: string }; tagId?: string }) => ({
        id: t.tag?.id || t.tagId || '',
        name: t.tag?.name || '',
      }))
      .filter((t) => t.name),
    createdAt: news.createdAt.toISOString(),
    updatedAt: news.updatedAt.toISOString(),
    publishedAt: news.publishedAt?.toISOString() || null,
    scheduledAt: news.scheduledAt?.toISOString() || null,
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        enTitle="Edit Post"
        bnTitle="পোস্ট এডিট করুন"
        enSubtitle="Update and revise existing article details."
        bnSubtitle="বিদ্যমান সংবাদের তথ্য ও কন্টেন্ট সংশোধন ও আপডেট করুন।"
      />

      <NewsForm initialData={serializedNews} newsId={params.id} />
    </div>
  );
}
