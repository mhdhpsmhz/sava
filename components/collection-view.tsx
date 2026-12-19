"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  ArrowUpDown,
  Bookmark,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TicketCard } from "@/components/ticket-card";
import { LinkFormDialog } from "@/components/link-form-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { filterAndSortLinks } from "@/lib/sava-logic";
import {
  useCategoriesQuery,
  useLinksQuery,
  useSavaMutations,
  useTagsQuery,
} from "@/hooks/use-sava-queries";
import { useSavaStore } from "@/store/sava-store";
import type {
  LinkFilterState,
  LinkSortOption,
  LinkTypeFilter,
  SavedLink,
} from "@/lib/types";

interface CollectionViewProps {
  title?: string;
  lockedCategoryId?: string;
  lockedTagId?: string;
  hideHeader?: boolean;
}

export function CollectionView({
  title = "Koleksi",
  lockedCategoryId,
  lockedTagId,
  hideHeader = false,
}: CollectionViewProps) {
  const { data: links = [] } = useLinksQuery();
  const { data: categories = [] } = useCategoriesQuery();
  const { data: tags = [] } = useTagsQuery();
  const { deleteLinkMutation } = useSavaMutations();
  const settings = useSavaStore((s) => s.settings);

  const [controlsOpen, setControlsOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<SavedLink | null>(null);
  const [deletingLink, setDeletingLink] = useState<SavedLink | null>(null);

  const [filter, setFilter] = useState<LinkFilterState>({
    query: "",
    type: "all",
    categoryId: lockedCategoryId ?? "all",
    tagId: lockedTagId ?? "all",
    sort: "newest",
  });

  const gridRef = useRef<HTMLDivElement>(null);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );
  const tagMap = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const visibleLinks = useMemo(
    () =>
      filterAndSortLinks(links, categories, tags, {
        ...filter,
        categoryId: lockedCategoryId ?? filter.categoryId,
        tagId: lockedTagId ?? filter.tagId,
      }),
    [links, categories, tags, filter, lockedCategoryId, lockedTagId],
  );

  useEffect(() => {
    if (!gridRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = gridRef.current.querySelectorAll(".ticket-card");
    if (cards.length === 0) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        cards,
        { opacity: 0, y: 12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.3,
          stagger: 0.04,
          ease: "power2.out",
          clearProps: "transform",
        },
      );
    }, gridRef);

    return () => ctx.revert();
  }, [visibleLinks.length]);

  const activeFilterCount =
    (filter.query.trim() ? 1 : 0) +
    (filter.type !== "all" ? 1 : 0) +
    (!lockedCategoryId && filter.categoryId !== "all" ? 1 : 0) +
    (!lockedTagId && filter.tagId !== "all" ? 1 : 0) +
    (filter.sort !== "newest" ? 1 : 0);

  const handleResetFilters = () => {
    setFilter({
      query: "",
      type: "all",
      categoryId: lockedCategoryId ?? "all",
      tagId: lockedTagId ?? "all",
      sort: "newest",
    });
  };

  const handleDeleteRequest = (link: SavedLink) => {
    if (!settings.confirmBeforeDelete) {
      void deleteLinkMutation.mutateAsync(link.id);
      toast.success("Tautan dihapus");
      return;
    }
    setDeletingLink(link);
  };

  const confirmDelete = async () => {
    if (!deletingLink) return;
    await deleteLinkMutation.mutateAsync(deletingLink.id);
    toast.success("Tautan dihapus");
    setDeletingLink(null);
  };

  return (
    <section className="space-y-5">
      {/* Header Row with Hidden Search/Filter/Sort Toggle Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!hideHeader ? (
          <div className="flex items-baseline gap-3">
            <h1 className="font-sans text-2xl sm:text-3xl font-bold text-[#1C1B18] tracking-tight">
              {title}
            </h1>
            <span className="font-mono text-xs text-[#686258] tabular-nums">
              {visibleLinks.length} tiket
            </span>
          </div>
        ) : (
          <span className="font-mono text-xs text-[#686258] tabular-nums">
            {visibleLinks.length} tiket
          </span>
        )}

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={
              controlsOpen || activeFilterCount > 0 ? "default" : "outline"
            }
            onClick={() => setControlsOpen((v) => !v)}
            aria-expanded={controlsOpen}
            aria-label="Buka pencarian, filter, dan urutkan"
            className={
              controlsOpen || activeFilterCount > 0
                ? "bg-[#1C1B18] text-[#FDFBF7] hover:bg-[#33312B] h-9 px-3.5 text-xs sm:text-sm whitespace-nowrap"
                : "border-[#D6CEBE] bg-[#FDFBF7] text-[#1C1B18] hover:bg-[#EBE5D8] h-9 px-3.5 text-xs sm:text-sm whitespace-nowrap"
            }
          >
            <Search className="h-3.5 w-3.5 mr-1.5" />
            <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5" />
            <ArrowUpDown className="h-3.5 w-3.5 mr-2" />
            <span>Cari & Filter</span>
            {activeFilterCount > 0 && (
              <span className="ml-1.5 font-mono text-[11px] opacity-85 tabular-nums">
                ({activeFilterCount})
              </span>
            )}
          </Button>

          <Button
            type="button"
            onClick={() => {
              setEditingLink(null);
              setFormOpen(true);
            }}
            className="h-9 shrink-0 whitespace-nowrap bg-[#1C1B18] px-3.5 text-xs font-medium text-[#FDFBF7] hover:bg-[#33312B] sm:px-4 sm:text-sm"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Tambah Tautan
          </Button>
        </div>
      </div>

      {/* Collapsible Advanced Search / Filter / Sort Panel */}
      {controlsOpen && (
        <div
          data-testid="collection-filter-panel"
          className="collection-filter-panel ticket-cutout-horizontal ticket-surface relative border border-[#DCD4C4]"
        >
          <span aria-hidden="true" className="ticket-corner-tl" />
          <span aria-hidden="true" className="ticket-corner-tr" />
          <span aria-hidden="true" className="ticket-corner-bl" />
          <span aria-hidden="true" className="ticket-corner-br" />

          <div className="p-4">
            <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search className="h-4 w-4 text-[#686258] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="text"
                  value={filter.query}
                  onChange={(e) =>
                    setFilter((f) => ({ ...f, query: e.target.value }))
                  }
                  placeholder="Cari judul, URL, domain..."
                  aria-label="Cari tautan"
                  className="pl-9 bg-[#F4EFE4]/60 border-[#D6CEBE] text-[#1C1B18]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={filter.type}
                  onValueChange={(val) =>
                    setFilter((f) => ({
                      ...f,
                      type: (val ?? "all") as LinkTypeFilter,
                    }))
                  }
                >
                  <SelectTrigger
                    aria-label="Filter tipe tautan"
                    className="bg-[#F4EFE4]/60 border-[#D6CEBE]"
                  >
                    <SelectValue placeholder="Tipe" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#FDFBF7] border-[#DCD4C4]">
                    <SelectItem value="all">Semua Tipe</SelectItem>
                    <SelectItem value="web">Artikel Web</SelectItem>
                    <SelectItem value="youtube">YouTube</SelectItem>
                  </SelectContent>
                </Select>

                {!lockedCategoryId && (
                  <Select
                    items={[
                      { value: "all", label: "Semua Kategori" },
                      ...categories.map((cat) => ({
                        value: cat.id,
                        label: cat.name,
                      })),
                    ]}
                    value={filter.categoryId}
                    onValueChange={(val) =>
                      setFilter((f) => ({ ...f, categoryId: val ?? "all" }))
                    }
                  >
                    <SelectTrigger
                      aria-label="Filter kategori"
                      className="bg-[#F4EFE4]/60 border-[#D6CEBE]"
                    >
                      <SelectValue placeholder="Kategori" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#FDFBF7] border-[#DCD4C4]">
                      <SelectItem value="all" label="Semua Kategori">
                        Semua Kategori
                      </SelectItem>
                      {categories.map((cat) => (
                        <SelectItem
                          key={cat.id}
                          value={cat.id}
                          label={cat.name}
                        >
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {!lockedTagId && (
                  <Select
                    items={[
                      { value: "all", label: "Semua Tag" },
                      ...tags.map((tag) => ({
                        value: tag.id,
                        label: tag.name,
                      })),
                    ]}
                    value={filter.tagId}
                    onValueChange={(val) =>
                      setFilter((f) => ({ ...f, tagId: val ?? "all" }))
                    }
                  >
                    <SelectTrigger
                      aria-label="Filter tag"
                      className="bg-[#F4EFE4]/60 border-[#D6CEBE]"
                    >
                      <SelectValue placeholder="Tag" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#FDFBF7] border-[#DCD4C4]">
                      <SelectItem value="all" label="Semua Tag">
                        Semua Tag
                      </SelectItem>
                      {tags.map((tag) => (
                        <SelectItem
                          key={tag.id}
                          value={tag.id}
                          label={tag.name}
                        >
                          {tag.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                <Select
                  value={filter.sort}
                  onValueChange={(val) =>
                    setFilter((f) => ({
                      ...f,
                      sort: (val ?? "newest") as LinkSortOption,
                    }))
                  }
                >
                  <SelectTrigger
                    aria-label="Urutkan tautan"
                    className="bg-[#F4EFE4]/60 border-[#D6CEBE]"
                  >
                    <SelectValue placeholder="Urutkan" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#FDFBF7] border-[#DCD4C4]">
                    <SelectItem value="newest">Terbaru</SelectItem>
                    <SelectItem value="oldest">Terlama</SelectItem>
                    <SelectItem value="title-asc">Judul A-Z</SelectItem>
                    <SelectItem value="title-desc">Judul Z-A</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="relative border-t border-dashed border-[#D6CEBE]">
            <span aria-hidden="true" className="ticket-notch-left" />
            <span aria-hidden="true" className="ticket-notch-right" />
          </div>

          <div className="flex h-10 items-center justify-end bg-[#F3F6F4] px-4">
            {activeFilterCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="text-xs text-[#686258] hover:text-[#1C1B18]"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                Reset
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Ticket Grid or Empty State */}
      {visibleLinks.length > 0 ? (
        <div
          ref={gridRef}
          className={
            settings.cardDensity === "compact"
              ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3"
              : settings.cardDensity === "balanced"
                ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
          }
        >
          {visibleLinks.map((link) => {
            const cat = link.categoryId
              ? (categoryMap.get(link.categoryId) ?? null)
              : null;
            const linkTags = link.tagIds
              .map((tid) => tagMap.get(tid))
              .filter((t): t is NonNullable<typeof t> => Boolean(t));

            return (
              <TicketCard
                key={link.id}
                link={link}
                category={cat}
                tags={linkTags}
                density={settings.cardDensity}
                onEdit={(item) => {
                  setEditingLink(item);
                  setFormOpen(true);
                }}
                onDelete={handleDeleteRequest}
              />
            );
          })}
        </div>
      ) : (
        <div className="ticket-surface rounded-lg border border-dashed border-[#D6CEBE] py-16 px-6 text-center flex flex-col items-center justify-center gap-4">
          <div className="h-12 w-12 rounded-full border border-[#DCD4C4] bg-[#F4EFE4] flex items-center justify-center">
            <Bookmark className="h-5 w-5 text-[#686258]" />
          </div>
          <p className="text-sm font-medium text-[#1C1B18]">
            {links.length === 0
              ? "Belum ada tautan tersimpan"
              : "Tidak ada tautan yang cocok"}
          </p>
          {links.length === 0 ? (
            <p className="max-w-sm text-xs leading-relaxed text-[#686258]"></p>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={handleResetFilters}
              className="border-[#D6CEBE] bg-transparent hover:bg-[#EBE5D8]"
            >
              Reset Filter
            </Button>
          )}
        </div>
      )}

      <LinkFormDialog
        open={formOpen}
        onOpenChange={(val) => {
          setFormOpen(val);
          if (!val) setEditingLink(null);
        }}
        editingLink={editingLink}
        defaultCategoryId={lockedCategoryId ?? null}
        defaultTagIds={lockedTagId ? [lockedTagId] : []}
      />

      <ConfirmDialog
        open={Boolean(deletingLink)}
        onOpenChange={(val) => {
          if (!val) setDeletingLink(null);
        }}
        title="Hapus Tautan"
        description={`Tautan "${deletingLink?.title ?? ""}" akan dihapus dari arsip Anda.`}
        onConfirm={() => void confirmDelete()}
      />
    </section>
  );
}
