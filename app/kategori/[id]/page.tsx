"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Icon } from "@iconify/react";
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
import { IconifyPicker } from "@/components/iconify-picker";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CollectionView } from "@/components/collection-view";
import { categoryFormSchema, type CategoryFormValues } from "@/lib/schemas";
import { getContrastColor } from "@/lib/sava-logic";
import { useCategoriesQuery, useSavaMutations } from "@/hooks/use-sava-queries";
import { useSavaStore } from "@/store/sava-store";

export default function CategoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: categories = [] } = useCategoriesQuery();
  const { updateCategoryMutation, deleteCategoryMutation } = useSavaMutations();
  const confirmBeforeDelete = useSavaStore(
    (s) => s.settings.confirmBeforeDelete,
  );

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const category = useMemo(
    () => categories.find((c) => c.id === id),
    [categories, id],
  );

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      icon: "lucide:folder",
      color: "#EAE3D5",
    },
  });

  const categoryId = category?.id ?? null;

  useEffect(() => {
    if (category && editOpen) {
      form.reset({
        name: category.name,
        icon: category.icon,
        color: category.color,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, editOpen]);

  if (!category) {
    return (
      <div className="ticket-surface rounded-lg border border-dashed border-[#D6CEBE] py-16 px-6 text-center space-y-4">
        <p className="text-base font-medium text-[#1C1B18]">
          Kategori tidak ditemukan
        </p>
        <Link
          href="/kategori"
          className={buttonVariants({
            variant: "outline",
            className: "border-[#D6CEBE]",
          })}
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Kembali ke Kategori
        </Link>
      </div>
    );
  }

  const ink = getContrastColor(category.color);
  const watchedIcon = form.watch("icon");
  const watchedColor = form.watch("color");

  const handleSaveEdit = async (values: CategoryFormValues) => {
    await updateCategoryMutation.mutateAsync({
      id: category.id,
      ...values,
    });
    toast.success("Kategori diperbarui");
    setEditOpen(false);
  };

  const handleDelete = async () => {
    await deleteCategoryMutation.mutateAsync(category.id);
    toast.success("Kategori dihapus");
    router.push("/kategori");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/kategori"
          className={buttonVariants({
            variant: "ghost",
            className:
              "text-[#686258] hover:text-[#1C1B18] hover:bg-[#EBE5D8] -ml-2",
          })}
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Kategori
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

      {/* Category Banner */}
      <div
        style={{ backgroundColor: category.color, color: ink }}
        className="rounded-xl border border-black/12 p-6 flex items-center gap-4"
      >
        <div className="h-12 w-12 rounded-lg flex items-center justify-center border border-current/15 bg-black/5 shrink-0">
          <Icon icon={category.icon} className="h-6 w-6" />
        </div>
        <h1 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight">
          {category.name}
        </h1>
      </div>

      {/* Related Links using exact CollectionView layout */}
      <CollectionView lockedCategoryId={category.id} hideHeader />

      {/* Edit Category Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="category-edit-dialog-card ticket-cutout-horizontal overflow-hidden bg-[#FDFBF7] border border-[#DCD4C4] text-[#1C1B18] ring-0 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-sans text-xl">
              Edit Kategori
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleSaveEdit)} className="pt-1">
            <div className="space-y-4 pb-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-cat-name">Nama Kategori</Label>
                <Input
                  id="edit-cat-name"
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
                <Label>Ikon Iconify</Label>
                <IconifyPicker
                  value={watchedIcon}
                  onChange={(iconName) =>
                    form.setValue("icon", iconName, { shouldValidate: true })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-cat-color">Warna Kategori</Label>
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
                    id="edit-cat-color"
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
        title="Hapus Kategori"
        description={`Kategori "${category.name}" akan dihapus. Tautan di dalamnya tetap tersimpan tanpa kategori.`}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
