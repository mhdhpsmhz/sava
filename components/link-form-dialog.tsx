"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
  ChevronDown,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { linkFormSchema, type LinkFormValues } from "@/lib/schemas";
import {
  getContrastColor,
  isValidHttpUrl,
  normalizeUrl,
} from "@/lib/sava-logic";
import {
  fetchUrlMetadata,
  useCategoriesQuery,
  useSavaMutations,
  useTagsQuery,
} from "@/hooks/use-sava-queries";
import { useSavaStore } from "@/store/sava-store";
import type { LinkMetadataResponse, SavedLink } from "@/lib/types";

interface LinkFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingLink?: SavedLink | null;
  defaultCategoryId?: string | null;
  defaultTagIds?: string[];
}

const EMPTY_TAG_IDS: string[] = [];

export function LinkFormDialog({
  open,
  onOpenChange,
  editingLink = null,
  defaultCategoryId = null,
  defaultTagIds = EMPTY_TAG_IDS,
}: LinkFormDialogProps) {
  const { data: categories = [] } = useCategoriesQuery();
  const { data: tags = [] } = useTagsQuery();
  const { addLinkMutation, updateLinkMutation, addTagMutation } =
    useSavaMutations();
  const autoFetchMetadata = useSavaStore((s) => s.settings.autoFetchMetadata);

  const [isFetchingMeta, setIsFetchingMeta] = useState(false);
  const [fetchedMeta, setFetchedMeta] = useState<LinkMetadataResponse | null>(
    null,
  );
  const [tagPopoverOpen, setTagPopoverOpen] = useState(false);
  const [tagSearch, setTagSearch] = useState("");
  const titleManuallyEditedRef = useRef(false);
  const lastFetchedUrlRef = useRef("");

  const form = useForm<LinkFormValues>({
    resolver: zodResolver(linkFormSchema),
    defaultValues: {
      url: "",
      title: "",
      categoryId: defaultCategoryId,
      tagIds: defaultTagIds,
    },
  });

  const watchedUrl = form.watch("url");
  const selectedCategoryId = form.watch("categoryId");
  const selectedTagIds = form.watch("tagIds") ?? [];

  const defaultTagKey = defaultTagIds.join(",");
  const editingId = editingLink?.id ?? null;

  useEffect(() => {
    if (!open) return;
    if (editingLink) {
      form.reset({
        url: editingLink.url,
        title: editingLink.title,
        categoryId: editingLink.categoryId,
        tagIds: editingLink.tagIds,
      });
      titleManuallyEditedRef.current = true;
      lastFetchedUrlRef.current = editingLink.url;
      setFetchedMeta({
        title: editingLink.title,
        previewImageUrl: editingLink.previewImageUrl,
        faviconUrl: editingLink.faviconUrl,
        type: editingLink.type,
        domain: editingLink.domain,
      });
    } else {
      form.reset({
        url: "",
        title: "",
        categoryId: defaultCategoryId ?? null,
        tagIds: defaultTagIds,
      });
      titleManuallyEditedRef.current = false;
      lastFetchedUrlRef.current = "";
      setFetchedMeta(null);
    }
    setTagSearch("");
    setTagPopoverOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingId, defaultCategoryId, defaultTagKey]);

  const handleFetchMetadata = async (rawUrl: string, force = false) => {
    const normalized = normalizeUrl(rawUrl);
    if (!isValidHttpUrl(normalized)) return;
    if (!force && lastFetchedUrlRef.current === normalized) return;

    lastFetchedUrlRef.current = normalized;
    setIsFetchingMeta(true);
    try {
      const meta = await fetchUrlMetadata(normalized);
      setFetchedMeta(meta);
      const currentTitle = form.getValues("title")?.trim() ?? "";
      if (!titleManuallyEditedRef.current || !currentTitle || force) {
        form.setValue("title", meta.title, { shouldDirty: true });
      }
    } catch {
      // Keep user's manual title or fallback silently
    } finally {
      setIsFetchingMeta(false);
    }
  };

  useEffect(() => {
    if (!open || !autoFetchMetadata || editingLink) return;
    const normalized = normalizeUrl(watchedUrl);
    if (!isValidHttpUrl(normalized)) return;

    const timer = setTimeout(() => {
      void handleFetchMetadata(normalized);
    }, 550);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedUrl, open, autoFetchMetadata, editingLink]);

  const toggleTag = (tagId: string) => {
    const current = form.getValues("tagIds") ?? [];
    if (current.includes(tagId)) {
      form.setValue(
        "tagIds",
        current.filter((id) => id !== tagId),
        { shouldDirty: true },
      );
    } else {
      form.setValue("tagIds", [...current, tagId], { shouldDirty: true });
    }
  };

  const trimmedTagSearch = tagSearch.trim();
  const filteredTags = trimmedTagSearch
    ? tags.filter((t) =>
        t.name.toLowerCase().includes(trimmedTagSearch.toLowerCase()),
      )
    : tags;
  const exactTagMatch = trimmedTagSearch
    ? tags.find((t) => t.name.toLowerCase() === trimmedTagSearch.toLowerCase())
    : undefined;
  const selectedTags = selectedTagIds
    .map((id) => tags.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const handleQuickAddTag = async () => {
    if (!trimmedTagSearch) return;
    if (exactTagMatch) {
      if (!selectedTagIds.includes(exactTagMatch.id)) {
        toggleTag(exactTagMatch.id);
      }
      setTagSearch("");
      return;
    }
    const created = await addTagMutation.mutateAsync({
      name: trimmedTagSearch,
      color: "#EAE3D5",
    });
    toggleTag(created.id);
    setTagSearch("");
  };

  const onSubmit = async (values: LinkFormValues) => {
    const normalized = normalizeUrl(values.url);
    let meta = fetchedMeta;
    if (!meta || lastFetchedUrlRef.current !== normalized) {
      try {
        setIsFetchingMeta(true);
        meta = await fetchUrlMetadata(normalized);
      } catch {
        meta = null;
      } finally {
        setIsFetchingMeta(false);
      }
    }

    if (editingLink) {
      await updateLinkMutation.mutateAsync({
        id: editingLink.id,
        url: normalized,
        title: values.title,
        categoryId: values.categoryId || null,
        tagIds: values.tagIds ?? [],
        metadata: meta,
      });
      toast.success("Tautan diperbarui");
    } else {
      await addLinkMutation.mutateAsync({
        url: normalized,
        title: values.title,
        categoryId: values.categoryId || null,
        tagIds: values.tagIds ?? [],
        metadata: meta,
      });
      toast.success("Tautan disimpan ke Sava");
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="link-form-dialog-card ticket-cutout-horizontal flex max-h-[90vh] flex-col overflow-hidden bg-[#FDFBF7] border-[#DCD4C4] text-[#1C1B18] sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-sans text-xl text-[#1C1B18]">
            {editingLink ? "Edit Tautan" : "Simpan Tautan"}
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex min-h-0 flex-1 flex-col overflow-hidden pt-1"
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-1 pt-0.5 pb-4">
            <div className="space-y-1.5">
              <Label
                htmlFor="link-url-input"
                className="text-sm font-medium text-[#1C1B18]"
              >
                URL <span className="text-[#B93829]">*</span>
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="link-url-input"
                  type="text"
                  placeholder="https://youtube.com/watch?v=... atau https://..."
                  className="bg-[#F4EFE4]/60 border-[#D6CEBE] text-[#1C1B18] placeholder:text-[#8E877B]"
                  {...form.register("url")}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Ambil metadata URL"
                  onClick={() =>
                    void handleFetchMetadata(form.getValues("url"), true)
                  }
                  disabled={
                    isFetchingMeta || !isValidHttpUrl(normalizeUrl(watchedUrl))
                  }
                  className="shrink-0 border-[#D6CEBE] bg-transparent hover:bg-[#EBE5D8]"
                >
                  {isFetchingMeta ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {form.formState.errors.url && (
                <p className="text-xs text-[#B93829]">
                  {form.formState.errors.url.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="link-title-input"
                  className="text-sm font-medium text-[#1C1B18]"
                >
                  Judul URL{" "}
                  <span className="text-xs font-normal text-[#686258]">
                    (Opsional)
                  </span>
                </Label>
                {isFetchingMeta && (
                  <span className="text-xs font-mono text-[#686258]">
                    Mengambil metadata...
                  </span>
                )}
              </div>
              <Input
                id="link-title-input"
                type="text"
                placeholder="Otomatis dari metadata atau ketik manual"
                className="bg-[#F4EFE4]/60 border-[#D6CEBE] text-[#1C1B18] placeholder:text-[#8E877B]"
                {...form.register("title", {
                  onChange: () => {
                    titleManuallyEditedRef.current = true;
                  },
                })}
              />
              {form.formState.errors.title && (
                <p className="text-xs text-[#B93829]">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="link-category-select"
                className="text-sm font-medium text-[#1C1B18]"
              >
                Kategori{" "}
                <span className="text-xs font-normal text-[#686258]">
                  (Opsional)
                </span>
              </Label>
              <Select
                items={[
                  { value: "none", label: "Tanpa Kategori" },
                  ...categories.map((cat) => ({
                    value: cat.id,
                    label: cat.name,
                  })),
                ]}
                value={selectedCategoryId ?? "none"}
                onValueChange={(val) =>
                  form.setValue("categoryId", val === "none" ? null : val, {
                    shouldDirty: true,
                  })
                }
              >
                <SelectTrigger
                  id="link-category-select"
                  className="w-full bg-[#F4EFE4]/60 border-[#D6CEBE] text-[#1C1B18]"
                >
                  <SelectValue placeholder="Pilih kategori" />
                </SelectTrigger>
                <SelectContent
                  alignItemWithTrigger={false}
                  className="bg-[#FDFBF7] border-[#DCD4C4] text-[#1C1B18]"
                >
                  <SelectItem value="none" label="Tanpa Kategori">
                    Tanpa Kategori
                  </SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id} label={cat.name}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="link-tag-select"
                className="text-sm font-medium text-[#1C1B18]"
              >
                Tag{" "}
                <span className="text-xs font-normal text-[#686258]">
                  (Opsional)
                </span>
              </Label>
              <Popover
                open={tagPopoverOpen}
                onOpenChange={(nextOpen) => {
                  setTagPopoverOpen(nextOpen);
                  if (!nextOpen) setTagSearch("");
                }}
              >
                <PopoverTrigger
                  nativeButton={false}
                  render={
                    <div
                      id="link-tag-select"
                      role="combobox"
                      tabIndex={0}
                      aria-expanded={tagPopoverOpen}
                      aria-controls="link-tag-listbox"
                      aria-haspopup="listbox"
                      aria-label="Pilih tag"
                      className="flex min-h-8 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#D6CEBE] bg-[#F4EFE4]/60 px-2.5 py-1 text-sm text-[#1C1B18] outline-none transition-colors hover:bg-[#EBE5D8]/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    />
                  }
                >
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
                    {selectedTags.length > 0 ? (
                      selectedTags.map((tag) => (
                        <span
                          key={tag.id}
                          style={{
                            backgroundColor: tag.color,
                            color: getContrastColor(tag.color),
                          }}
                          className="inline-flex items-center gap-1 rounded-sm border border-black/10 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap"
                        >
                          <span>{tag.name}</span>
                          <button
                            type="button"
                            aria-label={`Hapus tag ${tag.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleTag(tag.id);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.stopPropagation();
                              }
                            }}
                            className="rounded-xs p-0.5 opacity-75 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </span>
                      ))
                    ) : (
                      <span className="text-[#8E877B]">
                        Pilih atau cari tag
                      </span>
                    )}
                  </div>
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                </PopoverTrigger>

                <PopoverContent
                  align="start"
                  className="w-(--anchor-width) gap-0 overflow-hidden rounded-lg border border-[#DCD4C4] bg-[#FDFBF7] p-0 text-[#1C1B18] shadow-md ring-0"
                >
                  <div className="border-b border-[#E5DEC9] p-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#686258]" />
                      <Input
                        type="text"
                        value={tagSearch}
                        onChange={(e) => setTagSearch(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleQuickAddTag();
                          }
                        }}
                        placeholder="Cari atau tambah tag..."
                        aria-label="Cari atau tambah tag"
                        className="h-8 bg-[#F4EFE4]/60 pl-8 text-sm border-[#D6CEBE] text-[#1C1B18] placeholder:text-[#8E877B]"
                      />
                    </div>
                  </div>

                  <div
                    id="link-tag-listbox"
                    role="listbox"
                    aria-multiselectable="true"
                    aria-label="Daftar tag"
                    className={
                      filteredTags.length > 0 || !trimmedTagSearch
                        ? "max-h-48 overflow-y-auto p-1"
                        : "hidden"
                    }
                  >
                    {filteredTags.length > 0 ? (
                      filteredTags.map((tag) => {
                        const active = selectedTagIds.includes(tag.id);
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => toggleTag(tag.id)}
                            className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-[#EBE5D8]/70 ${
                              active ? "bg-[#F4EFE4] font-medium" : ""
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                aria-hidden="true"
                                style={{ backgroundColor: tag.color }}
                                className="h-2.5 w-2.5 shrink-0 rounded-xs border border-black/15"
                              />
                              <span className="truncate">{tag.name}</span>
                            </span>
                            {active && (
                              <Check className="h-4 w-4 shrink-0 text-[#1C1B18]" />
                            )}
                          </button>
                        );
                      })
                    ) : !trimmedTagSearch ? (
                      <p className="px-2 py-3 text-center text-xs text-[#686258]">
                        Belum ada tag. Ketik nama untuk menambahkan.
                      </p>
                    ) : null}
                  </div>

                  {trimmedTagSearch && !exactTagMatch && (
                    <div
                      className={
                        filteredTags.length > 0
                          ? "border-t border-dashed border-[#DCD4C4] bg-[#F4EFE4]/40 p-1"
                          : "p-1"
                      }
                    >
                      <button
                        type="button"
                        onClick={() => void handleQuickAddTag()}
                        disabled={addTagMutation.isPending}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm font-medium text-[#1C1B18] transition-colors hover:bg-[#EBE5D8] disabled:opacity-50"
                      >
                        <Plus className="h-4 w-4 shrink-0 text-[#686258]" />
                        <span className="truncate">
                          Tambah &ldquo;{trimmedTagSearch}&rdquo;
                        </span>
                      </button>
                    </div>
                  )}
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="relative -mx-4 h-0">
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 border-t border-dashed border-[#DCD4C4]"
            />
            <span aria-hidden="true" className="ticket-notch-left" />
            <span aria-hidden="true" className="ticket-notch-right" />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="text-[#686258] hover:text-[#1C1B18] hover:bg-[#EBE5D8]"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="bg-[#1C1B18] hover:bg-[#33312B] text-[#FDFBF7] px-5 whitespace-nowrap"
            >
              {form.formState.isSubmitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
