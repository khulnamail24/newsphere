import NewsForm from '@/components/news-form';
import { AdminPageHeader } from '@/components/admin-lang-context';

export default function CreateNews() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        enTitle="Add New Post"
        bnTitle="নতুন পোস্ট লিখুন"
        enSubtitle="Write and publish a new article with images and details for your readers."
        bnSubtitle="পাঠকদের জন্য ছবি ও বিস্তারিতসহ নতুন সংবাদ লিখে প্রকাশ করুন।"
      />

      <NewsForm />
    </div>
  );
}
