export const DEFAULT_AUTHOR_TITLE = 'খবর প্রতিবেদন';

/**
 * Helper to show whatever News Author / Reporter title is saved for that news.
 * When left blank, always falls back to "খবর প্রতিবেদন".
 */
export function getReporterTitle(news: {
  authorTitle?: string | null;
  reporterName?: string | null;
  author?: { name?: string | null } | null;
  category?: { name?: string; slug?: string } | null;
  subCategory?: { name?: string; slug?: string } | null;
}): string {
  if (news.authorTitle && news.authorTitle.trim() && news.authorTitle !== 'null') {
    return news.authorTitle.trim();
  }

  if (news.reporterName && news.reporterName.trim() && news.reporterName !== 'null') {
    return news.reporterName.trim();
  }

  return DEFAULT_AUTHOR_TITLE;
}
