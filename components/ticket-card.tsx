"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { Icon } from "@iconify/react";
import { Globe, Pencil, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getContrastColor } from "@/lib/sava-logic";
import type { CardDensity, Category, SavedLink, Tag } from "@/lib/types";

interface TicketCardProps {
  link: SavedLink;
  category?: Category | null;
  tags: Tag[];
  density: CardDensity;
  onEdit: (link: SavedLink) => void;
  onDelete: (link: SavedLink) => void;
}

export function TicketCard({
  link,
  category,
  tags,
  density,
  onEdit,
  onDelete,
}: TicketCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const [failedImgUrl, setFailedImgUrl] = useState<string | null>(null);
  const [failedFaviconUrl, setFailedFaviconUrl] = useState<string | null>(null);

  const imgError = failedImgUrl === link.previewImageUrl;
  const faviconError = failedFaviconUrl === link.faviconUrl;

  const handleMouseEnter = () => {
    const el = cardRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.to(el, {
      rotation: -1.1,
      y: -4,
      duration: 0.22,
      ease: "power2.out",
    });
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.to(el, {
      rotation: 0,
      y: 0,
      duration: 0.28,
      ease: "power2.out",
    });
  };

  const isYouTube = link.type === "youtube";
  const compact = density === "compact";
  const previewPadding = compact
    ? "p-2.5 pb-0"
    : density === "balanced"
      ? "p-3 pb-0"
      : "p-3.5 pb-0";
  const contentPadding = compact
    ? "p-3"
    : density === "balanced"
      ? "p-3.5"
      : "p-4";
  const contentGap = compact
    ? "gap-2"
    : density === "balanced"
      ? "gap-2"
      : "gap-2.5";
  const stubAccent = isYouTube ? "#C83E2B" : "#2C5248";
  const stubLabel = isYouTube ? "YOUTUBE" : "WEB";

  return (
    <article
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      data-testid="ticket-card"
      className="ticket-card ticket-cutout-horizontal ticket-surface relative flex flex-col rounded-lg border border-[#DCD4C4] will-change-transform"
    >
      {/* Clickable Main Body -> Full Detail Page */}
      <div className="relative flex flex-col flex-1">
        <Link
          href={`/koleksi/${link.id}`}
          aria-label={`Buka detail ${link.title}`}
          className="absolute inset-0 z-0 rounded-t-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1B18]"
        />

        {/* Padded Preview Frame — Zero UI elements covering the preview */}
        <div className={`${previewPadding} pointer-events-none`}>
          <div className="aspect-video w-full overflow-hidden rounded-md border border-[#E5DEC9] bg-[#EFE9DC]">
            {link.previewImageUrl && !imgError ? (
              <img
                src={link.previewImageUrl}
                alt={link.title}
                referrerPolicy="no-referrer"
                onError={() => setFailedImgUrl(link.previewImageUrl)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center gap-2 px-4 text-center bg-[#EBE5D8]">
                {isYouTube ? (
                  <Play className="h-7 w-7 text-[#C83E2B]" />
                ) : (
                  <Globe className="h-7 w-7 text-[#2C5248]" />
                )}
                <span className="font-mono text-xs text-[#686258] truncate max-w-full">
                  {link.domain}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Main Ticket Metadata & Title */}
        <div
          className={`${contentPadding} flex-1 flex flex-col ${contentGap} pointer-events-none`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {link.faviconUrl && !faviconError ? (
              <img
                src={link.faviconUrl}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setFailedFaviconUrl(link.faviconUrl)}
                className="h-4 w-4 rounded-xs shrink-0 object-contain"
              />
            ) : isYouTube ? (
              <Play className="h-3.5 w-3.5 text-[#C83E2B] shrink-0" />
            ) : (
              <Globe className="h-3.5 w-3.5 text-[#2C5248] shrink-0" />
            )}
            <span className="font-mono text-xs text-[#686258] truncate">
              {link.domain}
            </span>
          </div>

          <h3 className="text-base font-semibold leading-snug text-[#1C1B18] line-clamp-2">
            {link.title}
          </h3>

          {(category || tags.length > 0) && (
            <div className="mt-auto pt-1 flex flex-wrap items-center gap-1.5">
              {category && (
                <Link
                  href={`/kategori/${category.id}`}
                  aria-label={`Lihat kategori ${category.name}`}
                  style={{
                    backgroundColor: category.color,
                    color: getContrastColor(category.color),
                  }}
                  className="pointer-events-auto relative z-10 inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-medium border border-black/10 whitespace-nowrap transition-[filter] hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1B18] focus-visible:ring-offset-1"
                >
                  <Icon icon={category.icon} className="h-3.5 w-3.5 shrink-0" />
                  <span>{category.name}</span>
                </Link>
              )}

              {tags.map((tag) => (
                <Link
                  key={tag.id}
                  href={`/tag/${tag.id}`}
                  aria-label={`Lihat tag ${tag.name}`}
                  style={{
                    backgroundColor: tag.color,
                    color: getContrastColor(tag.color),
                  }}
                  className="pointer-events-auto relative z-10 inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium border border-black/10 whitespace-nowrap transition-[filter] hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1B18] focus-visible:ring-offset-1"
                >
                  {tag.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Perforation Line + Semicircular Side Notches */}
      <div className="relative border-t border-dashed border-[#D6CEBE]">
        <span aria-hidden="true" className="ticket-notch-left" />
        <span aria-hidden="true" className="ticket-notch-right" />
      </div>

      {/* Ticket Stub (Type Distinction + Serial + Edit/Delete Actions) */}
      <div
        className="px-4 py-2.5 flex items-center justify-between gap-2 rounded-b-lg"
        style={{ backgroundColor: isYouTube ? "#FBF3F1" : "#F3F6F4" }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            style={{ color: stubAccent, borderColor: stubAccent }}
            className="inline-flex items-center gap-1 border px-1.5 py-0.5 rounded-xs font-mono text-[11px] font-semibold tracking-wider whitespace-nowrap"
          >
            {isYouTube ? (
              <Play className="h-2.5 w-2.5" />
            ) : (
              <Globe className="h-2.5 w-2.5" />
            )}
            {stubLabel}
          </span>
          <span className="font-mono text-xs text-[#686258] tabular-nums truncate">
            {link.serialNumber}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Edit ${link.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onEdit(link);
            }}
            className="h-8 w-8 text-[#686258] hover:text-[#1C1B18] hover:bg-black/5"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Hapus ${link.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(link);
            }}
            className="h-8 w-8 text-[#686258] hover:text-[#B93829] hover:bg-[#B93829]/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </article>
  );
}
