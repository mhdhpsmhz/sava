"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ShieldCheck } from "lucide-react";

interface AuthTicketShellProps {
  title: string;
  stubCode: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthTicketShell({
  title,
  stubCode,
  children,
  footer,
}: AuthTicketShellProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.34,
          ease: "power2.out",
          clearProps: "transform",
        },
      );
    }, cardRef);
    return () => ctx.revert();
  }, []);

  return (
    <div className="min-h-[calc(100vh-9rem)] flex items-center justify-center py-6">
      <div
        ref={cardRef}
        className="auth-ticket-card ticket-cutout-horizontal ticket-surface w-full max-w-md rounded-xl border border-[#DCD4C4] relative"
      >
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h1 className="font-sans text-2xl sm:text-3xl font-bold text-[#1C1B18] tracking-tight">
              {title}
            </h1>
            <Link
              href="/"
              className="font-sans text-lg font-bold text-[#686258] hover:text-[#1C1B18] transition-colors"
            >
              Sava
            </Link>
          </div>

          {children}
        </div>

        <div className="relative border-t border-dashed border-[#D6CEBE]">
          <span aria-hidden="true" className="ticket-notch-left" />
          <span aria-hidden="true" className="ticket-notch-right" />
        </div>

        <div className="px-6 sm:px-8 py-3.5 bg-[#F3F6F4] rounded-b-xl flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 border border-[#2C5248] text-[#2C5248] px-2 py-0.5 rounded-xs font-mono text-[11px] font-semibold tracking-wider">
            <ShieldCheck className="h-3 w-3" />
            {stubCode}
          </span>
          {footer}
        </div>
      </div>
    </div>
  );
}
