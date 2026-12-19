"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  AppSettings,
  Category,
  LinkMetadataResponse,
  SavedLink,
  Tag,
} from "@/lib/types";
import {
  detectLinkType,
  extractDomain,
  extractYouTubeId,
  getFaviconUrl,
  getNextSerialNumber,
  getYouTubeThumbnailUrl,
  normalizeUrl,
} from "@/lib/sava-logic";
import { getSupabaseClient } from "@/lib/supabase";

export interface CreateLinkInput {
  url: string;
  title?: string;
  categoryId?: string | null;
  tagIds?: string[];
  metadata?: LinkMetadataResponse | null;
}

export interface UpdateLinkInput {
  id: string;
  url: string;
  title?: string;
  categoryId?: string | null;
  tagIds?: string[];
  metadata?: LinkMetadataResponse | null;
}

interface SavaState {
  links: SavedLink[];
  categories: Category[];
  tags: Tag[];
  settings: AppSettings;
  hasHydrated: boolean;

  setHasHydrated: (val: boolean) => void;

  // Link Actions
  addLink: (input: CreateLinkInput) => SavedLink;
  updateLink: (input: UpdateLinkInput) => SavedLink | null;
  deleteLink: (id: string) => void;

  // Category Actions
  addCategory: (input: {
    name: string;
    icon: string;
    color: string;
  }) => Category;
  updateCategory: (input: {
    id: string;
    name: string;
    icon: string;
    color: string;
  }) => Category | null;
  deleteCategory: (id: string) => void;

  // Tag Actions
  addTag: (input: { name: string; color: string }) => Tag;
  updateTag: (input: { id: string; name: string; color: string }) => Tag | null;
  deleteTag: (id: string) => void;

  // Settings & Data Actions
  updateSettings: (partial: Partial<AppSettings>) => void;
  saveProfileNameToSupabase: (userId: string, name: string) => Promise<void>;
  importArchiveData: (payload: {
    links?: SavedLink[];
    categories?: Category[];
    tags?: Tag[];
  }) => void;
  clearAllData: () => void;
  syncFromSupabase: (userId: string) => Promise<boolean>;
}

const DEFAULT_SETTINGS: AppSettings = {
  autoFetchMetadata: true,
  confirmBeforeDelete: true,
  cardDensity: "comfortable",
  profileName: "",
  profileEmail: "",
};

function generateId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

async function syncLinkToSupabase(link: SavedLink) {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase.from("sava_links").upsert({
    id: link.id,
    user_id: data.user.id,
    serial_number: link.serialNumber,
    url: link.url,
    title: link.title,
    type: link.type,
    domain: link.domain,
    favicon_url: link.faviconUrl,
    preview_image_url: link.previewImageUrl,
    category_id: link.categoryId,
    tag_ids: link.tagIds,
    created_at: link.createdAt,
    updated_at: link.updatedAt,
  });
}

async function removeLinkFromSupabase(id: string) {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase
    .from("sava_links")
    .delete()
    .eq("id", id)
    .eq("user_id", data.user.id);
}

async function syncCategoryToSupabase(category: Category) {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase.from("sava_categories").upsert({
    id: category.id,
    user_id: data.user.id,
    name: category.name,
    icon: category.icon,
    color: category.color,
    created_at: category.createdAt,
  });
}

async function removeCategoryFromSupabase(id: string) {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase
    .from("sava_categories")
    .delete()
    .eq("id", id)
    .eq("user_id", data.user.id);
}

async function syncTagToSupabase(tag: Tag) {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase.from("sava_tags").upsert({
    id: tag.id,
    user_id: data.user.id,
    name: tag.name,
    color: tag.color,
    created_at: tag.createdAt,
  });
}

async function removeTagFromSupabase(id: string) {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase
    .from("sava_tags")
    .delete()
    .eq("id", id)
    .eq("user_id", data.user.id);
}

