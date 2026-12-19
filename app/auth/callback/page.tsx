"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";
import { AuthTicketShell } from "@/components/auth-ticket-shell";
import { buttonVariants } from "@/components/ui/button";
import { getSupabaseClient } from "@/lib/supabase";
import { useSavaStore } from "@/store/sava-store";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const syncFromSupabase = useSavaStore((s) => s.syncFromSupabase);
  const [asyncError, setAsyncError] = useState<string | null>(null);

  const errorDesc = searchParams.get("error_description");
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type");
  const requestedNextPath = searchParams.get("next") ?? "/";
  const nextPath =
    requestedNextPath.startsWith("/") && !requestedNextPath.startsWith("//")
      ? requestedNextPath
      : "/";
  const displayError = errorDesc || asyncError;

  useEffect(() => {
    if (errorDesc) return;

    const supabase = getSupabaseClient();
    if (!supabase) {
      router.replace("/");
      return;
    }

    const run = async () => {
      try {
        let userId: string | undefined;

        if (code) {
          const { data, error } =
            await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
          userId = data.user?.id;
        } else if (tokenHash && otpType) {
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: otpType as EmailOtpType,
          });
          if (error) throw error;
          userId = data.user?.id;
        } else {
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          userId = data.session?.user.id;
          if (!userId) {
            throw new Error(
              "Tautan autentikasi tidak lengkap atau sudah kedaluwarsa.",
            );
          }
        }

        if (userId) await syncFromSupabase(userId);
        router.replace(nextPath);
      } catch (error) {
        setAsyncError(
          error instanceof Error
            ? error.message
            : "Tautan autentikasi tidak dapat diproses.",
        );
      }
    };

    void run();
  }, [code, errorDesc, nextPath, otpType, router, syncFromSupabase, tokenHash]);

  return (
    <AuthTicketShell title="Autentikasi" stubCode="AUTH-CALLBACK">
      {displayError ? (
        <div className="space-y-4">
          <p className="text-sm text-[#B93829]">{displayError}</p>
          <Link
            href="/login"
            className={buttonVariants({
              className: "w-full bg-[#1C1B18] text-[#FDFBF7]",
            })}
          >
            Kembali ke Masuk
          </Link>
        </div>
      ) : (
        <div className="py-6 flex items-center justify-center gap-2 text-sm text-[#686258]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Memverifikasi sesi...</span>
        </div>
      )}
    </AuthTicketShell>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={null}>
      <AuthCallbackContent />
    </Suspense>
  );
}
