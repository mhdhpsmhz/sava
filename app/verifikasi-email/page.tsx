"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2, MailCheck, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { AuthTicketShell } from "@/components/auth-ticket-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatSupabaseAuthError, getSupabaseClient } from "@/lib/supabase";

function VerifikasiEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const [resending, setResending] = useState(false);

  const handleResend = async () => {
    if (!email) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
      });
      if (error) {
        toast.error(formatSupabaseAuthError(error.message));
        return;
      }
      toast.success("Email verifikasi dikirim ulang");
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthTicketShell
      title="Verifikasi Email"
      stubCode="AUTH-VERIFY"
      footer={
        <Link
          href="/login"
          className="text-xs font-medium text-[#1C1B18] underline underline-offset-4"
        >
          Masuk
        </Link>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-md border border-[#DCD4C4] bg-[#F4EFE4]/60 p-4">
          <MailCheck className="h-5 w-5 text-[#2C5248] shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm text-[#1C1B18]">
            <p className="font-medium">Periksa kotak masuk Anda</p>
            {email && (
              <p className="font-mono text-xs text-[#686258] break-all">
                {email}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          {email && (
            <Button
              type="button"
              variant="outline"
              disabled={resending}
              onClick={() => void handleResend()}
              className="flex-1 border-[#D6CEBE] bg-[#FDFBF7]"
            >
              {resending ? (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-1.5" />
              )}
              Kirim Ulang
            </Button>
          )}

          <Link
            href="/login"
            className={buttonVariants({
              className:
                "flex-1 bg-[#1C1B18] hover:bg-[#33312B] text-[#FDFBF7]",
            })}
          >
            Lanjut ke Masuk
          </Link>
        </div>
      </div>
    </AuthTicketShell>
  );
}

export default function VerifikasiEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifikasiEmailContent />
    </Suspense>
  );
}
