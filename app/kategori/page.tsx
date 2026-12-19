"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Icon } from "@iconify/react";
import {
  ArrowUpDown,
  Folder,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { IconifyPicker } from "@/components/iconify-picker";
import { categoryFormSchema, type CategoryFormValues } from "@/lib/schemas";
import { filterAndSortCategories, getContrastColor } from "@/lib/sava-logic";
import {
  useCategoriesQuery,
  useLinksQuery,
  useSavaMutations,
} from "@/hooks/use-sava-queries";
import type { CategoryFilterState, CategorySortOption } from "@/lib/types";

const CATEGORY_SWATCHES = [
  "#EAE3D5",
  "#E7C6B9",
  "#CFE0D8",
  "#D3DCE8",
  "#EAD9B7",
  "#2C5248",
  "#C83E2B",
  "#2D4363",
  "#5D4B3B",
  "#1C1B18",
];

export default function KategoriPage() {
  const { data: categories = [] } = useCategoriesQuery();
  const { data: links = [] } = useLinksQuery();
  const { addCategoryMutation } = useSavaMutations();

  const [controlsOpen, setControlsOpen] = useState(false);
  const [filter, setFilter] = useState<CategoryFilterState>({
    query: "",
    sort: "newest",
  });

  const gridRef = useRef<HTMLDivElement>(null);

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      icon: "lucide:folder",
      color: "#EAE3D5",
    },
  });

  const watchedIcon = form.watch("icon");
  const watchedColor = form.watch("color");

  const linkCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of links) {
      if (l.categoryId) {
        map.set(l.categoryId, (map.get(l.categoryId) ?? 0) + 1);
      }
    }
    return map;
  }, [links]);

  const visibleCategories = useMemo(
    () => filterAndSortCategories(categories, links, filter),
    [categories, links, filter],
  );

  useEffect(() => {
    if (!gridRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = gridRef.current.querySelectorAll(".category-card");
    if (cards.length === 0) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cards,
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.28,
          stagger: 0.04,
          ease: "power2.out",
          clearProps: "transform",
        },
      );
    }, gridRef);
    return () => ctx.revert();
  }, [visibleCategories.length]);

  const onSubmit = async (values: CategoryFormValues) => {
    await addCategoryMutation.mutateAsync(values);
    toast.success("Kategori dibuat");
    form.reset({
      name: "",
      icon: values.icon,
      color: values.color,
    });
  };

  const activeFilterCount =
    (filter.query.trim() ? 1 : 0) + (filter.sort !== "newest" ? 1 : 0);

  return (
    <div className="space-y-8">
      {/* Header + Hidden Filter/Sort Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="font-sans text-2xl sm:text-3xl font-bold text-[#1C1B18] tracking-tight">
            Kategori
          </h1>
          <span className="font-mono text-xs text-[#686258] tabular-nums">
            {visibleCategories.length} kategori
          </span>
        </div>

        <Button
          type="button"
          variant={
            controlsOpen || activeFilterCount > 0 ? "default" : "outline"
          }
          onClick={() => setControlsOpen((v) => !v)}
          aria-expanded={controlsOpen}
          aria-label="Buka filter dan urutkan kategori"
          className={
            controlsOpen || activeFilterCount > 0
              ? "bg-[#1C1B18] text-[#FDFBF7] hover:bg-[#33312B] h-9 px-3.5 text-xs sm:text-sm whitespace-nowrap"
              : "border-[#D6CEBE] bg-[#FDFBF7] text-[#1C1B18] hover:bg-[#EBE5D8] h-9 px-3.5 text-xs sm:text-sm whitespace-nowrap"
          }
        >
          <Search className="h-3.5 w-3.5 mr-1.5" />
          <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5" />
          <ArrowUpDown className="h-3.5 w-3.5 mr-2" />
          <span>Cari & Urutkan</span>
        </Button>
      </div>

      {/* Collapsible Filter/Sort Bar */}
      {controlsOpen && (
        <div className="rounded-lg border border-[#DCD4C4] bg-[#FDFBF7] p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#686258] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={filter.query}
              onChange={(e) =>
                setFilter((f) => ({ ...f, query: e.target.value }))
              }
              placeholder="Cari nama kategori..."
              aria-label="Cari kategori"
              className="pl-9 bg-[#F4EFE4]/60 border-[#D6CEBE]"
            />
          </div>

          <Select
            value={filter.sort}
            onValueChange={(val) =>
              setFilter((f) => ({ ...f, sort: val as CategorySortOption }))
            }
          >
            <SelectTrigger
              aria-label="Urutkan kategori"
              className="sm:w-48 bg-[#F4EFE4]/60 border-[#D6CEBE]"
            >
              <SelectValue placeholder="Urutkan" />
            </SelectTrigger>
            <SelectContent className="bg-[#FDFBF7] border-[#DCD4C4]">
              <SelectItem value="newest">Terbaru</SelectItem>
              <SelectItem value="oldest">Terlama</SelectItem>
              <SelectItem value="name-asc">Nama A-Z</SelectItem>
              <SelectItem value="name-desc">Nama Z-A</SelectItem>
              <SelectItem value="most-links">Terbanyak Tautan</SelectItem>
            </SelectContent>
          </Select>

          {activeFilterCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setFilter({ query: "", sort: "newest" })}
              className="text-xs text-[#686258] hover:text-[#1C1B18]"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              Reset
            </Button>
          )}
        </div>
      )}

      {/* Add Category Form */}
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="category-form-card ticket-cutout-horizontal ticket-surface rounded-lg border border-[#DCD4C4]"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-5 items-end">
          <div className="md:col-span-4 space-y-1.5">
            <Label
              htmlFor="category-name-input"
              className="text-sm font-medium text-[#1C1B18]"
            >
              Nama Kategori <span className="text-[#B93829]">*</span>
            </Label>
            <Input
              id="category-name-input"
              type="text"
              placeholder="Contoh: Referensi Desain"
              className="bg-[#F4EFE4]/60 border-[#D6CEBE]"
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-xs text-[#B93829]">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <Label className="text-sm font-medium text-[#1C1B18]">
              Ikon Iconify
            </Label>
            <IconifyPicker
              value={watchedIcon}
              onChange={(iconName) =>
                form.setValue("icon", iconName, { shouldValidate: true })
              }
            />
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <Label
              htmlFor="category-color-hex"
              className="text-sm font-medium text-[#1C1B18]"
            >
              Warna Kategori
            </Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Pemilih warna kustom"
                value={watchedColor}
                onChange={(e) =>
                  form.setValue("color", e.target.value, {
                    shouldValidate: true,
                  })
                }
                className="h-9 w-10 cursor-pointer rounded-sm border border-[#D6CEBE] bg-transparent p-0.5 shrink-0"
              />
              <Input
                id="category-color-hex"
                type="text"
                value={watchedColor}
                onChange={(e) =>
                  form.setValue("color", e.target.value, {
                    shouldValidate: true,
                  })
                }
                className="font-mono text-xs bg-[#F4EFE4]/60 border-[#D6CEBE]"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="h-9 w-full bg-[#1C1B18] text-[#FDFBF7] hover:bg-[#33312B] whitespace-nowrap"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Simpan
            </Button>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-1.5 sm:gap-2 rounded-b-lg border-t border-dashed border-[#D6CEBE] bg-[#F3F6F4] px-5 py-3.5">
          <span aria-hidden="true" className="ticket-notch-left top-0!" />
          <span aria-hidden="true" className="ticket-notch-right top-0!" />
          {CATEGORY_SWATCHES.map((swatch) => {
            const active = watchedColor.toLowerCase() === swatch.toLowerCase();
            return (
              <button
                key={swatch}
                type="button"
                aria-label={`Pilih warna ${swatch}`}
                aria-pressed={active}
                onClick={() =>
                  form.setValue("color", swatch, { shouldValidate: true })
                }
                style={{ backgroundColor: swatch }}
                className={
                  active
                    ? "h-5 w-5 sm:h-6 sm:w-6 rounded-sm ring-2 ring-[#1C1B18] ring-offset-2 ring-offset-[#F3F6F4]"
                    : "h-5 w-5 sm:h-6 sm:w-6 rounded-sm border border-black/15 transition-transform hover:scale-105"
                }
              />
            );
          })}
        </div>
      </form>

      {/* Category Card Grid — Direct Click, No Action Buttons */}
      {visibleCategories.length > 0 ? (
        <div
          ref={gridRef}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
        >
          {visibleCategories.map((cat) => {
            const ink = getContrastColor(cat.color);
            const count = linkCountMap.get(cat.id) ?? 0;

            return (
              <Link
                key={cat.id}
                href={`/kategori/${cat.id}`}
                data-testid="category-card"
                style={{ color: ink }}
                className="category-card ticket-cutout-horizontal ticket-surface group relative flex flex-col overflow-visible rounded-lg border border-[#DCD4C4] transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1B18]"
              >
                <div
                  className="flex min-h-36 flex-col justify-between gap-6 rounded-t-lg p-5"
                  style={{ backgroundColor: cat.color }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-md border border-current/15 bg-black/5"
                      aria-hidden="true"
                    >
                      <Icon icon={cat.icon} className="h-5 w-5" />
                    </div>
                  </div>
                  <h2 className="line-clamp-2 text-lg font-semibold leading-snug tracking-tight">
                    {cat.name}
                  </h2>
                </div>

                <div className="relative flex min-h-10 items-center justify-end rounded-b-lg border-t border-dashed border-[#D6CEBE] bg-[#F3F6F4] px-4 py-2">
                  <span aria-hidden="true" className="ticket-notch-left" />
                  <span aria-hidden="true" className="ticket-notch-right" />
                  <span className="font-mono text-xs tabular-nums text-[#686258]">
                    {count} tautan
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="ticket-surface rounded-lg border border-dashed border-[#D6CEBE] py-14 px-6 text-center flex flex-col items-center justify-center gap-3">
          <div className="h-11 w-11 rounded-full border border-[#DCD4C4] bg-[#F4EFE4] flex items-center justify-center">
            <Folder className="h-5 w-5 text-[#686258]" />
          </div>
          <p className="text-sm font-medium text-[#1C1B18]">
            {categories.length === 0
              ? "Belum ada kategori"
              : "Tidak ada kategori yang cocok"}
          </p>
        </div>
      )}
    </div>
  );
}
