"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart2,
  Bookmark,
  Folder,
  Hash,
  LogIn,
  Menu,
  Settings,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSupabaseClient } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const BASE_NAV_ITEMS = [
  { href: "/", label: "Koleksi", icon: Bookmark },
  { href: "/kategori", label: "Kategori", icon: Folder },
  { href: "/tag", label: "Tag", icon: Hash },
  { href: "/analis", label: "Analis", icon: BarChart2 },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
];

function SavaLogo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cn("h-7 w-7 sm:h-8 sm:w-8 shrink-0", className)}
      fill="none"
    >
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#1C1B18" />
      <path
        d="M16 14H48A5 5 0 0 1 53 19V31.5A4.5 4.5 0 0 0 53 40.5V45A5 5 0 0 1 48 50H16A5 5 0 0 1 11 45V40.5A4.5 4.5 0 0 0 11 31.5V19A5 5 0 0 1 16 14Z"
        fill="#FDFBF7"
      />
      <line
        x1="18"
        y1="36"
        x2="46"
        y2="36"
        stroke="#1C1B18"
        strokeOpacity="0.35"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="3 4"
      />
      <rect x="19" y="20.5" width="16" height="4" rx="2" fill="#1C1B18" />
      <rect
        x="19"
        y="27"
        width="10"
        height="3"
        rx="1.5"
        fill="#1C1B18"
        fillOpacity="0.45"
      />
      <circle cx="42.5" cy="24.5" r="4" fill="#C83E2B" />
      <rect
        x="19"
        y="41.5"
        width="12"
        height="3"
        rx="1.5"
        fill="#1C1B18"
        fillOpacity="0.3"
      />
      <rect
        x="35"
        y="41.5"
        width="10"
        height="3"
        rx="1.5"
        fill="#1C1B18"
        fillOpacity="0.7"
      />
    </svg>
  );
}

const PUBLIC_AUTH_ROUTES = [
  "/login",
  "/daftar",
  "/lupa-kata-sandi",
  "/reset-kata-sandi",
  "/verifikasi-email",
  "/auth/callback",
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    void supabase.auth.getSession().then(({ data }) => {
      setIsAuthenticated(Boolean(data.session?.user));
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setIsAuthenticated(Boolean(session?.user));
      },
    );

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const isAuthRoute = PUBLIC_AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  const navItems = isAuthenticated
    ? BASE_NAV_ITEMS
    : [...BASE_NAV_ITEMS, { href: "/login", label: "Masuk", icon: LogIn }];

  const isActive = (href: string) => {
    if (href === "/") {
      return pathname === "/" || pathname.startsWith("/koleksi");
    }
    if (href === "/login") {
      return (
        pathname === "/login" ||
        pathname === "/daftar" ||
        pathname === "/lupa-kata-sandi" ||
        pathname === "/reset-kata-sandi" ||
        pathname === "/verifikasi-email"
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {!isAuthRoute && (
        <header className="sticky top-0 z-40 border-b border-[#DCD4C4] bg-[#F4EFE4]/92 backdrop-blur-sm">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 font-sans text-2xl font-bold tracking-tight text-[#1C1B18] whitespace-nowrap shrink-0"
            >
              <SavaLogo />
              Sava
            </Link>

            <nav
              aria-label="Navigasi Utama"
              className="hidden md:flex items-center gap-6 text-sm font-medium"
            >
              {navItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "py-1 transition-colors whitespace-nowrap shrink-0 border-b-2",
                      active
                        ? "text-[#1C1B18] border-[#1C1B18]"
                        : "text-[#686258] border-transparent hover:text-[#1C1B18] hover:border-[#C8BFA9]",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="md:hidden h-9 w-9 border-[#D6CEBE] bg-[#FDFBF7] text-[#1C1B18]"
              >
                {mobileMenuOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </header>
      )}

      {/* Mobile Slide-Over Drawer Menu */}
      {!isAuthRoute && (
        <div
          className={cn(
            "fixed inset-0 z-50 md:hidden transition-opacity duration-200",
            mobileMenuOpen
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0",
          )}
          aria-hidden={!mobileMenuOpen}
        >
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-[#1C1B18]/30 backdrop-blur-[1px]"
          />
          <aside
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu Navigasi"
            className={cn(
              "absolute inset-y-0 right-0 flex w-72 max-w-[82vw] flex-col border-l border-[#DCD4C4] bg-[#FDFBF7] shadow-xl transition-transform duration-200 ease-out",
              mobileMenuOpen ? "translate-x-0" : "translate-x-full",
            )}
          >
            <div className="flex h-14 items-center justify-between border-b border-dashed border-[#DCD4C4] px-4">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center gap-2.5 font-sans text-xl font-bold tracking-tight text-[#1C1B18]"
              >
                <SavaLogo className="h-7 w-7" />
                Sava
              </Link>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Tutup menu"
                onClick={() => setMobileMenuOpen(false)}
                className="h-8 w-8 border-[#D6CEBE] bg-[#F4EFE4]/60 text-[#1C1B18] hover:bg-[#EBE5D8]"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <nav
              aria-label="Navigasi Mobile"
              className="flex flex-1 flex-col gap-1 overflow-y-auto p-3"
            >
              {navItems.map((item) => {
                const active = isActive(item.href);
                const ItemIcon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-[#1C1B18] text-[#FDFBF7]"
                        : "text-[#686258] hover:bg-[#EBE5D8]/70 hover:text-[#1C1B18]",
                    )}
                  >
                    <ItemIcon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-dashed border-[#DCD4C4] px-4 py-3">
              <p className="font-mono text-[11px] text-[#686258]">
                Sava · Arsip Tautan Digital
              </p>
            </div>
          </aside>
        </div>
      )}

      <main
        className={cn(
          "flex-1 w-full",
          isAuthRoute
            ? "mx-auto max-w-6xl px-4 sm:px-6"
            : "mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8",
        )}
      >
        {children}
      </main>
    </div>
  );
}
