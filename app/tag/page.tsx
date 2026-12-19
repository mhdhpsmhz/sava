"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { CornerDownLeft, Hash, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  canCreateTagFromQuery,
  filterTags,
  getContrastColor,
} from "@/lib/sava-logic";
import {
  useLinksQuery,
  useSavaMutations,
  useTagsQuery,
} from "@/hooks/use-sava-queries";
import { useSavaStore } from "@/store/sava-store";
import type { Tag } from "@/lib/types";

const TAG_SWATCHES = [
  "#EAE3D5",
  "#E7C6B9",
  "#CFE0D8",
  "#D3DCE8",
  "#EAD9B7",
  "#2C5248",
  "#C83E2B",
  "#2D4363",
  "#1C1B18",
];

export default function TagPage() {
  const { data: tags = [] } = useTagsQuery();
  const { data: links = [] } = useLinksQuery();
  const { addTagMutation, deleteTagMutation } = useSavaMutations();
  const confirmBeforeDelete = useSavaStore(
    (s) => s.settings.confirmBeforeDelete,
  );

  const [query, setQuery] = useState("");
  const [selectedColor, setSelectedColor] = useState("#EAE3D5");
  const [deletingTag, setDeletingTag] = useState<Tag | null>(null);

  const tagUsageMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const link of links) {
      for (const tid of link.tagIds) {
        map.set(tid, (map.get(tid) ?? 0) + 1);
      }
    }
    return map;
  }, [links]);

  const visibleTags = useMemo(() => filterTags(tags, query), [tags, query]);
  const canCreate = useMemo(
    () => canCreateTagFromQuery(tags, query),
    [tags, query],
  );

  const handleKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (!canCreate) {
      if (query.trim()) {
        toast.info("Tag sudah ada");
      }
      return;
    }
    await addTagMutation.mutateAsync({
      name: query.trim(),
      color: selectedColor,
    });
    toast.success(`Tag "${query.trim()}" dibuat`);
    setQuery("");
  };

  const handleDeleteRequest = (tag: Tag) => {
    if (!confirmBeforeDelete) {
      void deleteTagMutation.mutateAsync(tag.id);
      toast.success("Tag dihapus");
      return;
    }
    setDeletingTag(tag);
  };

  const confirmDelete = async () => {
    if (!deletingTag) return;
    await deleteTagMutation.mutateAsync(deletingTag.id);
    toast.success("Tag dihapus");
    setDeletingTag(null);
  };

  return (
    <div className="space-y-7">
      <div className="flex items-baseline gap-3">
        <h1 className="font-sans text-2xl sm:text-3xl font-bold text-[#1C1B18] tracking-tight">
          Tag
        </h1>
        <span className="font-mono text-xs text-[#686258] tabular-nums">
          {visibleTags.length} tag
        </span>
      </div>

      {/* Unified Search + Enter-to-Create Input with Custom Color */}
      <div className="ticket-surface rounded-lg border border-[#DCD4C4] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#686258] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => void handleKeyDown(e)}
              placeholder="Cari tag atau ketik nama baru lalu tekan Enter..."
              aria-label="Cari atau tambah tag baru"
              className={
                canCreate
                  ? "pl-9 pr-20 bg-[#F4EFE4]/60 border-[#D6CEBE] text-[#1C1B18]"
                  : "pl-9 pr-3 bg-[#F4EFE4]/60 border-[#D6CEBE] text-[#1C1B18]"
              }
            />
            {canCreate && (
              <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 font-mono text-[11px] text-[#686258]">
                <CornerDownLeft className="h-3 w-3" />
                Enter
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              type="color"
              aria-label="Warna kustom tag"
              value={selectedColor}
              onChange={(e) => setSelectedColor(e.target.value)}
              className="h-9 w-10 cursor-pointer rounded-sm border border-[#D6CEBE] bg-transparent p-0.5 shrink-0"
            />
            <div className="flex items-center gap-1.5 flex-wrap">
              {TAG_SWATCHES.map((swatch) => {
                const active =
                  selectedColor.toLowerCase() === swatch.toLowerCase();
                return (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Pilih warna tag ${swatch}`}
                    onClick={() => setSelectedColor(swatch)}
                    style={{ backgroundColor: swatch }}
                    className={
                      active
                        ? "h-5 w-5 rounded-sm ring-2 ring-[#1C1B18] ring-offset-1 ring-offset-[#FDFBF7]"
                        : "h-5 w-5 rounded-sm border border-black/15"
                    }
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Flowing Width-Fitting Tag Labels with Hover X Delete */}
      {visibleTags.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2.5">
          {visibleTags.map((tag) => {
            const ink = getContrastColor(tag.color);
            const count = tagUsageMap.get(tag.id) ?? 0;

            return (
              <div
                key={tag.id}
                data-testid="tag-chip"
                style={
                  {
                    backgroundColor: tag.color,
                    color: ink,
                    "--ticket-tag-notch-x": `calc(100% - ${21 + String(count).length * 6.6 + 25}px)`,
                  } as CSSProperties
                }
                className="ticket-tag-chip group isolate relative inline-flex w-fit items-center rounded-sm border border-black/12 shadow-2xs transition-transform duration-150 hover:-translate-y-0.5"
              >
                <Link
                  href={`/tag/${tag.id}`}
                  className="relative inline-flex items-stretch rounded-sm text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1B18]"
                >
                  <span className="inline-flex items-center py-1.5 pl-3 pr-2.5">
                    {tag.name}
                  </span>
                  <span className="relative inline-flex items-center border-l border-dotted border-current/40 px-2.5 py-1.5 font-mono text-[11px] opacity-75 tabular-nums">
                    {count}
                  </span>
                </Link>

                <button
                  type="button"
                  aria-label={`Hapus tag ${tag.name}`}
                  onClick={() => handleDeleteRequest(tag)}
                  className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity pr-2 pl-0.5 py-1.5 flex items-center justify-center hover:scale-110"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <span aria-hidden="true" className="ticket-tag-notch-top" />
                <span aria-hidden="true" className="ticket-tag-notch-bottom" />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="ticket-surface rounded-lg border border-dashed border-[#D6CEBE] py-14 px-6 text-center flex flex-col items-center justify-center gap-3">
          <div className="h-11 w-11 rounded-full border border-[#DCD4C4] bg-[#F4EFE4] flex items-center justify-center">
            <Hash className="h-5 w-5 text-[#686258]" />
          </div>
          <p className="text-sm font-medium text-[#1C1B18]">
            {tags.length === 0 ? "Belum ada tag" : "Tidak ada tag yang cocok"}
          </p>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingTag)}
        onOpenChange={(val) => {
          if (!val) setDeletingTag(null);
        }}
        title="Hapus Tag"
        description={`Tag "${deletingTag?.name ?? ""}" akan dihapus dari semua tautan terkait.`}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
