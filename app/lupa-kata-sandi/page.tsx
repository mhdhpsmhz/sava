"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { AuthTicketShell } from "@/components/auth-ticket-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "@/lib/schemas";
import { formatSupabaseAuthError, getSupabaseClient } from "@/lib/supabase";

export default function LupaKataSandiPage() {
  const [sentEmail, setSentEmail] = useState<string | null>(null);

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      toast.error("Konfigurasi Supabase belum tersedia");
      return;
    }

    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback?next=/reset-kata-sandi`
        : undefined;

    const { error } = await supabase.auth.resetPasswordForEmail(
      values.email.trim(),
      {
        redirectTo,
      },
    );

    if (error) {
      toast.error(formatSupabaseAuthError(error.message));
      return;
    }

    setSentEmail(values.email.trim());
    toast.success("Tautan pemulihan terkirim");
  };

  return (
    <AuthTicketShell
      title="Lupa Kata Sandi"
      stubCode="AUTH-RECOVER"
      footer={
        <Link
          href="/login"
          className="text-xs font-medium text-[#1C1B18] underline underline-offset-4"
        >
          Kembali ke Masuk
        </Link>
      }
    >
      {sentEmail ? (
        <div className="space-y-4 py-2">
          <div className="flex items-center gap-2.5 text-[#2C5248]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span className="text-sm font-medium">
              Tautan pemulihan dikirim ke{" "}
              <span className="font-mono">{sentEmail}</span>
            </span>
          </div>
          <Link
            href="/login"
            className={buttonVariants({
              variant: "outline",
              className: "w-full border-[#D6CEBE]",
            })}
          >
            Kembali ke Masuk
          </Link>
        </div>
      ) : (
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="forgot-email">Email</Label>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="nama@domain.com"
              className="bg-[#F4EFE4]/60 border-[#D6CEBE]"
              {...form.register("email")}
            />
            {form.formState.errors.email && (
              <p className="text-xs text-[#B93829]">
                {form.formState.errors.email.message}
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
              <Mail className="h-4 w-4 mr-2" />
            )}
            Kirim Tautan Reset
          </Button>
        </form>
      )}
    </AuthTicketShell>
  );
}
