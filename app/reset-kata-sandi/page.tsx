"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthTicketShell } from "@/components/auth-ticket-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/lib/schemas";
import { formatSupabaseAuthError, getSupabaseClient } from "@/lib/supabase";

export default function ResetKataSandiPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      toast.error("Konfigurasi Supabase belum tersedia");
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: values.password,
    });

    if (error) {
      toast.error(formatSupabaseAuthError(error.message));
      return;
    }

    toast.success("Kata sandi diperbarui");
    router.push("/");
  };

  return (
    <AuthTicketShell
      title="Reset Kata Sandi"
      stubCode="AUTH-RESET"
      footer={
        <Link
          href="/login"
          className="text-xs font-medium text-[#1C1B18] underline underline-offset-4"
        >
          Masuk
        </Link>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="reset-password">Kata Sandi Baru</Label>
          <div className="relative">
            <Input
              id="reset-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Minimal 6 karakter"
              className="pr-10 bg-[#F4EFE4]/60 border-[#D6CEBE]"
              {...form.register("password")}
            />
            <button
              type="button"
              aria-label={
                showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"
              }
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#686258] hover:text-[#1C1B18]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {form.formState.errors.password && (
            <p className="text-xs text-[#B93829]">
              {form.formState.errors.password.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reset-confirm-password">Konfirmasi Kata Sandi</Label>
          <Input
            id="reset-confirm-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Ulangi kata sandi baru"
            className="bg-[#F4EFE4]/60 border-[#D6CEBE]"
            {...form.register("confirmPassword")}
          />
          {form.formState.errors.confirmPassword && (
            <p className="text-xs text-[#B93829]">
              {form.formState.errors.confirmPassword.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="w-full bg-[#1C1B18] hover:bg-[#33312B] text-[#FDFBF7] h-10"
        >
          {form.formState.isSubmitting ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <KeyRound className="h-4 w-4 mr-2" />
          )}
          Simpan Kata Sandi
        </Button>
      </form>
    </AuthTicketShell>
  );
}
