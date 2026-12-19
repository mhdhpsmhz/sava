import { NextRequest, NextResponse } from "next/server";

const CURATED_ICONIFY_ICONS = [
  "lucide:bookmark",
  "lucide:folder",
  "lucide:book-open",
  "lucide:code-2",
  "lucide:palette",
  "lucide:film",
  "lucide:music",
  "lucide:newspaper",
  "lucide:cpu",
  "lucide:globe",
  "lucide:lightbulb",
  "lucide:camera",
  "lucide:graduation-cap",
  "lucide:briefcase",
  "lucide:shopping-bag",
  "lucide:gamepad-2",
  "lucide:utensils",
  "lucide:plane",
  "lucide:heart",
  "lucide:star",
  "lucide:compass",
  "lucide:layers",
  "lucide:archive",
  "lucide:terminal",
  "mdi:youtube",
  "mdi:web",
  "mdi:notebook-outline",
  "mdi:flask-outline",
  "ph:article-bold",
  "ph:video-camera-bold",
  "ph:pen-nib-bold",
  "ph:headphones-bold",
  "tabler:brand-figma",
  "tabler:books",
  "tabler:rocket",
  "tabler:sparkles",
];

const ICONIFY_PREFIXES = ["lucide", "tabler", "ph", "mdi"] as const;

export async function GET(req: NextRequest) {
  const query = (req.nextUrl.searchParams.get("q") ?? "").trim();
  const requestedPrefixes = (req.nextUrl.searchParams.get("prefixes") ?? "")
    .split(",")
    .map((prefix) => prefix.trim())
    .filter((prefix): prefix is (typeof ICONIFY_PREFIXES)[number] =>
      ICONIFY_PREFIXES.includes(prefix as (typeof ICONIFY_PREFIXES)[number]),
    );
  const prefixes =
    requestedPrefixes.length > 0 ? requestedPrefixes : [...ICONIFY_PREFIXES];
  const curatedForPrefixes = CURATED_ICONIFY_ICONS.filter((icon) =>
    prefixes.some((prefix) => icon.startsWith(`${prefix}:`)),
  );

  if (!query) {
    return NextResponse.json({ icons: curatedForPrefixes });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(
        `https://api.iconify.design/search?query=${encodeURIComponent(query)}&prefixes=${prefixes.join(",")}&limit=48`,
        { signal: controller.signal },
      );

      if (res.ok) {
        const data = (await res.json()) as { icons?: string[] };
        if (Array.isArray(data.icons) && data.icons.length > 0) {
          return NextResponse.json({ icons: data.icons });
        }
      }
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    // Fallback to local filter on curated list
  }

  const lower = query.toLowerCase();
  const filtered = curatedForPrefixes.filter((icon) =>
    icon.toLowerCase().includes(lower),
  );
  return NextResponse.json({ icons: filtered });
}
