"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useSavaStore,
  type CreateLinkInput,
  type UpdateLinkInput,
} from "@/store/sava-store";
import type { LinkMetadataResponse } from "@/lib/types";

export function useLinksQuery() {
  const links = useSavaStore((s) => s.links);
  const hasHydrated = useSavaStore((s) => s.hasHydrated);

  return useQuery({
    queryKey: [
      "sava",
      "links",
      links.length,
      links.map((l) => l.updatedAt).join(","),
    ],
    queryFn: async () => links,
    initialData: links,
    enabled: hasHydrated,
    staleTime: Infinity,
  });
}

export function useCategoriesQuery() {
  const categories = useSavaStore((s) => s.categories);
  const hasHydrated = useSavaStore((s) => s.hasHydrated);

  return useQuery({
    queryKey: [
      "sava",
      "categories",
      categories.length,
      categories.map((c) => `${c.id}:${c.name}:${c.color}:${c.icon}`).join(","),
    ],
    queryFn: async () => categories,
    initialData: categories,
    enabled: hasHydrated,
    staleTime: Infinity,
  });
}

export function useTagsQuery() {
  const tags = useSavaStore((s) => s.tags);
  const hasHydrated = useSavaStore((s) => s.hasHydrated);

  return useQuery({
    queryKey: [
      "sava",
      "tags",
      tags.length,
      tags.map((t) => `${t.id}:${t.name}:${t.color}`).join(","),
    ],
    queryFn: async () => tags,
    initialData: tags,
    enabled: hasHydrated,
    staleTime: Infinity,
  });
}

export async function fetchUrlMetadata(
  url: string,
): Promise<LinkMetadataResponse> {
  const res = await fetch(`/api/metadata?url=${encodeURIComponent(url)}`);
  if (!res.ok) {
    throw new Error("Gagal mengambil metadata tautan");
  }
  return res.json() as Promise<LinkMetadataResponse>;
}

export function useIconifySearchQuery(query: string, prefix = "") {
  return useQuery({
    queryKey: ["iconify", query.trim().toLowerCase(), prefix],
    queryFn: async () => {
      const params = new URLSearchParams({ q: query.trim() });
      if (prefix) params.set("prefixes", prefix);
      const res = await fetch(`/api/iconify?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Gagal memuat ikon");
      }
      const data = (await res.json()) as { icons: string[] };
      return data.icons;
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useSavaMutations() {
  const queryClient = useQueryClient();
  const store = useSavaStore();

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ["sava"] });
  };

  const addLinkMutation = useMutation({
    mutationFn: async (input: CreateLinkInput) => store.addLink(input),
    onSuccess: invalidateAll,
  });

  const updateLinkMutation = useMutation({
    mutationFn: async (input: UpdateLinkInput) => store.updateLink(input),
    onSuccess: invalidateAll,
  });

  const deleteLinkMutation = useMutation({
    mutationFn: async (id: string) => store.deleteLink(id),
    onSuccess: invalidateAll,
  });

  const addCategoryMutation = useMutation({
    mutationFn: async (input: { name: string; icon: string; color: string }) =>
      store.addCategory(input),
    onSuccess: invalidateAll,
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async (input: {
      id: string;
      name: string;
      icon: string;
      color: string;
    }) => store.updateCategory(input),
    onSuccess: invalidateAll,
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => store.deleteCategory(id),
    onSuccess: invalidateAll,
  });

  const addTagMutation = useMutation({
    mutationFn: async (input: { name: string; color: string }) =>
      store.addTag(input),
    onSuccess: invalidateAll,
  });

  const updateTagMutation = useMutation({
    mutationFn: async (input: { id: string; name: string; color: string }) =>
      store.updateTag(input),
    onSuccess: invalidateAll,
  });

  const deleteTagMutation = useMutation({
    mutationFn: async (id: string) => store.deleteTag(id),
    onSuccess: invalidateAll,
  });

  return {
    addLinkMutation,
    updateLinkMutation,
    deleteLinkMutation,
    addCategoryMutation,
    updateCategoryMutation,
    deleteCategoryMutation,
    addTagMutation,
    updateTagMutation,
    deleteTagMutation,
  };
}
