"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";

interface NavbarProps {
  title?: string;
  subtitle?: string;
  actionButton?: React.ReactNode;
}

export default function Navbar({ title, subtitle, actionButton }: NavbarProps) {
  return (
    <header className="h-16 bg-[#08090d]/80 backdrop-blur-xl border-b border-white/[0.06] px-8 flex items-center justify-between sticky top-0 z-30 ml-64">
      <div className="min-w-0 pr-4">
        <h2 className="text-[15px] font-semibold text-white tracking-[-0.015em] truncate">
          {title || "AI Shorts Studio"}
        </h2>
        {subtitle && (
          <p className="text-[11px] text-studio-400 font-normal truncate mt-0.5">
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {actionButton ? (
          actionButton
        ) : (
          <Link
            href="/generate"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white text-[#090a0f] hover:bg-studio-100 transition-all duration-150 shadow-sm active:scale-[0.98]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>New Short</span>
          </Link>
        )}
      </div>
    </header>
  );
}
