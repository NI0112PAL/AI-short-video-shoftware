"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderKanban,
  Sparkles,
  Clapperboard,
  Mic,
  UserCheck,
  Settings,
  Cpu,
  Flame,
} from "lucide-react";

const NAV_ITEMS = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "AI Generator", href: "/generate", icon: Sparkles, badge: "Bulk" },
  { name: "Projects", href: "/projects", icon: FolderKanban },
  { name: "Video Editor", href: "/editor", icon: Clapperboard },
  { name: "Voice Studio", href: "/voices", icon: Mic, badge: "New" },
  { name: "Avatars", href: "/avatars", icon: UserCheck },
  { name: "Diagnostics", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 h-screen bg-[#0a0b10]/95 backdrop-blur-xl border-r border-white/[0.06] flex flex-col justify-between select-none fixed top-0 left-0 z-40">
      <div>
        {/* Brand Header */}
        <Link
          href="/"
          className="h-16 flex items-center px-5 gap-3 border-b border-white/[0.06] hover:bg-white/[0.02] transition-colors"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-purple to-accent-indigo flex items-center justify-center shadow-lg shadow-accent-purple/20 ring-1 ring-white/15">
            <Flame className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="font-semibold text-sm tracking-[-0.01em] text-white leading-none">
              AI Shorts
            </h1>
            <p className="text-[10px] text-studio-400 font-medium tracking-[0.14em] uppercase mt-1 leading-none">
              Studio Pro
            </p>
          </div>
        </Link>

        {/* Navigation Links */}
        <div className="px-3 pt-5">
          <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-studio-500">
            Workspace
          </p>
          <nav className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group relative flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-150 ${
                    isActive
                      ? "bg-white/[0.07] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      : "text-studio-400 hover:text-studio-100 hover:bg-white/[0.035]"
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r-full bg-gradient-to-b from-accent-purple to-accent-indigo" />
                  )}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        isActive ? "text-white" : "text-studio-500 group-hover:text-studio-200"
                      }`}
                    />
                    <span className="truncate">{item.name}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-semibold uppercase tracking-wide border ${
                        isActive
                          ? "bg-accent-purple/20 text-purple-200 border-accent-purple/30"
                          : "bg-white/[0.04] text-studio-400 border-white/[0.06]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom Hardware Status Pill */}
      <div className="p-3.5 border-t border-white/[0.06]">
        <div className="bg-white/[0.025] rounded-xl p-3 border border-white/[0.06]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-medium text-studio-200 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-studio-400" />
              Engine Mode
            </span>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Ready
            </span>
          </div>
          <p className="text-[11px] text-studio-500 leading-snug">
            8 GB RAM Safe · Local FFmpeg
          </p>
        </div>
      </div>
    </aside>
  );
}
