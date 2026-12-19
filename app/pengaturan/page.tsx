"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Download,
  LogIn,
  LogOut,
  RefreshCw,
  Smartphone,
  Trash2,
  Upload,
  User,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { useSavaStore } from "@/store/sava-store";
import type { CardDensity, Category, SavedLink, Tag } from "@/lib/types";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const CARD_DENSITY_OPTIONS: Array<{
  value: CardDensity;
  label: string;
}> = [
  { value: "comfortable", label: "Nyaman" },
  { value: "balanced", label: "Seimbang" },
  { value: "compact", label: "Ringkas" },
];

export default function PengaturanPage() {
  const router = useRouter();
  const {
    links,
    categories,
    tags,
    settings,
    updateSettings,
    saveProfileNameToSupabase,
    importArchiveData,
    clearAllData,
    syncFromSupabase,
  } = useSavaStore();

  const [supabaseUserEmail, setSupabaseUserEmail] = useState<string | null>(
    null,
  );
  const [supabaseUserId, setSupabaseUserId] = useState<string | null>(null);
  const [profileNameDraft, setProfileNameDraft] = useState(
    settings.profileName,
  );
  const [profileNameEdited, setProfileNameEdited] = useState(false);
  const [isAccountSyncing, setIsAccountSyncing] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isAppInstalled, setIsAppInstalled] = useState(false);
  const [isIosDevice, setIsIosDevice] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!profileNameEdited) setProfileNameDraft(settings.profileName);
  }, [settings.profileName, profileNameEdited]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setSupabaseUserEmail(data.user.email ?? null);
        setSupabaseUserId(data.user.id);
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSupabaseUserEmail(session?.user?.email ?? null);
      setSupabaseUserId(session?.user?.id ?? null);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
    setIsAppInstalled(standalone);
    setIsIosDevice(/iPad|iPhone|iPod/.test(window.navigator.userAgent));

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setIsAppInstalled(true);
      toast.success("Sava berhasil dipasang");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") {
      setInstallPrompt(null);
    }
  };

  const handleSupabaseSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    toast.success("Keluar dari akun");
    router.replace("/login");
  };

  const handleAccountSync = async () => {
    if (!supabaseUserId || isAccountSyncing) return;
    setIsAccountSyncing(true);
    try {
      await saveProfileNameToSupabase(supabaseUserId, profileNameDraft.trim());
      setProfileNameDraft(profileNameDraft.trim());
      setProfileNameEdited(false);
      const didSync = await syncFromSupabase(supabaseUserId);
      if (!didSync) {
        toast.error(
          "Nama profil tersimpan, tetapi data arsip gagal dimuat dari Supabase.",
        );
        return;
      }
      toast.success("Nama dan data arsip berhasil disinkronkan");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal menyinkronkan akun",
      );
    } finally {
      setIsAccountSyncing(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      links,
      categories,
      tags,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sava-arsip-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Arsip diekspor");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        links?: SavedLink[];
        categories?: Category[];
        tags?: Tag[];
      };
      importArchiveData(parsed);
      toast.success("Data arsip diimpor");
    } catch {
      toast.error("File JSON tidak valid");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <h1 className="font-sans text-2xl sm:text-3xl font-bold text-[#1C1B18] tracking-tight">
        Pengaturan
      </h1>

      {/* Akun & Sinkronisasi */}
      <section className="ticket-surface rounded-lg border border-[#DCD4C4] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-[#686258]" />
          <h2 className="text-base font-semibold text-[#1C1B18]">Akun</h2>
        </div>

        {isSupabaseConfigured ? (
          supabaseUserEmail ? (
            <div className="space-y-4 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  {settings.profileName && (
                    <p className="text-sm font-medium text-[#1C1B18]">
                      {settings.profileName}
                    </p>
                  )}
                  <p className="font-mono text-xs text-[#686258]">
                    {supabaseUserEmail}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleSupabaseSignOut()}
                    className="border-[#D6CEBE] text-[#B93829]"
                  >
                    <LogOut className="h-4 w-4 mr-1.5" />
                    Keluar
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-end">
                <div className="max-w-sm flex-1 space-y-1.5">
                  <Label htmlFor="profile-name">Nama Tampilan</Label>
                  <Input
                    id="profile-name"
                    type="text"
                    value={profileNameDraft}
                    onChange={(e) => {
                      setProfileNameDraft(e.target.value);
                      setProfileNameEdited(true);
                    }}
                    placeholder="Nama Anda"
                    className="bg-[#F4EFE4]/60 border-[#D6CEBE]"
                    maxLength={80}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleAccountSync()}
                  disabled={!supabaseUserId || isAccountSyncing}
                  className="w-full border-[#D6CEBE] sm:w-auto"
                >
                  <RefreshCw
                    className={`mr-1.5 h-4 w-4 ${isAccountSyncing ? "animate-spin" : ""}`}
                  />
                  {isAccountSyncing
                    ? "Menyinkronkan..."
                    : "Sinkronkan"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/login"
                className={buttonVariants({
                  className: "bg-[#1C1B18] hover:bg-[#33312B] text-[#FDFBF7]",
                })}
              >
                <LogIn className="h-4 w-4 mr-1.5" />
                Masuk
              </Link>
              <Link
                href="/daftar"
                className={buttonVariants({
                  variant: "outline",
                  className: "border-[#D6CEBE] bg-[#FDFBF7] hover:bg-[#EBE5D8]",
                })}
              >
                <UserPlus className="h-4 w-4 mr-1.5" />
                Daftar Akun
              </Link>
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Nama Arsip</Label>
              <Input
                id="profile-name"
                type="text"
                value={settings.profileName}
                onChange={(e) =>
                  updateSettings({ profileName: e.target.value })
                }
                placeholder="Nama Anda"
                className="bg-[#F4EFE4]/60 border-[#D6CEBE]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-email">Email</Label>
              <Input
                id="profile-email"
                type="email"
                value={settings.profileEmail}
                onChange={(e) =>
                  updateSettings({ profileEmail: e.target.value })
                }
                placeholder="email@contoh.com"
                className="bg-[#F4EFE4]/60 border-[#D6CEBE]"
              />
            </div>
          </div>
        )}
      </section>

      {/* Preferensi */}
      <section className="ticket-surface rounded-lg border border-[#DCD4C4] p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#1C1B18]">Preferensi</h2>

        <div className="space-y-4 divide-y divide-dashed divide-[#DCD4C4]">
          <div className="flex items-center justify-between gap-4 pt-1">
            <Label
              htmlFor="pref-autofetch"
              className="text-sm font-medium text-[#1C1B18] cursor-pointer"
            >
              Ambil metadata URL otomatis
            </Label>
            <Switch
              id="pref-autofetch"
              checked={settings.autoFetchMetadata}
              onCheckedChange={(val) =>
                updateSettings({ autoFetchMetadata: val })
              }
            />
          </div>

          <div className="flex items-center justify-between gap-4 pt-4">
            <Label
              htmlFor="pref-confirm-del"
              className="text-sm font-medium text-[#1C1B18] cursor-pointer"
            >
              Konfirmasi sebelum menghapus
            </Label>
            <Switch
              id="pref-confirm-del"
              checked={settings.confirmBeforeDelete}
              onCheckedChange={(val) =>
                updateSettings({ confirmBeforeDelete: val })
              }
            />
          </div>

          <div className="flex flex-col gap-2.5 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <span
              id="pref-card-density-label"
              className="text-sm font-medium text-[#1C1B18]"
            >
              Kepadatan kartu
            </span>
            <div
              className="inline-flex w-fit shrink-0 items-center gap-0.5 rounded-lg border border-[#DCD4C4] bg-[#F4EFE4]/70 p-0.5"
              role="radiogroup"
              aria-labelledby="pref-card-density-label"
            >
              {CARD_DENSITY_OPTIONS.map((option) => {
                const selected = settings.cardDensity === option.value;
                return (
                  <label
                    key={option.value}
                    className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors select-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#1C1B18]/40 has-[:focus-visible]:ring-offset-1 ${
                      selected
                        ? "bg-[#1C1B18] text-[#FDFBF7]"
                        : "text-[#686258] hover:text-[#1C1B18]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="card-density"
                      value={option.value}
                      checked={selected}
                      onChange={() =>
                        updateSettings({ cardDensity: option.value })
                      }
                      className="sr-only"
                    />
                    {option.label}
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Manajemen Data */}
      <section className="ticket-surface rounded-lg border border-[#DCD4C4] p-5 space-y-4">
        <h2 className="text-base font-semibold text-[#1C1B18]">Data Arsip</h2>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleExportJson}
            className="border-[#D6CEBE] bg-[#FDFBF7] hover:bg-[#EBE5D8]"
          >
            <Download className="h-4 w-4 mr-1.5" />
            Ekspor JSON
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            className="border-[#D6CEBE] bg-[#FDFBF7] hover:bg-[#EBE5D8]"
          >
            <Upload className="h-4 w-4 mr-1.5" />
            Impor JSON
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setClearConfirmOpen(true)}
            className="border-[#D6CEBE] bg-[#FDFBF7] text-[#B93829] hover:bg-[#B93829]/10 hover:text-[#B93829]"
          >
            <Trash2 className="h-4 w-4 mr-1.5" />
            Hapus Semua Data
          </Button>
        </div>
      </section>

      {/* Install Aplikasi (PWA) */}
      <section className="ticket-surface rounded-lg border border-[#DCD4C4] p-5 space-y-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-[#1C1B18]">
          <Smartphone className="h-4 w-4 text-[#686258]" />
          Aplikasi
        </h2>

        {isAppInstalled ? (
          <p className="text-sm text-[#686258]">
            Sava sudah terpasang di perangkat ini.
          </p>
        ) : installPrompt ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#686258]">
              Pasang Sava agar bisa dibuka langsung dari layar utama seperti
              aplikasi.
            </p>
            <Button
              type="button"
              onClick={() => void handleInstallApp()}
              className="bg-[#1C1B18] text-[#FDFBF7] hover:bg-[#33312B]"
            >
              <Download className="h-4 w-4 mr-1.5" />
              Install Sava
            </Button>
          </div>
        ) : isIosDevice ? (
          <p className="text-sm text-[#686258]">
            Di Safari iPhone/iPad, ketuk tombol{" "}
            <span className="font-medium text-[#1C1B18]">Share</span> lalu pilih{" "}
            <span className="font-medium text-[#1C1B18]">
              Tambah ke Layar Utama
            </span>
            .
          </p>
        ) : (
          <p className="text-sm text-[#686258]">
            Pasang Sava langsung dari menu browser (ikon install di address bar
            atau{" "}
            <span className="font-medium text-[#1C1B18]">
              Tambahkan ke layar utama
            </span>
            ).
          </p>
        )}
      </section>

      <ConfirmDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="Hapus Semua Data"
        description="Seluruh tautan, kategori, dan tag yang tersimpan akan dihapus secara permanen."
        confirmLabel="Hapus Semua"
        onConfirm={() => {
          clearAllData();
          toast.success("Semua data dihapus");
          setClearConfirmOpen(false);
        }}
      />
    </div>
  );
}
