"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  Link2,
  NotebookPen,
  ScrollText,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { AppRole } from "@/lib/auth/roles";
import { ROLE_HOME } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

const NAV_ITEMS: Record<AppRole, NavItem[]> = {
  ADMIN: [
    { label: "Ringkasan", href: "/dashboard/admin", icon: LayoutDashboard },
    { label: "Pengguna", href: "/dashboard/admin/pengguna", icon: Users },
    { label: "Tautan Anak", href: "/dashboard/admin/tautan", icon: Link2 },
    {
      label: "Akademik",
      href: "/dashboard/admin/akademik",
      icon: GraduationCap,
    },
    { label: "Audit", href: "/dashboard/admin/audit", icon: ScrollText },
  ],
  DOSEN: [
    { label: "Ringkasan", href: "/dashboard/dosen", icon: LayoutDashboard },
    { label: "Mahasiswa", href: "/dashboard/dosen/mahasiswa", icon: Users },
    {
      label: "Input Nilai",
      href: "/dashboard/dosen/nilai",
      icon: ClipboardList,
    },
    { label: "Perilaku", href: "/dashboard/dosen/perilaku", icon: NotebookPen },
  ],
  MAHASISWA: [
    {
      label: "Ringkasan",
      href: "/dashboard/mahasiswa",
      icon: LayoutDashboard,
    },
    {
      label: "Transkrip",
      href: "/dashboard/mahasiswa/transkrip",
      icon: BookOpen,
    },
    {
      label: "Perilaku",
      href: "/dashboard/mahasiswa/perilaku",
      icon: Sparkles,
    },
  ],
  ORTU: [
    { label: "Ringkasan", href: "/dashboard/ortu", icon: LayoutDashboard },
    { label: "Nilai", href: "/dashboard/ortu/nilai", icon: BookOpen },
    { label: "Perilaku", href: "/dashboard/ortu/perilaku", icon: Sparkles },
  ],
};

export function DashboardNav({
  role,
  orientation = "vertical",
}: {
  role: AppRole;
  orientation?: "vertical" | "horizontal";
}) {
  const pathname = usePathname();
  const items = NAV_ITEMS[role];

  return (
    <nav
      aria-label="Navigasi dashboard"
      className={cn(
        orientation === "vertical"
          ? "space-y-1.5"
          : "flex gap-2 overflow-x-auto pb-1",
      )}
    >
      {items.map((item) => {
        const isHome = item.href === ROLE_HOME[role];
        const isActive = Boolean(
          item.href &&
            (pathname === item.href ||
              (!isHome && pathname.startsWith(`${item.href}/`))),
        );
        const Icon = item.icon;

        const content = (
          <>
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </>
        );

        return (
          <Link
            key={item.label}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-sm font-bold transition-all duration-150",
              orientation === "horizontal" && "shrink-0",
              isActive
                ? "border-ink bg-brand shadow-brutal-sm"
                : "border-transparent text-ink/65 hover:border-ink hover:bg-cream hover:text-ink",
            )}
          >
            {content}
          </Link>
        );
      })}
    </nav>
  );
}
