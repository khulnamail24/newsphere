export interface SiteCategoryItem {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  order?: number;
  _count?: {
    news?: number;
  };
  subCategories?: SiteCategoryItem[];
}

interface SiteCategorySlot {
  label: string;
  slugs: string[];
  names: string[];
  keepKhulnaDistricts?: boolean;
}

const KHULNA_DISTRICTS: Array<{ label: string; slugs: string[]; names: string[] }> = [
  { label: 'খুলনা', slugs: ['khulna', 'খুলনা'], names: ['খুলনা'] },
  { label: 'কুষ্টিয়া', slugs: ['kushtia', 'kustia', 'কুষ্টিয়া', 'কুষ্টিয়া'], names: ['কুষ্টিয়া', 'কুষ্টিয়া'] },
  { label: 'চুয়াডাঙ্গা', slugs: ['chuadanga', 'চুয়াডাঙ্গা', 'চুয়াডাঙ্গা'], names: ['চুয়াডাঙ্গা', 'চুয়াডাঙ্গা'] },
  { label: 'ঝিনাইদহ', slugs: ['jhenaidah', 'ঝিনাইদহ'], names: ['ঝিনাইদহ'] },
  { label: 'নড়াইল', slugs: ['narail', 'নড়াইল', 'নড়াইল'], names: ['নড়াইল', 'নড়াইল'] },
  { label: 'বাগেরহাট', slugs: ['bagerhat', 'বাগেরহাট'], names: ['বাগেরহাট'] },
  { label: 'মাগুরা', slugs: ['magura', 'মাগুরা'], names: ['মাগুরা'] },
  { label: 'মেহেরপুর', slugs: ['meherpur', 'মেহেরপুর'], names: ['মেহেরপুর'] },
  { label: 'যশোর', slugs: ['jessore', 'jessore-news', 'যশোর', 'যশোর'], names: ['যশোর', 'যশোর'] },
  { label: 'সাতক্ষীরা', slugs: ['satkhira', 'সাতক্ষীরা'], names: ['সাতক্ষীরা'] },
];

export const ACTIVE_SITE_CATEGORY_SLOTS: SiteCategorySlot[] = [
  {
    label: 'টপ নিউজ',
    slugs: ['top-news', 'top_news', 'topnews', 'টপ-নিউজ'],
    names: ['টপ নিউজ'],
  },
  {
    label: 'ফিচার',
    slugs: ['feature', 'features', 'ফিচার'],
    names: ['ফিচার'],
  },
  {
    label: 'বাংলাদেশ',
    slugs: ['bangladesh', 'national', 'বাংলাদেশ'],
    names: ['বাংলাদেশ'],
  },
  {
    label: 'খুলনাঞ্চল',
    slugs: ['khulnanchal', 'খুলনাঞ্চল'],
    names: ['খুলনাঞ্চল'],
    keepKhulnaDistricts: true,
  },
  {
    label: 'মতামত',
    slugs: ['motamot', 'muktobhabna', 'mukto-bhabna', 'opinion', 'মতামত'],
    names: ['মতামত'],
  },
  {
    label: 'আন্তর্জাতিক',
    slugs: ['international', 'antorjatik', 'antarjatik', 'আন্তর্জাতিক'],
    names: ['আন্তর্জাতিক'],
  },
  {
    label: 'অর্থনীতি',
    slugs: ['economy', 'economic', 'orthoniti', 'অর্থনীতি'],
    names: ['অর্থনীতি'],
  },
  {
    label: 'শিক্ষা',
    slugs: ['education', 'shikkha', 'শিক্ষা'],
    names: ['শিক্ষা'],
  },
  {
    label: 'খেলা',
    slugs: ['sports', 'khela', 'খেলা'],
    names: ['খেলা'],
  },
  {
    label: 'বিনোদন',
    slugs: ['entertainment', 'binodon', 'বিনোদন'],
    names: ['বিনোদন'],
  },
  {
    label: 'রাজনীতি',
    slugs: ['politics', 'rajniti', 'রাজনীতি'],
    names: ['রাজনীতি'],
  },
  {
    label: 'সাহিত্য',
    slugs: ['literature', 'sahitto', 'sahitya', 'সাহিত্য'],
    names: ['সাহিত্য'],
  },
];

function matchesSlot(cat: SiteCategoryItem, slugs: string[], names: string[]): boolean {
  const s = String(cat.slug || '').trim().toLowerCase();
  const n = String(cat.name || '').trim().toLowerCase();
  return (
    slugs.some((x) => x.toLowerCase() === s) ||
    names.some((x) => x.toLowerCase() === n)
  );
}

function pickBestRecord(group: SiteCategoryItem[], preserveId?: string): SiteCategoryItem {
  if (preserveId) {
    const exact = group.find((c) => c.id === preserveId);
    if (exact) return exact;
  }
  return [...group].sort((a, b) => {
    const newsDiff = (b._count?.news || 0) - (a._count?.news || 0);
    if (newsDiff !== 0) return newsDiff;
    const subDiff = (b.subCategories?.length || 0) - (a.subCategories?.length || 0);
    if (subDiff !== 0) return subDiff;
    return (a.order ?? 0) - (b.order ?? 0);
  })[0];
}

/**
 * Returns ONLY the 12 active NEWSphere website categories in exact navbar/homepage order
 * (with খুলনাঞ্চল's 10 district subcategories), hiding unused legacy database categories.
 */
export function filterSiteCategories(
  rawCategories: SiteCategoryItem[],
  options?: { preserveId?: string; extraIds?: string[] }
): SiteCategoryItem[] {
  const preserveId = options?.preserveId || '';
  const extraIdSet = new Set(options?.extraIds || []);
  const result: SiteCategoryItem[] = [];
  const usedIds = new Set<string>();

  for (const slot of ACTIVE_SITE_CATEGORY_SLOTS) {
    const matching = rawCategories.filter((c) =>
      matchesSlot(c, slot.slugs, slot.names)
    );
    if (matching.length === 0) continue;

    const best = pickBestRecord(matching, preserveId);
    usedIds.add(best.id);

    const subCategories: SiteCategoryItem[] = [];
    if (slot.keepKhulnaDistricts) {
      const candidateSubs: SiteCategoryItem[] = [];
      for (const m of matching) {
        for (const sub of m.subCategories || []) {
          candidateSubs.push(sub);
        }
      }
      for (const dist of KHULNA_DISTRICTS) {
        const distMatches = candidateSubs.filter((s) =>
          matchesSlot(s, dist.slugs, dist.names)
        );
        if (distMatches.length > 0) {
          const picked = pickBestRecord(distMatches, preserveId);
          subCategories.push({ ...picked, name: dist.label });
          usedIds.add(picked.id);
        }
      }
    }

    result.push({
      ...best,
      name: slot.label,
      subCategories,
    });
  }

  // Safety net: preserve an older post's saved category if it falls outside the 12 active slots
  if (preserveId && !usedIds.has(preserveId)) {
    for (const c of rawCategories) {
      if (c.id === preserveId) {
        result.push({ ...c, subCategories: [] });
        usedIds.add(c.id);
        break;
      }
      const subMatch = (c.subCategories || []).find((s) => s.id === preserveId);
      if (subMatch) {
        result.push({ ...subMatch, subCategories: [] });
        usedIds.add(subMatch.id);
        break;
      }
    }
  }

  // Include any brand-new category just created by the user in this session
  if (extraIdSet.size > 0) {
    for (const c of rawCategories) {
      if (extraIdSet.has(c.id) && !usedIds.has(c.id)) {
        result.push(c);
        usedIds.add(c.id);
      }
    }
  }

  return result;
}
