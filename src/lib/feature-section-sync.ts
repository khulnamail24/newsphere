import { prisma } from '@/lib/prisma';
import {
  FEATURE_SECTION_ID,
  parseFeatureSectionRecord,
  serializeFeatureSettings,
} from '@/lib/feature-section';

export const FEATURE_SLUGS = new Set(['feature', 'features', 'ফিচার']);

export function isFeatureCategoryMeta(
  cat?: { slug?: string | null; name?: string | null } | null
): boolean {
  if (!cat) return false;
  const slug = String(cat.slug || '').trim().toLowerCase();
  const name = String(cat.name || '').trim().toLowerCase();
  return FEATURE_SLUGS.has(slug) || name.includes('ফিচার') || name === 'feature';
}

export function hasFeatureTag(tags: string[]): boolean {
  return tags.some((t) => {
    const clean = String(t || '').trim().toLowerCase();
    return clean === 'ফিচার' || clean === 'feature' || clean === 'features';
  });
}

/**
 * Adds or removes a newsId in `home_feature_section` so any published post with
 * the "ফিচার" category checkbox selected automatically appears in the Feature
 * Section dashboard (/admin/feature-section) where it can be reordered.
 * If already present in `newsIds`, its existing manual slot rank is preserved.
 */
export async function syncPostWithFeatureSection(
  newsId: string,
  action: 'add' | 'remove'
) {
  try {
    const existing = await prisma.specialTopic.findUnique({
      where: { id: FEATURE_SECTION_ID },
    });
    const config = parseFeatureSectionRecord(existing);

    let nextIds: string[];
    if (action === 'add') {
      if (config.newsIds.includes(newsId)) {
        // Already pinned in Feature Section — preserve admin's manual order
        return;
      }
      nextIds = [newsId, ...config.newsIds].slice(0, 5);
    } else {
      if (!config.newsIds.includes(newsId)) return;
      nextIds = config.newsIds.filter((id) => id !== newsId);
    }

    const updatedConfig = { ...config, newsIds: nextIds };

    await prisma.specialTopic.upsert({
      where: { id: FEATURE_SECTION_ID },
      update: {
        title: updatedConfig.title,
        bannerSubtitle: serializeFeatureSettings(updatedConfig),
        isActive: updatedConfig.isActive,
        newsIds: JSON.stringify(nextIds),
      },
      create: {
        id: FEATURE_SECTION_ID,
        title: updatedConfig.title,
        bannerSubtitle: serializeFeatureSettings(updatedConfig),
        isActive: updatedConfig.isActive,
        newsIds: JSON.stringify(nextIds),
        order: 0,
      },
    });
  } catch (err) {
    console.error('Failed to sync post with home_feature_section:', err);
  }
}