export const useSavaStore = create<SavaState>()(
  persist(
    (set, get) => ({
      links: [],
      categories: [],
      tags: [],
      settings: DEFAULT_SETTINGS,
      hasHydrated: false,

      setHasHydrated: (val) => set({ hasHydrated: val }),

      addLink: (input) => {
        const now = new Date().toISOString();
        const normalizedUrl = normalizeUrl(input.url);
        const type = input.metadata?.type ?? detectLinkType(normalizedUrl);
        const domain = input.metadata?.domain ?? extractDomain(normalizedUrl);
        const ytId =
          type === "youtube" ? extractYouTubeId(normalizedUrl) : null;
        const previewImageUrl =
          input.metadata?.previewImageUrl ||
          (ytId ? getYouTubeThumbnailUrl(ytId) : "");
        const faviconUrl =
          input.metadata?.faviconUrl || getFaviconUrl(normalizedUrl);
        const resolvedTitle =
          input.title?.trim() ||
          input.metadata?.title?.trim() ||
          domain ||
          normalizedUrl;

        const newLink: SavedLink = {
          id: generateId(),
          serialNumber: getNextSerialNumber(get().links),
          url: normalizedUrl,
          title: resolvedTitle,
          type,
          domain,
          faviconUrl,
          previewImageUrl,
          categoryId: input.categoryId || null,
          tagIds: input.tagIds ?? [],
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({
          links: [newLink, ...state.links],
        }));

        void syncLinkToSupabase(newLink);
        return newLink;
      },

      updateLink: (input) => {
        const existing = get().links.find((l) => l.id === input.id);
        if (!existing) return null;

        const normalizedUrl = normalizeUrl(input.url);
        const urlChanged = normalizedUrl !== existing.url;
        const type = input.metadata?.type ?? detectLinkType(normalizedUrl);
        const domain = input.metadata?.domain ?? extractDomain(normalizedUrl);
        const ytId =
          type === "youtube" ? extractYouTubeId(normalizedUrl) : null;

        const previewImageUrl =
          input.metadata?.previewImageUrl ??
          (urlChanged
            ? ytId
              ? getYouTubeThumbnailUrl(ytId)
              : ""
            : existing.previewImageUrl);
        const faviconUrl =
          input.metadata?.faviconUrl ??
          (urlChanged ? getFaviconUrl(normalizedUrl) : existing.faviconUrl);

        const resolvedTitle =
          input.title?.trim() ||
          input.metadata?.title?.trim() ||
          domain ||
          normalizedUrl;

        const updated: SavedLink = {
          ...existing,
          url: normalizedUrl,
          title: resolvedTitle,
          type,
          domain,
          faviconUrl,
          previewImageUrl,
          categoryId: input.categoryId ?? null,
          tagIds: input.tagIds ?? [],
          updatedAt: new Date().toISOString(),
        };

        set((state) => ({
          links: state.links.map((l) => (l.id === input.id ? updated : l)),
        }));

        void syncLinkToSupabase(updated);
        return updated;
      },

      deleteLink: (id) => {
        set((state) => ({
          links: state.links.filter((l) => l.id !== id),
        }));
        void removeLinkFromSupabase(id);
      },

      addCategory: (input) => {
        const category: Category = {
          id: generateId(),
          name: input.name.trim(),
          icon: input.icon.trim(),
          color: input.color.trim(),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          categories: [category, ...state.categories],
        }));
        void syncCategoryToSupabase(category);
        return category;
      },

      updateCategory: (input) => {
        const existing = get().categories.find((c) => c.id === input.id);
        if (!existing) return null;
        const updated: Category = {
          ...existing,
          name: input.name.trim(),
          icon: input.icon.trim(),
          color: input.color.trim(),
        };
        set((state) => ({
          categories: state.categories.map((c) =>
            c.id === input.id ? updated : c,
          ),
        }));
        void syncCategoryToSupabase(updated);
        return updated;
      },

      deleteCategory: (id) => {
        set((state) => ({
          categories: state.categories.filter((c) => c.id !== id),
          links: state.links.map((l) =>
            l.categoryId === id ? { ...l, categoryId: null } : l,
          ),
        }));
        void removeCategoryFromSupabase(id);
      },

      addTag: (input) => {
        const tag: Tag = {
          id: generateId(),
          name: input.name.trim(),
          color: input.color.trim(),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          tags: [tag, ...state.tags],
        }));
        void syncTagToSupabase(tag);
        return tag;
      },

      updateTag: (input) => {
        const existing = get().tags.find((t) => t.id === input.id);
        if (!existing) return null;
        const updated: Tag = {
          ...existing,
          name: input.name.trim(),
          color: input.color.trim(),
        };
        set((state) => ({
          tags: state.tags.map((t) => (t.id === input.id ? updated : t)),
        }));
        void syncTagToSupabase(updated);
        return updated;
      },

      deleteTag: (id) => {
        set((state) => ({
          tags: state.tags.filter((t) => t.id !== id),
          links: state.links.map((l) => ({
            ...l,
            tagIds: l.tagIds.filter((tid) => tid !== id),
          })),
        }));
        void removeTagFromSupabase(id);
      },

      updateSettings: (partial) => {
        set((state) => ({
          settings: { ...state.settings, ...partial },
        }));
        const nextSettings = get().settings;
        const supabase = getSupabaseClient();
        if (supabase) {
          void supabase.auth.getUser().then(({ data }) => {
            if (!data.user) return;
            void supabase.from("sava_user_settings").upsert({
              user_id: data.user.id,
              auto_fetch_metadata: nextSettings.autoFetchMetadata,
              confirm_before_delete: nextSettings.confirmBeforeDelete,
              card_density: nextSettings.cardDensity,
            });
            if (
              partial.profileName !== undefined ||
              partial.profileEmail !== undefined
            ) {
              void supabase.from("profiles").upsert({
                id: data.user.id,
                full_name: nextSettings.profileName,
                email: nextSettings.profileEmail || data.user.email || "",
              });
            }
          });
        }
      },

      saveProfileNameToSupabase: async (userId, name) => {
        const supabase = getSupabaseClient();
        if (!supabase) throw new Error("Supabase belum dikonfigurasi.");

        const { data, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (!data.user || data.user.id !== userId) {
          throw new Error("Sesi akun tidak valid. Silakan masuk kembali.");
        }

        const { error: profileError } = await supabase.from("profiles").upsert({
          id: userId,
          full_name: name,
          email: data.user.email ?? get().settings.profileEmail ?? "",
        });
        if (profileError) throw profileError;

        set((state) => ({
          settings: { ...state.settings, profileName: name },
        }));

        const { error: metadataError } = await supabase.auth.updateUser({
          data: { full_name: name },
        });
        if (metadataError) {
          throw new Error(
            `Nama profil tersimpan, tetapi metadata akun gagal diperbarui: ${metadataError.message}`,
          );
        }
      },

      importArchiveData: (payload) => {
        set((state) => ({
          links: Array.isArray(payload.links) ? payload.links : state.links,
          categories: Array.isArray(payload.categories)
            ? payload.categories
            : state.categories,
          tags: Array.isArray(payload.tags) ? payload.tags : state.tags,
        }));
      },

      clearAllData: () => {
        set({
          links: [],
          categories: [],
          tags: [],
        });
      },

      syncFromSupabase: async (userId) => {
        const supabase = getSupabaseClient();
        if (!supabase) return false;
        try {
          const [linksRes, catsRes, tagsRes, profileRes, settingsRes] =
            await Promise.all([
              supabase
                .from("sava_links")
                .select("*")
                .eq("user_id", userId)
                .order("created_at", { ascending: false }),
              supabase
                .from("sava_categories")
                .select("*")
                .eq("user_id", userId)
                .order("created_at", { ascending: false }),
              supabase
                .from("sava_tags")
                .select("*")
                .eq("user_id", userId)
                .order("created_at", { ascending: false }),
              supabase
                .from("profiles")
                .select("*")
                .eq("id", userId)
                .maybeSingle(),
              supabase
                .from("sava_user_settings")
                .select("*")
                .eq("user_id", userId)
                .maybeSingle(),
            ]);

          const syncError = [
            linksRes,
            catsRes,
            tagsRes,
            profileRes,
            settingsRes,
          ].find((result) => result.error)?.error;
          if (syncError) throw syncError;

          set((state) => ({
            links:
              linksRes.data && !linksRes.error
                ? linksRes.data.map((r) => ({
                    id: String(r.id),
                    serialNumber: String(r.serial_number ?? "SV-0001"),
                    url: String(r.url),
                    title: String(r.title),
                    type: r.type === "youtube" ? "youtube" : "web",
                    domain: String(r.domain ?? ""),
                    faviconUrl: String(r.favicon_url ?? ""),
                    previewImageUrl: String(r.preview_image_url ?? ""),
                    categoryId: r.category_id ? String(r.category_id) : null,
                    tagIds: Array.isArray(r.tag_ids)
                      ? r.tag_ids.map(String)
                      : [],
                    createdAt: String(r.created_at),
                    updatedAt: String(r.updated_at ?? r.created_at),
                  }))
                : state.links,
            categories:
              catsRes.data && !catsRes.error
                ? catsRes.data.map((c) => ({
                    id: String(c.id),
                    name: String(c.name),
                    icon: String(c.icon),
                    color: String(c.color),
                    createdAt: String(c.created_at),
                  }))
                : state.categories,
            tags:
              tagsRes.data && !tagsRes.error
                ? tagsRes.data.map((t) => ({
                    id: String(t.id),
                    name: String(t.name),
                    color: String(t.color),
                    createdAt: String(t.created_at),
                  }))
                : state.tags,
            settings: {
              ...state.settings,
              ...(profileRes.data
                ? {
                    profileName: String(
                      profileRes.data.full_name ?? state.settings.profileName,
                    ),
                    profileEmail: String(
                      profileRes.data.email ?? state.settings.profileEmail,
                    ),
                  }
                : {}),
              ...(settingsRes.data
                ? {
                    autoFetchMetadata: Boolean(
                      settingsRes.data.auto_fetch_metadata,
                    ),
                    confirmBeforeDelete: Boolean(
                      settingsRes.data.confirm_before_delete,
                    ),
                    cardDensity:
                      settingsRes.data.card_density === "compact" ||
                      settingsRes.data.card_density === "balanced"
                        ? settingsRes.data.card_density
                        : "comfortable",
                  }
                : {}),
            },
          }));
          return true;
        } catch {
          // Retain local state when Supabase tables are not yet created
          return false;
        }
      },
    }),
    {
      name: "sava-archive-storage",
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
