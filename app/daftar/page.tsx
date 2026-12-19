"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { AuthTicketShell } from "@/components/auth-ticket-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { registerSchema, type RegisterFormValues } from "@/lib/schemas";
import { formatSupabaseAuthError, getSupabaseClient } from "@/lib/supabase";
import { useSavaStore } from "@/store/sava-store";

export default function DaftarPage() {
  const router = useRouter();
  const syncFromSupabase = useSavaStore((s) => s.syncFromSupabase);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      toast.error("Konfigurasi Supabase belum tersedia");
      return;
    }

    const emailRedirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback`
        : undefined;

    const { data, error } = await supabase.auth.signUp({
      email: values.email.trim(),
      password: values.password,
      options: {
        data: {
          full_name: values.fullName.trim(),
        },
        emailRedirectTo,
      },
    });

    if (error) {
      toast.error(formatSupabaseAuthError(error.message));
      return;
    }

    if (data.session && data.user) {
      await syncFromSupabase(data.user.id);
      toast.success("Akun berhasil dibuat");
      router.push("/");
      return;
    }

    toast.success("Pendaftaran berhasil");
    router.push(
      `/verifikasi-email?email=${encodeURIComponent(values.email.trim())}`,
    );
  };

  return (
    <AuthTicketShell
      title="Daftar Akun"
      stubCode="AUTH-SIGNUP"
      footer={
        <Link
          href="/login"
          className="text-xs font-medium text-[#1C1B18] underline underline-offset-4 hover:text-[#686258]"
        >
          Masuk
        </Link>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="reg-fullname">Nama Lengkap</Label>
          <Input
            id="reg-fullname"
            type="text"
            autoComplete="name"
            placeholder="Nama Anda"
            className="bg-[#F4EFE4]/60 border-[#D6CEBE]"
            {...form.register("fullName")}
          />
          {form.formState.errors.fullName && (
            <p className="text-xs text-[#B93829]">
              {form.formState.errors.fullName.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reg-email">Email</Label>
          <Input
            id="reg-email"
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

        <div className="space-y-1.5">
          <Label htmlFor="reg-password">Kata Sandi</Label>
          <div className="relative">
            <Input
              id="reg-password"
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
          <Label htmlFor="reg-confirm-password">Konfirmasi Kata Sandi</Label>
          <Input
            id="reg-confirm-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Ulangi kata sandi"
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
            <UserPlus className="h-4 w-4 mr-2" />
          )}
          Daftar Akun
        </Button>

        <div className="pt-1 text-center text-xs text-[#686258]">
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="font-medium text-[#1C1B18] underline underline-offset-4"
          >
            Masuk
          </Link>
        </div>
      </form>
    </AuthTicketShell>
  );
}
