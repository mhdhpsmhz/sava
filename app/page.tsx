"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { CollectionView } from "@/components/collection-view";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export default function KoleksiPage() {
  const router = useRouter();
  const [sessionChecked, setSessionChecked] = useState(!isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let active = true;
    const checkSession = async () => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        router.replace("/daftar");
        return;
      }

      const { data, error } = await supabase.auth.getSession();
      if (!active) return;

      if (error || !data.session?.user) {
        router.replace("/daftar");
        return;
      }

      setSessionChecked(true);
    };

    void checkSession();
    return () => {
      active = false;
    };
  }, [router]);

  if (!sessionChecked) {
    return (
      <div
        className="flex min-h-[60vh] items-center justify-center text-[#686258]"
        aria-label="Memeriksa sesi"
      >
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  return <CollectionView title="Koleksi" />;
}
