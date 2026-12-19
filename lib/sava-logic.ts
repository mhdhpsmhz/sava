import type {
  Category,
  CategoryFilterState,
  LinkFilterState,
  LinkType,
  SavedLink,
  Tag,
} from "./types";

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    return Boolean(parsed.hostname && parsed.hostname.includes("."));
  } catch {
    return false;
  }
}

export function extractYouTubeId(rawUrl: string): string | null {
  try {
    const parsed = new URL(normalizeUrl(rawUrl));
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com"
    ) {
      if (parsed.pathname === "/watch") {
        const v = parsed.searchParams.get("v");
        return v && /^[a-zA-Z0-9_-]{6,15}$/.test(v) ? v : null;
      }
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (
        parts.length >= 2 &&
        ["shorts", "embed", "live", "v"].includes(parts[0])
      ) {
        const id = parts[1];
        return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function detectLinkType(rawUrl: string): LinkType {
  return extractYouTubeId(rawUrl) ? "youtube" : "web";
}

export function extractDomain(rawUrl: string): string {
  try {
    const parsed = new URL(normalizeUrl(rawUrl));
    return parsed.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return rawUrl;
  }
}

export function getFaviconUrl(rawUrl: string): string {
  const domain = extractDomain(rawUrl);
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function formatSerialNumber(sequenceNumber: number): string {
  const safeNum = Math.max(1, Math.floor(sequenceNumber));
  return `SV-${String(safeNum).padStart(4, "0")}`;
}

export function getNextSerialNumber(links: SavedLink[]): string {
  let maxSeq = 0;
  for (const link of links) {
    const match = link.serialNumber.match(/(\d+)$/);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (n > maxSeq) maxSeq = n;
    }
  }
  return formatSerialNumber(Math.max(maxSeq + 1, links.length + 1));
}

export function getContrastColor(hexColor: string): "#1C1B18" | "#FDFBF7" {
  const clean = hexColor.replace("#", "");
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return "#1C1B18";
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const luminance =
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.42 ? "#1C1B18" : "#FDFBF7";
}

export function filterAndSortLinks(
  links: SavedLink[],
  categories: Category[],
  tags: Tag[],
  filter: LinkFilterState,
): SavedLink[] {
  const q = filter.query.trim().toLowerCase();
  const catMap = new Map(categories.map((c) => [c.id, c.name.toLowerCase()]));
  const tagMap = new Map(tags.map((t) => [t.id, t.name.toLowerCase()]));

  const filtered = links.filter((link) => {
    if (filter.type !== "all" && link.type !== filter.type) return false;
    if (filter.categoryId !== "all" && link.categoryId !== filter.categoryId)
      return false;
    if (filter.tagId !== "all" && !link.tagIds.includes(filter.tagId))
      return false;

    if (q) {
      const catName = link.categoryId
        ? (catMap.get(link.categoryId) ?? "")
        : "";
      const linkTagNames = link.tagIds
        .map((id) => tagMap.get(id) ?? "")
        .join(" ");
      const haystack =
        `${link.title} ${link.url} ${link.domain} ${link.serialNumber} ${catName} ${linkTagNames}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filter.sort) {
      case "oldest":
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      case "title-asc":
        return a.title.localeCompare(b.title, "id");
      case "title-desc":
        return b.title.localeCompare(a.title, "id");
      case "newest":
      default:
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    }
  });
}

export function filterAndSortCategories(
  categories: Category[],
  links: SavedLink[],
  filter: CategoryFilterState,
): Category[] {
  const q = filter.query.trim().toLowerCase();
  const countMap = new Map<string, number>();
  for (const link of links) {
    if (link.categoryId) {
      countMap.set(link.categoryId, (countMap.get(link.categoryId) ?? 0) + 1);
    }
  }

  const filtered = categories.filter((cat) => {
    if (!q) return true;
    return cat.name.toLowerCase().includes(q);
  });

  return [...filtered].sort((a, b) => {
    switch (filter.sort) {
      case "oldest":
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      case "name-asc":
        return a.name.localeCompare(b.name, "id");
      case "name-desc":
        return b.name.localeCompare(a.name, "id");
      case "most-links":
        return (countMap.get(b.id) ?? 0) - (countMap.get(a.id) ?? 0);
      case "newest":
      default:
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
    }
  });
}

export function filterTags(tags: Tag[], query: string): Tag[] {
  const q = query.trim().toLowerCase();
  if (!q) return tags;
  return tags.filter((tag) => tag.name.toLowerCase().includes(q));
}

export function canCreateTagFromQuery(tags: Tag[], query: string): boolean {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length > 40) return false;
  const lower = trimmed.toLowerCase();
  return !tags.some((t) => t.name.trim().toLowerCase() === lower);
}

export interface AnalyticsSummary {
  totalLinks: number;
  webCount: number;
  youtubeCount: number;
  totalCategories: number;
  totalTags: number;
  typeDistribution: Array<{ name: string; value: number; fill: string }>;
  categoryBreakdown: Array<{ name: string; count: number; fill: string }>;
  topTags: Array<{ name: string; count: number; fill: string }>;
  topDomains: Array<{ name: string; count: number }>;
  linksWithoutCategory: number;
  linksWithoutTags: number;
  linksNeedingOrganization: number;
  timeline: Array<{
    date: string;
    label: string;
    web: number;
    youtube: number;
    total: number;
  }>;
}

export function computeAnalyticsData(
  links: SavedLink[],
  categories: Category[],
  tags: Tag[],
): AnalyticsSummary {
  let webCount = 0;
  let youtubeCount = 0;
  const categoryCounts = new Map<string, number>();
  const tagCounts = new Map<string, number>();
  const domainCounts = new Map<string, number>();
  const dayCounts = new Map<string, { web: number; youtube: number }>();

  for (const link of links) {
    if (link.type === "youtube") youtubeCount += 1;
    else webCount += 1;

    if (link.categoryId) {
      categoryCounts.set(
        link.categoryId,
        (categoryCounts.get(link.categoryId) ?? 0) + 1,
      );
    }

    for (const tagId of link.tagIds) {
      tagCounts.set(tagId, (tagCounts.get(tagId) ?? 0) + 1);
    }

    const domain =
      link.domain
        .trim()
        .replace(/^www\./i, "")
        .toLowerCase() || extractDomain(link.url);
    if (domain) domainCounts.set(domain, (domainCounts.get(domain) ?? 0) + 1);

    const dayKey = link.createdAt.slice(0, 10);
    const current = dayCounts.get(dayKey) ?? { web: 0, youtube: 0 };
    if (link.type === "youtube") current.youtube += 1;
    else current.web += 1;
    dayCounts.set(dayKey, current);
  }

  const uncategorizedCount = links.filter((l) => !l.categoryId).length;
  const categoryBreakdown = categories
    .map((c) => ({
      name: c.name,
      count: categoryCounts.get(c.id) ?? 0,
      fill: c.color,
    }))
    .sort((a, b) => b.count - a.count);

  if (uncategorizedCount > 0) {
    categoryBreakdown.push({
      name: "Tanpa Kategori",
      count: uncategorizedCount,
      fill: "#A8A095",
    });
  }

  const topTags = tags
    .map((t) => ({
      name: t.name,
      count: tagCounts.get(t.id) ?? 0,
      fill: t.color,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const topDomains = Array.from(domainCounts, ([name, count]) => ({
    name,
    count,
  }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 10);

  const linksWithoutCategory = links.filter((link) => !link.categoryId).length;
  const linksWithoutTags = links.filter(
    (link) => link.tagIds.length === 0,
  ).length;
  const linksNeedingOrganization = links.filter(
    (link) => !link.categoryId || link.tagIds.length === 0,
  ).length;

  const sortedDays = Array.from(dayCounts.entries()).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  const timeline = sortedDays.map(([date, counts]) => {
    const parsed = new Date(`${date}T00:00:00`);
    const label = Number.isNaN(parsed.getTime())
      ? date
      : parsed.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
    return {
      date,
      label,
      web: counts.web,
      youtube: counts.youtube,
      total: counts.web + counts.youtube,
    };
  });

  return {
    totalLinks: links.length,
    webCount,
    youtubeCount,
    totalCategories: categories.length,
    totalTags: tags.length,
    typeDistribution: [
      { name: "Artikel Web", value: webCount, fill: "#2C5248" },
      { name: "YouTube", value: youtubeCount, fill: "#C83E2B" },
    ],
    categoryBreakdown,
    topTags,
    topDomains,
    linksWithoutCategory,
    linksWithoutTags,
    linksNeedingOrganization,
    timeline,
  };
}
