"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { toast } from "sonner";
import { AuthTicketShell } from "@/components/auth-ticket-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema, type LoginFormValues } from "@/lib/schemas";
import { formatSupabaseAuthError, getSupabaseClient } from "@/lib/supabase";
import { useSavaStore } from "@/store/sava-store";

export default function LoginPage() {
  const router = useRouter();
  const syncFromSupabase = useSavaStore((s) => s.syncFromSupabase);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      toast.error("Konfigurasi Supabase belum tersedia");
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });

    if (error) {
      toast.error(formatSupabaseAuthError(error.message));
      return;
    }

    if (data.user) {
      await syncFromSupabase(data.user.id);
    }

    toast.success("Berhasil masuk");
    router.push("/");
  };

  return (
    <AuthTicketShell
      title="Masuk"
      stubCode="AUTH-LOGIN"
      footer={
        <Link
          href="/daftar"
          className="text-xs font-medium text-[#1C1B18] underline underline-offset-4 hover:text-[#686258]"
        >
          Daftar Akun
        </Link>
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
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
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="login-password">Kata Sandi</Label>
            <Link
              href="/lupa-kata-sandi"
              className="text-xs text-[#686258] hover:text-[#1C1B18] underline underline-offset-4"
            >
              Lupa kata sandi?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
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

        <Button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="w-full bg-[#1C1B18] hover:bg-[#33312B] text-[#FDFBF7] h-10"
        >
          {form.formState.isSubmitting ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <LogIn className="h-4 w-4 mr-2" />
          )}
          Masuk
        </Button>

        <div className="pt-1 text-center text-xs text-[#686258]">
          Belum punya akun?{" "}
          <Link
            href="/daftar"
            className="font-medium text-[#1C1B18] underline underline-offset-4"
          >
            Daftar Akun
          </Link>
        </div>
      </form>
    </AuthTicketShell>
  );
}
