"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Hapus",
  cancelLabel = "Batal",
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="ticket-cutout-corners rounded-none border border-[#DCD4C4] bg-[#FDFBF7] text-[#1C1B18] ring-0">
        <span aria-hidden="true" className="ticket-corner-tl" />
        <span aria-hidden="true" className="ticket-corner-tr" />
        <span aria-hidden="true" className="ticket-corner-bl" />
        <span aria-hidden="true" className="ticket-corner-br" />
        <AlertDialogHeader>
          <AlertDialogTitle className="font-semibold text-[#1C1B18]">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-[#686258] text-sm">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="rounded-none border-[#DCD4C4]">
          <AlertDialogCancel className="border-[#DCD4C4] bg-transparent hover:bg-[#EBE5D8] text-[#1C1B18]">
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-[#B93829] hover:bg-[#9E2E21] text-[#FDFBF7]"
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
