import { NextRequest, NextResponse } from "next/server";
import {
  detectLinkType,
  extractDomain,
  extractYouTubeId,
  getFaviconUrl,
  getYouTubeThumbnailUrl,
  isValidHttpUrl,
  normalizeUrl,
} from "@/lib/sava-logic";
import type { LinkMetadataResponse } from "@/lib/types";

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  if (/^(10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(lower)) {
    return true;
  }
  return false;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .trim();
}

function extractMetaTag(html: string, patterns: RegExp[]): string {
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      return decodeHtmlEntities(match[1]);
    }
  }
  return "";
}

function resolveRelativeUrl(candidate: string, baseUrl: string): string {
  if (!candidate) return "";
  try {
    return new URL(candidate, baseUrl).toString();
  } catch {
    return "";
  }
}

async function fetchLinkPreview(
  targetUrl: string,
): Promise<{ title: string; image: string } | null> {
  const apiKey = process.env.LINKPREVIEW_API_KEY?.trim();
  if (!apiKey) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const endpoint = new URL("https://api.linkpreview.net/");
    endpoint.searchParams.set("q", targetUrl);
    const response = await fetch(endpoint, {
      headers: { "X-Linkpreview-Api-Key": apiKey, Accept: "application/json" },
      signal: controller.signal,
      next: { revalidate: 3600 },
    });
    if (!response.ok) return null;

    const data = (await response.json()) as {
      title?: unknown;
      image?: unknown;
    };
    const title = typeof data.title === "string" ? data.title.trim() : "";
    const image = typeof data.image === "string" ? data.image.trim() : "";
    return { title, image: resolveRelativeUrl(image, targetUrl) };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get("url") ?? "";
  const targetUrl = normalizeUrl(rawUrl);

  if (!isValidHttpUrl(targetUrl)) {
    return NextResponse.json({ error: "URL tidak valid" }, { status: 400 });
  }

  const parsed = new URL(targetUrl);
  if (isBlockedHostname(parsed.hostname)) {
    return NextResponse.json(
      { error: "Host tidak diizinkan" },
      { status: 400 },
    );
  }

  const domain = extractDomain(targetUrl);
  const type = detectLinkType(targetUrl);
  const faviconUrl = getFaviconUrl(targetUrl);

  if (type === "youtube") {
    const videoId = extractYouTubeId(targetUrl);
    const fallbackThumb = videoId ? getYouTubeThumbnailUrl(videoId) : "";
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(targetUrl)}&format=json`,
        { signal: controller.signal, next: { revalidate: 3600 } },
      );
      clearTimeout(timeout);

      if (oembedRes.ok) {
        const data = (await oembedRes.json()) as {
          title?: string;
          thumbnail_url?: string;
        };
        const payload: LinkMetadataResponse = {
          title: data.title?.trim() || "Video YouTube",
          previewImageUrl: data.thumbnail_url || fallbackThumb,
          faviconUrl:
            "https://www.google.com/s2/favicons?domain=youtube.com&sz=64",
          type: "youtube",
          domain: "youtube.com",
        };
        return NextResponse.json(payload);
      }
    } catch {
      // Fallback gracefully below
    }

    const fallbackPayload: LinkMetadataResponse = {
      title: "Video YouTube",
      previewImageUrl: fallbackThumb,
      faviconUrl: "https://www.google.com/s2/favicons?domain=youtube.com&sz=64",
      type: "youtube",
      domain: "youtube.com",
    };
    return NextResponse.json(fallbackPayload);
  }

  // Web article metadata extraction
  let title = domain;
  let previewImageUrl = "";
  let resolvedFavicon = faviconUrl;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; SavaBot/1.0)",
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
    });
    clearTimeout(timeout);

    const contentType = response.headers.get("content-type") ?? "";
    if (response.ok && contentType.includes("text/html")) {
      const html = (await response.text()).slice(0, 120000);

      const ogTitle = extractMetaTag(html, [
        /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
        /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i,
        /<meta[^>]+name=["']twitter:title["'][^>]+content=["']([^"']+)["']/i,
      ]);

      const docTitleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const docTitle = docTitleMatch?.[1]
        ? decodeHtmlEntities(docTitleMatch[1])
        : "";
      title = ogTitle || docTitle || domain;

      const ogImage = extractMetaTag(html, [
        /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
        /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
        /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
        /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i,
      ]);
      previewImageUrl = resolveRelativeUrl(ogImage, response.url || targetUrl);

      const iconHref = extractMetaTag(html, [
        /<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)["']/i,
        /<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*icon[^"']*["']/i,
      ]);
      const customIcon = resolveRelativeUrl(
        iconHref,
        response.url || targetUrl,
      );
      if (customIcon) {
        resolvedFavicon = customIcon;
      }
    }
  } catch {
    // Graceful fallback with domain title & Google favicon
  }

  // Use LinkPreview only when the page's own metadata is incomplete.
  if (title === domain || !previewImageUrl) {
    const linkPreview = await fetchLinkPreview(targetUrl);
    if (linkPreview) {
      if (title === domain && linkPreview.title) title = linkPreview.title;
      if (!previewImageUrl && linkPreview.image)
        previewImageUrl = linkPreview.image;
    }
  }

  const result: LinkMetadataResponse = {
    title,
    previewImageUrl,
    faviconUrl: resolvedFavicon,
    type: "web",
    domain,
  };

  return NextResponse.json(result);
}
