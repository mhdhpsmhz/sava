"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CollectionView } from "@/components/collection-view";
import { tagFormSchema, type TagFormValues } from "@/lib/schemas";
import { getContrastColor } from "@/lib/sava-logic";
import { useSavaMutations, useTagsQuery } from "@/hooks/use-sava-queries";
import { useSavaStore } from "@/store/sava-store";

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

export default function TagDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: tags = [] } = useTagsQuery();
  const { updateTagMutation, deleteTagMutation } = useSavaMutations();
  const confirmBeforeDelete = useSavaStore(
    (s) => s.settings.confirmBeforeDelete,
  );

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const tag = useMemo(() => tags.find((t) => t.id === id), [tags, id]);

  const form = useForm<TagFormValues>({
    resolver: zodResolver(tagFormSchema),
    defaultValues: {
      name: "",
      color: "#EAE3D5",
    },
  });

  const tagId = tag?.id ?? null;

  useEffect(() => {
    if (tag && editOpen) {
      form.reset({
        name: tag.name,
        color: tag.color,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tagId, editOpen]);

  if (!tag) {
    return (
      <div className="ticket-surface rounded-lg border border-dashed border-[#D6CEBE] py-16 px-6 text-center space-y-4">
        <p className="text-base font-medium text-[#1C1B18]">
          Tag tidak ditemukan
        </p>
        <Link
          href="/tag"
          className={buttonVariants({
            variant: "outline",
            className: "border-[#D6CEBE]",
          })}
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Kembali ke Tag
        </Link>
      </div>
    );
  }

  const ink = getContrastColor(tag.color);
  const watchedColor = form.watch("color");

  const handleSaveEdit = async (values: TagFormValues) => {
    await updateTagMutation.mutateAsync({
      id: tag.id,
      ...values,
    });
    toast.success("Tag diperbarui");
    setEditOpen(false);
  };

  const handleDelete = async () => {
    await deleteTagMutation.mutateAsync(tag.id);
    toast.success("Tag dihapus");
    router.push("/tag");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/tag"
          className={buttonVariants({
            variant: "ghost",
            className:
              "text-[#686258] hover:text-[#1C1B18] hover:bg-[#EBE5D8] -ml-2",
          })}
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Tag
        </Link>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setEditOpen(true)}
            className="border-[#D6CEBE] bg-[#FDFBF7] hover:bg-[#EBE5D8]"
          >
            <Pencil className="h-4 w-4 mr-1.5" />
            Edit Tag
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

      {/* Tag Header */}
      <div className="flex flex-wrap items-center gap-3">
        <span
          style={{ backgroundColor: tag.color, color: ink }}
          className="inline-flex items-center rounded-sm border border-black/15 px-4 py-1.5 font-sans text-xl sm:text-2xl font-bold"
        >
          {tag.name}
        </span>
      </div>

      {/* Related Links */}
      <CollectionView lockedTagId={tag.id} hideHeader />

      {/* Edit Tag Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="tag-edit-dialog-card ticket-cutout-horizontal overflow-hidden bg-[#FDFBF7] border border-[#DCD4C4] text-[#1C1B18] ring-0 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-sans text-xl">Edit Tag</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleSaveEdit)} className="pt-1">
            <div className="space-y-4 pb-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-tag-name">Nama Tag</Label>
                <Input
                  id="edit-tag-name"
                  className="bg-[#F4EFE4]/60 border-[#D6CEBE]"
                  {...form.register("name")}
                />
                {form.formState.errors.name && (
                  <p className="text-xs text-[#B93829]">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-tag-color">Warna Tag</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={watchedColor}
                    onChange={(e) =>
                      form.setValue("color", e.target.value, {
                        shouldValidate: true,
                      })
                    }
                    className="h-9 w-10 cursor-pointer rounded-sm border border-[#D6CEBE] bg-transparent p-0.5 shrink-0"
                  />
                  <Input
                    id="edit-tag-color"
                    value={watchedColor}
                    onChange={(e) =>
                      form.setValue("color", e.target.value, {
                        shouldValidate: true,
                      })
                    }
                    className="font-mono text-xs bg-[#F4EFE4]/60 border-[#D6CEBE]"
                  />
                </div>
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  {TAG_SWATCHES.map((swatch) => {
                    const active =
                      watchedColor.toLowerCase() === swatch.toLowerCase();
                    return (
                      <button
                        key={swatch}
                        type="button"
                        aria-label={`Pilih warna tag ${swatch}`}
                        onClick={() =>
                          form.setValue("color", swatch, {
                            shouldValidate: true,
                          })
                        }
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

            <div className="relative -mx-4 h-0">
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 border-t border-dashed border-[#DCD4C4]"
              />
              <span aria-hidden="true" className="ticket-notch-left" />
              <span aria-hidden="true" className="ticket-notch-right" />
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" className="bg-[#1C1B18] text-[#FDFBF7]">
                Simpan
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Hapus Tag"
        description={`Tag "${tag.name}" akan dihapus dari semua tautan terkait.`}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
