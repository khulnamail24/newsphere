export const FEATURE_SECTION_ID = 'home_feature_section';

export type FeaturePosition =
  | 'below_breaking'
  | 'after_hero'
  | 'after_bangladesh_khulna'
  | 'after_economy_education'
  | 'before_photo_gallery'
  | 'full_width_before_video';

export const ALLOWED_FEATURE_POSITIONS: FeaturePosition[] = [
  'below_breaking',
  'after_hero',
  'after_bangladesh_khulna',
  'after_economy_education',
  'before_photo_gallery',
  'full_width_before_video',
];

export type FeatureTitleAlign = 'left' | 'center' | 'right';

export interface FeatureSectionConfig {
  title: string;
  subtitle: string;
  isActive: boolean;
  position: FeaturePosition;
  headerBgColor: string;
  headerTextColor: string;
  headerFontSize: number;
  headerTextAlign: FeatureTitleAlign;
  sectionBgColor: string;
  linkSlug: string;
  autoFillFromCategory: boolean;
  showLeadExcerpt: boolean;
  newsIds: string[];
}

export const DEFAULT_FEATURE_SECTION_CONFIG: FeatureSectionConfig = {
  title: 'ফিচার',
  subtitle: '',
  isActive: true,
  position: 'below_breaking',
  headerBgColor: '#031662',
  headerTextColor: '#ffffff',
  headerFontSize: 28,
  headerTextAlign: 'center',
  sectionBgColor: '#f4f8ff',
  linkSlug: 'feature',
  autoFillFromCategory: true,
  showLeadExcerpt: true,
  newsIds: [],
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function sanitizeHexColor(value: unknown, fallback: string): string {
  if (typeof value === 'string' && HEX_COLOR_RE.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

export function sanitizeFontSize(value: unknown, fallback = 28): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(18, Math.min(48, Math.round(num)));
}

export function sanitizeTextAlign(value: unknown): FeatureTitleAlign {
  if (value === 'left' || value === 'center' || value === 'right') {
    return value;
  }
  return DEFAULT_FEATURE_SECTION_CONFIG.headerTextAlign;
}

export function sanitizePosition(value: unknown): FeaturePosition {
  if (
    typeof value === 'string' &&
    ALLOWED_FEATURE_POSITIONS.includes(value as FeaturePosition)
  ) {
    return value as FeaturePosition;
  }
  return DEFAULT_FEATURE_SECTION_CONFIG.position;
}

export function sanitizeSlug(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_FEATURE_SECTION_CONFIG.linkSlug;
  const cleaned = value.trim().replace(/^\/+|\/+$/g, '');
  return cleaned || DEFAULT_FEATURE_SECTION_CONFIG.linkSlug;
}

export function sanitizeNewsIds(raw: unknown): string[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        list = parsed;
      }
    } catch {
      list = raw.split(',').map((s) => s.trim());
    }
  }

  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    if (typeof item === 'string') {
      const id = item.trim();
      if (id && !seen.has(id)) {
        seen.add(id);
        out.push(id);
        if (out.length >= 5) break;
      }
    }
  }
  return out;
}

export interface FeatureSectionDbRecord {
  id: string;
  title?: string | null;
  bannerSubtitle?: string | null;
  isActive?: boolean | null;
  newsIds?: string | null;
}

export function parseFeatureSectionRecord(
  record?: FeatureSectionDbRecord | null
): FeatureSectionConfig {
  if (!record) {
    return { ...DEFAULT_FEATURE_SECTION_CONFIG, newsIds: [] };
  }

  let settings: Record<string, unknown> = {};
  if (record.bannerSubtitle && typeof record.bannerSubtitle === 'string') {
    try {
      const parsed = JSON.parse(record.bannerSubtitle);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        settings = parsed as Record<string, unknown>;
      }
    } catch {
      settings = { subtitle: record.bannerSubtitle };
    }
  }

  return {
    title:
      typeof record.title === 'string' && record.title.trim()
        ? record.title.trim()
        : DEFAULT_FEATURE_SECTION_CONFIG.title,
    subtitle: typeof settings.subtitle === 'string' ? settings.subtitle.trim() : '',
    isActive:
      typeof record.isActive === 'boolean'
        ? record.isActive
        : DEFAULT_FEATURE_SECTION_CONFIG.isActive,
    position: sanitizePosition(settings.position),
    headerBgColor: sanitizeHexColor(
      settings.headerBgColor,
      DEFAULT_FEATURE_SECTION_CONFIG.headerBgColor
    ),
    headerTextColor: sanitizeHexColor(
      settings.headerTextColor,
      DEFAULT_FEATURE_SECTION_CONFIG.headerTextColor
    ),
    headerFontSize: sanitizeFontSize(
      settings.headerFontSize,
      DEFAULT_FEATURE_SECTION_CONFIG.headerFontSize
    ),
    headerTextAlign: sanitizeTextAlign(settings.headerTextAlign),
    sectionBgColor: sanitizeHexColor(
      settings.sectionBgColor,
      DEFAULT_FEATURE_SECTION_CONFIG.sectionBgColor
    ),
    linkSlug: sanitizeSlug(settings.linkSlug),
    autoFillFromCategory:
      typeof settings.autoFillFromCategory === 'boolean'
        ? settings.autoFillFromCategory
        : DEFAULT_FEATURE_SECTION_CONFIG.autoFillFromCategory,
    showLeadExcerpt:
      typeof settings.showLeadExcerpt === 'boolean'
        ? settings.showLeadExcerpt
        : DEFAULT_FEATURE_SECTION_CONFIG.showLeadExcerpt,
    newsIds: sanitizeNewsIds(record.newsIds),
  };
}

export function serializeFeatureSettings(config: FeatureSectionConfig): string {
  return JSON.stringify({
    subtitle: config.subtitle,
    position: config.position,
    headerBgColor: config.headerBgColor,
    headerTextColor: config.headerTextColor,
    headerFontSize: sanitizeFontSize(config.headerFontSize),
    headerTextAlign: sanitizeTextAlign(config.headerTextAlign),
    sectionBgColor: config.sectionBgColor,
    linkSlug: config.linkSlug,
    autoFillFromCategory: config.autoFillFromCategory,
    showLeadExcerpt: config.showLeadExcerpt,
  });
}
