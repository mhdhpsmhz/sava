"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { getSupabaseClient } from "@/lib/supabase";
import { useSavaStore } from "@/store/sava-store";

function SupabaseAuthSync() {
  const syncFromSupabase = useSavaStore((s) => s.syncFromSupabase);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    void supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        void syncFromSupabase(data.session.user.id);
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (
          (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") &&
          session?.user
        ) {
          void syncFromSupabase(session.user.id);
        }
      },
    );

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [syncFromSupabase]);

  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <SupabaseAuthSync />
      {children}
      <Toaster position="bottom-right" richColors />
    </QueryClientProvider>
  );
}
