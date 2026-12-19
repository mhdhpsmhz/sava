"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Pencil,
  Play,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { LinkFormDialog } from "@/components/link-form-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { extractYouTubeId, getContrastColor } from "@/lib/sava-logic";
import {
  useCategoriesQuery,
  useLinksQuery,
  useSavaMutations,
  useTagsQuery,
} from "@/hooks/use-sava-queries";
import { useSavaStore } from "@/store/sava-store";

export default function LinkDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const { data: links = [] } = useLinksQuery();
  const { data: categories = [] } = useCategoriesQuery();
  const { data: tags = [] } = useTagsQuery();
  const { deleteLinkMutation } = useSavaMutations();
  const confirmBeforeDelete = useSavaStore(
    (s) => s.settings.confirmBeforeDelete,
  );

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [faviconError, setFaviconError] = useState(false);

  const link = useMemo(() => links.find((l) => l.id === id), [links, id]);
  const category = useMemo(
    () =>
      link?.categoryId
        ? (categories.find((c) => c.id === link.categoryId) ?? null)
        : null,
    [categories, link],
  );
  const linkTags = useMemo(
    () =>
      link
        ? link.tagIds
            .map((tid) => tags.find((t) => t.id === tid))
            .filter((t): t is NonNullable<typeof t> => Boolean(t))
        : [],
    [tags, link],
  );

  if (!link) {
    return (
      <div className="ticket-surface rounded-lg border border-dashed border-[#D6CEBE] py-16 px-6 text-center space-y-4">
        <p className="text-base font-medium text-[#1C1B18]">
          Tautan tidak ditemukan
        </p>
        <Link
          href="/"
          className={buttonVariants({
            variant: "outline",
            className: "border-[#D6CEBE]",
          })}
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Kembali ke Koleksi
        </Link>
      </div>
    );
  }

  const isYouTube = link.type === "youtube";
  const youtubeId = isYouTube ? extractYouTubeId(link.url) : null;
  const stubAccent = isYouTube ? "#C83E2B" : "#2C5248";

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      toast.success("URL disalin");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Gagal menyalin URL");
    }
  };

  const handleDelete = async () => {
    await deleteLinkMutation.mutateAsync(link.id);
    toast.success("Tautan dihapus");
    router.push("/");
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/"
          className={buttonVariants({
            variant: "ghost",
            className:
              "text-[#686258] hover:text-[#1C1B18] hover:bg-[#EBE5D8] -ml-2",
          })}
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Koleksi
        </Link>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setEditOpen(true)}
            className="border-[#D6CEBE] bg-[#FDFBF7] hover:bg-[#EBE5D8]"
          >
            <Pencil className="h-4 w-4 mr-1.5" />
            Edit
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (!confirmBeforeDelete) {
                void handleDelete();
              } else {
                setDeleteOpen(true);
              }
            }}
            className="border-[#D6CEBE] bg-[#FDFBF7] text-[#B93829] hover:bg-[#B93829]/10 hover:text-[#B93829]"
          >
            <Trash2 className="h-4 w-4 mr-1.5" />
            Hapus
          </Button>
        </div>
      </div>

      <article className="ticket-detail-card ticket-cutout-horizontal ticket-surface rounded-xl border border-[#DCD4C4] overflow-hidden">
        {/* Padded Unobstructed Preview Area */}
        <div className="p-4 sm:p-6 pb-0">
          <div className="aspect-video w-full overflow-hidden rounded-lg border border-[#E5DEC9] bg-[#EFE9DC]">
            {youtubeId ? (
              <iframe
                title={link.title}
                src={`https://www.youtube.com/embed/${youtubeId}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            ) : link.previewImageUrl && !imgError ? (
              <img
                src={link.previewImageUrl}
                alt={link.title}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center gap-2 bg-[#EBE5D8] px-6 text-center">
                <Globe className="h-10 w-10 text-[#2C5248]" />
                <span className="font-mono text-sm text-[#686258]">
                  {link.domain}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className="p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#686258]">
            <div className="flex items-center gap-2">
              {link.faviconUrl && !faviconError ? (
                <img
                  src={link.faviconUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setFaviconError(true)}
                  className="h-4 w-4 rounded-xs object-contain"
                />
              ) : isYouTube ? (
                <Play className="h-4 w-4 text-[#C83E2B]" />
              ) : (
                <Globe className="h-4 w-4 text-[#2C5248]" />
              )}
              <span className="font-mono">{link.domain}</span>
            </div>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {new Date(link.createdAt).toLocaleDateString("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>

          <h1 className="font-sans text-2xl sm:text-3xl font-bold text-[#1C1B18] leading-tight">
            {link.title}
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-0 rounded-md border border-[#E5DEC9] bg-[#F4EFE4]/60 px-3 py-2 font-mono text-xs text-[#1C1B18] truncate">
              {link.url}
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleCopyUrl()}
              className="border-[#D6CEBE] bg-[#FDFBF7] hover:bg-[#EBE5D8] shrink-0"
            >
              {copied ? (
                <Check className="h-4 w-4 mr-1.5" />
              ) : (
                <Copy className="h-4 w-4 mr-1.5" />
              )}
              {copied ? "Disalin" : "Salin URL"}
            </Button>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({
                className:
                  "bg-[#1C1B18] hover:bg-[#33312B] text-[#FDFBF7] shrink-0",
              })}
            >
              <ExternalLink className="h-4 w-4 mr-1.5" />
              Buka Tautan
            </a>
          </div>

          {(category || linkTags.length > 0) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {category && (
                <Link
                  href={`/kategori/${category.id}`}
                  style={{
                    backgroundColor: category.color,
                    color: getContrastColor(category.color),
                  }}
                  className="inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium border border-black/10"
                >
                  <Icon icon={category.icon} className="h-3.5 w-3.5" />
                  <span>{category.name}</span>
                </Link>
              )}

              {linkTags.map((tag) => (
                <Link
                  key={tag.id}
                  href={`/tag/${tag.id}`}
                  style={{
                    backgroundColor: tag.color,
                    color: getContrastColor(tag.color),
                  }}
                  className="inline-flex items-center rounded-sm px-2.5 py-1 text-xs font-medium border border-black/10"
                >
                  {tag.name}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Perforated Divider */}
        <div className="relative border-t border-dashed border-[#D6CEBE]">
          <span aria-hidden="true" className="ticket-notch-left" />
          <span aria-hidden="true" className="ticket-notch-right" />
        </div>

        {/* Stub Footer */}
        <div
          className="px-5 sm:px-7 py-3.5 flex items-center justify-between gap-4"
          style={{ backgroundColor: isYouTube ? "#FBF3F1" : "#F3F6F4" }}
        >
          <div className="flex items-center gap-3">
            <span
              style={{ color: stubAccent, borderColor: stubAccent }}
              className="inline-flex items-center gap-1.5 border px-2 py-0.5 rounded-xs font-mono text-xs font-semibold tracking-wider"
            >
              {isYouTube ? (
                <Play className="h-3 w-3" />
              ) : (
                <Globe className="h-3 w-3" />
              )}
              {isYouTube ? "YOUTUBE" : "ARTIKEL WEB"}
            </span>
            <span className="font-mono text-xs text-[#686258] tabular-nums">
              {link.serialNumber}
            </span>
          </div>

          <span className="font-mono text-xs text-[#686258] tabular-nums">
            Diperbarui{" "}
            {new Date(link.updatedAt).toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>
      </article>

      <LinkFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        editingLink={link}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Hapus Tautan"
        description={`Tautan "${link.title}" akan dihapus dari arsip Anda.`}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
