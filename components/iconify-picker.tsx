"use client";

import { useState } from "react";
import { Icon } from "@iconify/react";
import { Check, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useIconifySearchQuery } from "@/hooks/use-sava-queries";

interface IconifyPickerProps {
  value: string;
  onChange: (iconName: string) => void;
}

const ICON_COLLECTIONS = [
  { value: "", label: "Semua" },
  { value: "lucide", label: "Lucide" },
  { value: "tabler", label: "Tabler" },
  { value: "ph", label: "Phosphor" },
  { value: "mdi", label: "Material" },
] as const;

export function IconifyPicker({ value, onChange }: IconifyPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [customIcon, setCustomIcon] = useState("");
  const [collection, setCollection] = useState("");

  const {
    data: icons = [],
    isFetching,
    isError,
  } = useIconifySearchQuery(search, collection);
  const normalizedCustomIcon = customIcon.trim().toLowerCase();
  const isValidCustomIcon = /^[a-z0-9-]+:[a-z0-9-]+$/i.test(
    normalizedCustomIcon,
  );

  const handleApplyCustom = () => {
    if (!isValidCustomIcon) return;
    onChange(normalizedCustomIcon);
    setCustomIcon("");
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            aria-label="Pilih ikon Iconify"
            className="w-full justify-between bg-[#F4EFE4]/60 border-[#D6CEBE] text-[#1C1B18] hover:bg-[#EBE5D8]"
          />
        }
      >
        <span className="flex items-center gap-2 min-w-0">
          <Icon icon={value || "lucide:folder"} className="h-4 w-4 shrink-0" />
          <span className="font-mono text-xs truncate">
            {value || "lucide:folder"}
          </span>
        </span>
        <span className="text-xs text-[#686258] shrink-0">Pilih ikon</span>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-[min(22rem,calc(100vw-2rem))] bg-[#FDFBF7] border-[#DCD4C4] text-[#1C1B18] p-0 overflow-hidden shadow-lg"
      >
        <div className="border-b border-[#E5DEC9] px-3.5 py-3">
          <p className="font-sans text-sm font-semibold">Pilih ikon kategori</p>
          <p className="mt-0.5 text-[11px] text-[#686258]">
            Cari dengan kata biasa, tanpa perlu menulis namespace.
          </p>
        </div>

        <div className="p-3.5 space-y-3">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[#686258] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari, mis. buku, video, desain"
              aria-label="Cari ikon Iconify"
              className="pl-8 h-9 text-xs bg-[#F4EFE4]/60 border-[#D6CEBE] focus-visible:ring-[#2C5248]/25"
            />
          </div>

          <div
            className="flex gap-1 overflow-x-auto pb-0.5"
            role="group"
            aria-label="Filter koleksi ikon"
          >
            {ICON_COLLECTIONS.map((item) => {
              const selected = collection === item.value;
              return (
                <button
                  key={item.value || "all"}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setCollection(item.value)}
                  className={
                    selected
                      ? "shrink-0 rounded-full bg-[#1C1B18] px-2.5 py-1 text-[10px] font-medium text-[#FDFBF7]"
                      : "shrink-0 rounded-full border border-[#DCD4C4] bg-transparent px-2.5 py-1 text-[10px] font-medium text-[#686258] transition-colors hover:bg-[#EBE5D8] hover:text-[#1C1B18]"
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8A8275]">
              {search.trim() ? "Hasil pencarian" : "Ikon pilihan"}
            </span>
            {isFetching && (
              <Loader2
                className="h-3.5 w-3.5 animate-spin text-[#2C5248]"
                aria-label="Memuat ikon"
              />
            )}
          </div>

          <div className="max-h-56 overflow-y-auto pr-0.5">
            {isFetching ? (
              <div className="py-7 text-center text-xs text-[#686258]">
                Mencari ikon...
              </div>
            ) : isError ? (
              <div className="rounded-md border border-[#DCD4C4] bg-[#F4EFE4]/60 px-3 py-5 text-center text-xs text-[#686258]">
                Ikon belum bisa dimuat. Coba lagi atau masukkan ID ikon di
                bawah.
              </div>
            ) : icons.length === 0 ? (
              <div className="rounded-md border border-dashed border-[#DCD4C4] px-3 py-5 text-center text-xs text-[#686258]">
                Ikon tidak ditemukan. Coba kata kunci lain.
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
                {icons.map((iconName) => {
                  const selected = iconName === value;
                  return (
                    <button
                      key={iconName}
                      type="button"
                      title={iconName}
                      aria-label={`Pilih ikon ${iconName}`}
                      aria-pressed={selected}
                      onClick={() => {
                        onChange(iconName);
                        setOpen(false);
                      }}
                      className={
                        selected
                          ? "relative flex min-h-17 flex-col items-center justify-center gap-1 rounded-md border border-[#2C5248] bg-[#2C5248]/8 px-1.5 text-[#2C5248] ring-1 ring-[#2C5248]/20"
                          : "flex min-h-17 flex-col items-center justify-center gap-1 rounded-md border border-[#E5DEC9] bg-[#F4EFE4]/45 px-1.5 text-[#1C1B18] transition-colors hover:border-[#B8AD99] hover:bg-[#EBE5D8]"
                      }
                    >
                      {selected && (
                        <Check
                          className="absolute right-1 top-1 h-3 w-3"
                          aria-hidden="true"
                        />
                      )}
                      <Icon icon={iconName} className="h-5 w-5 shrink-0" />
                      <span className="w-full truncate text-center text-[9px] leading-tight text-[#686258]">
                        {iconName.split(":")[1]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-dashed border-[#DCD4C4] bg-[#F4EFE4]/35 p-3.5">
          <label
            htmlFor="custom-icon-name"
            className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8A8275]"
          >
            Atau masukkan ID ikon
          </label>
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Input
                id="custom-icon-name"
                type="text"
                value={customIcon}
                onChange={(e) => setCustomIcon(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleApplyCustom();
                  }
                }}
                placeholder="lucide:folder-heart"
                aria-describedby="custom-icon-hint"
                className="h-9 pr-9 text-xs font-mono bg-[#FDFBF7] border-[#D6CEBE]"
              />
              {isValidCustomIcon && (
                <Icon
                  icon={normalizedCustomIcon}
                  className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2C5248]"
                  aria-hidden="true"
                />
              )}
            </div>
            <Button
              type="button"
              size="sm"
              onClick={handleApplyCustom}
              disabled={!isValidCustomIcon}
              className="h-9 bg-[#1C1B18] px-3 text-xs text-[#FDFBF7] hover:bg-[#33312B]"
            >
              Pakai
            </Button>
          </div>
          <p
            id="custom-icon-hint"
            className="mt-1.5 text-[10px] text-[#8A8275]"
          >
            Gunakan format namespace:nama, mis. mdi:star.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
