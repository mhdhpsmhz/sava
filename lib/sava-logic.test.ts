import { test } from "vitest";
import assert from "node:assert/strict";
import {
  canCreateTagFromQuery,
  computeAnalyticsData,
  detectLinkType,
  extractDomain,
  extractYouTubeId,
  filterAndSortCategories,
  filterAndSortLinks,
  filterTags,
  formatSerialNumber,
  getContrastColor,
  isValidHttpUrl,
  normalizeUrl,
} from "./sava-logic";
import { loginSchema, registerSchema, resetPasswordSchema } from "./schemas";
import type { Category, SavedLink, Tag } from "./types";

test("URL normalization and validation", () => {
  assert.equal(
    normalizeUrl("example.com/article"),
    "https://example.com/article",
  );
  assert.equal(
    normalizeUrl("https://youtu.be/dQw4w9WgXcQ"),
    "https://youtu.be/dQw4w9WgXcQ",
  );
  assert.equal(isValidHttpUrl("https://example.com"), true);
  assert.equal(isValidHttpUrl("ftp://example.com"), false);
  assert.equal(isValidHttpUrl("not-a-url"), false);
});

test("YouTube ID and link type detection", () => {
  assert.equal(
    extractYouTubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    "dQw4w9WgXcQ",
  );
  assert.equal(
    extractYouTubeId("https://youtu.be/dQw4w9WgXcQ?t=10"),
    "dQw4w9WgXcQ",
  );
  assert.equal(
    extractYouTubeId("https://youtube.com/shorts/abcDEF12345"),
    "abcDEF12345",
  );
  assert.equal(extractYouTubeId("https://developer.mozilla.org/en-US/"), null);
  assert.equal(detectLinkType("https://youtu.be/dQw4w9WgXcQ"), "youtube");
  assert.equal(detectLinkType("https://developer.mozilla.org/"), "web");
  assert.equal(
    extractDomain("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
    "youtube.com",
  );
});

test("Serial formatting and contrast calculation", () => {
  assert.equal(formatSerialNumber(1), "SV-0001");
  assert.equal(formatSerialNumber(42), "SV-0042");
  assert.equal(getContrastColor("#FDFBF7"), "#1C1B18");
  assert.equal(getContrastColor("#1C1B18"), "#FDFBF7");
  assert.equal(getContrastColor("#C83E2B"), "#FDFBF7");
});

test("Filtering and sorting links, categories, and tags", () => {
  const categories: Category[] = [
    {
      id: "c1",
      name: "Desain",
      icon: "lucide:palette",
      color: "#E8DFCE",
      createdAt: "2026-01-01T00:00:00Z",
    },
    {
      id: "c2",
      name: "Teknologi",
      icon: "lucide:cpu",
      color: "#2C5248",
      createdAt: "2026-01-02T00:00:00Z",
    },
  ];
  const tags: Tag[] = [
    {
      id: "t1",
      name: "UI",
      color: "#D95338",
      createdAt: "2026-01-01T00:00:00Z",
    },
    {
      id: "t2",
      name: "React",
      color: "#2C5248",
      createdAt: "2026-01-02T00:00:00Z",
    },
  ];
  const links: SavedLink[] = [
    {
      id: "l1",
      serialNumber: "SV-0001",
      url: "https://react.dev",
      title: "Beta Docs",
      type: "web",
      domain: "react.dev",
      faviconUrl: "",
      previewImageUrl: "",
      categoryId: "c2",
      tagIds: ["t2"],
      createdAt: "2026-01-01T10:00:00Z",
      updatedAt: "2026-01-01T10:00:00Z",
    },
    {
      id: "l2",
      serialNumber: "SV-0002",
      url: "https://youtu.be/dQw4w9WgXcQ",
      title: "Alpha Video",
      type: "youtube",
      domain: "youtube.com",
      faviconUrl: "",
      previewImageUrl: "",
      categoryId: "c1",
      tagIds: ["t1"],
      createdAt: "2026-01-03T10:00:00Z",
      updatedAt: "2026-01-03T10:00:00Z",
    },
  ];

  const ytOnly = filterAndSortLinks(links, categories, tags, {
    query: "",
    type: "youtube",
    categoryId: "all",
    tagId: "all",
    sort: "newest",
  });
  assert.equal(ytOnly.length, 1);
  assert.equal(ytOnly[0].id, "l2");

  const sortedByTitle = filterAndSortLinks(links, categories, tags, {
    query: "",
    type: "all",
    categoryId: "all",
    tagId: "all",
    sort: "title-asc",
  });
  assert.equal(sortedByTitle[0].title, "Alpha Video");

  const catsByName = filterAndSortCategories(categories, links, {
    query: "tek",
    sort: "newest",
  });
  assert.equal(catsByName.length, 1);
  assert.equal(catsByName[0].id, "c2");

  assert.equal(filterTags(tags, "ui").length, 1);
  assert.equal(canCreateTagFromQuery(tags, "ui"), false);
  assert.equal(canCreateTagFromQuery(tags, "Next.js"), true);

  const analytics = computeAnalyticsData(links, categories, tags);
  assert.equal(analytics.totalLinks, 2);
  assert.equal(analytics.webCount, 1);
  assert.equal(analytics.youtubeCount, 1);
  assert.equal(analytics.timeline.length, 2);

  const organizationAnalytics = computeAnalyticsData(
    [
      ...links,
      {
        ...links[0],
        id: "l3",
        serialNumber: "SV-0003",
        url: "https://www.react.dev/learn",
        categoryId: null,
        tagIds: [],
      },
    ],
    categories,
    tags,
  );
  assert.deepEqual(organizationAnalytics.topDomains, [
    { name: "react.dev", count: 2 },
    { name: "youtube.com", count: 1 },
  ]);
  assert.equal(organizationAnalytics.linksWithoutCategory, 1);
  assert.equal(organizationAnalytics.linksWithoutTags, 1);
  assert.equal(organizationAnalytics.linksNeedingOrganization, 1);
});

test("Auth validation schemas", () => {
  assert.equal(
    loginSchema.safeParse({ email: "user@example.com", password: "secret123" })
      .success,
    true,
  );
  assert.equal(
    loginSchema.safeParse({ email: "bad-email", password: "123" }).success,
    false,
  );

  assert.equal(
    registerSchema.safeParse({
      fullName: "Budi",
      email: "budi@example.com",
      password: "password1",
      confirmPassword: "password1",
    }).success,
    true,
  );
  assert.equal(
    registerSchema.safeParse({
      fullName: "Budi",
      email: "budi@example.com",
      password: "password1",
      confirmPassword: "mismatch",
    }).success,
    false,
  );

  assert.equal(
    resetPasswordSchema.safeParse({
      password: "newpass1",
      confirmPassword: "newpass1",
    }).success,
    true,
  );
});
