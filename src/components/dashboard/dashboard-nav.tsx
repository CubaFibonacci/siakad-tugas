"use client";

import { memo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  GraduationCap,
  History,
  LayoutDashboard,
  Link2,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import type { AppRole } from "@/lib/auth/roles";
import { ROLE_HOME } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href?: string;
  icon: LucideIcon;
  children?: NavItem[];
};

const ADMIN_USERS_NAV: NavItem[] = [
  {
    label: "Kelola Mahasiswa",
    href: "/dashboard/admin/pengguna/mahasiswa",
    icon: GraduationCap,
  },
  {
    label: "Kelola Dosen",
    href: "/dashboard/admin/pengguna/dosen",
    icon: UserRound,
  },
  {
    label: "Kelola Orang Tua",
    href: "/dashboard/admin/pengguna/ortu",
    icon: ShieldCheck,
  },
  {
    label: "Tautan Anak",
    href: "/dashboard/admin/tautan",
    icon: Link2,
  },
];

const NAV_ITEMS: Record<AppRole, NavItem[]> = {
  ADMIN: [
    { label: "Ringkasan", href: "/dashboard/admin", icon: LayoutDashboard },
    {
      label: "Pengguna",
      icon: Users,
      children: ADMIN_USERS_NAV,
    },
    { label: "Keuangan", href: "/dashboard/admin/keuangan", icon: Wallet },
    {
      label: "Akademik",
      href: "/dashboard/admin/akademik",
      icon: GraduationCap,
    },
    {
      label: "Kalender Akademik",
      href: "/dashboard/admin/kalender",
      icon: CalendarDays,
    },
    {
      label: "Kelola Nilai",
      href: "/dashboard/admin/nilai",
      icon: ClipboardList,
    },
    {
      label: "Aktivitas Terbaru",
      href: "/dashboard/admin/aktivitas",
      icon: History,
    },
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

function itemIsActive(item: NavItem, pathname: string, role: AppRole): boolean {
  if (item.children) {
    return item.children.some((child) =>
      itemIsActive(child, pathname, role),
    );
  }

  if (!item.href) {
    return false;
  }

  const isHome = item.href === ROLE_HOME[role];
  return (
    pathname === item.href ||
    (!isHome && pathname.startsWith(`${item.href}/`))
  );
}

function flatItems(items: NavItem[]): NavItem[] {
  return items.flatMap((item) => (item.children ? item.children : [item]));
}

export const DashboardNav = memo(function DashboardNav({
  role,
  orientation = "vertical",
  collapsed = false,
  onNavigate,
}: {
  role: AppRole;
  orientation?: "vertical" | "horizontal";
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const items = NAV_ITEMS[role];
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  if (orientation === "horizontal") {
    return (
      <nav
        aria-label="Navigasi dashboard"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {flatItems(items).map((item) => {
          const isActive = itemIsActive(item, pathname, role);
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href ?? "#"}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-sm font-bold transition-all duration-150",
                isActive
                  ? "border-ink bg-brand shadow-brutal-sm"
                  : "border-transparent text-ink/65 hover:border-ink hover:bg-cream hover:text-ink",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Navigasi dashboard" className="space-y-1.5">
      {items.map((item) => {
        const isActive = itemIsActive(item, pathname, role);
        const Icon = item.icon;

        if (item.children) {
          if (collapsed) {
            const firstChild = item.children[0];
            return (
              <Link
                key={item.label}
                href={firstChild?.href ?? "#"}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                aria-label={item.label}
                title={item.label}
                className={cn(
                  "flex items-center justify-center rounded-xl border-2 px-3 py-2.5 text-sm font-bold transition-all duration-150",
                  isActive
                    ? "border-ink bg-brand shadow-brutal-sm"
                    : "border-transparent text-ink/65 hover:border-ink hover:bg-cream hover:text-ink",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            );
          }

          const isOpen =
            openGroups[item.label] ??
            item.children.some((child) =>
              itemIsActive(child, pathname, role),
            );

          return (
            <div key={item.label} className="space-y-1">
              <button
                type="button"
                onClick={() =>
                  setOpenGroups((current) => ({
                    ...current,
                    [item.label]: !isOpen,
                  }))
                }
                aria-expanded={isOpen}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-sm font-bold transition-all duration-150",
                  isActive
                    ? "border-ink bg-brand/35 text-ink"
                    : "border-transparent text-ink/65 hover:border-ink hover:bg-cream hover:text-ink",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="flex-1 text-left">{item.label}</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 transition-transform",
                    isOpen && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>

              {isOpen ? (
                <div className="ml-3 space-y-1 border-l-2 border-dashed border-ink/15 pl-3">
                  {item.children.map((child) => {
                    const childActive = itemIsActive(child, pathname, role);
                    const ChildIcon = child.icon;
                    return (
                      <Link
                        key={child.label}
                        href={child.href ?? "#"}
                        onClick={onNavigate}
                        aria-current={childActive ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg border-2 px-2.5 py-2 text-xs font-bold transition-all duration-150",
                          childActive
                            ? "border-ink bg-brand shadow-brutal-sm"
                            : "border-transparent text-ink/60 hover:border-ink hover:bg-cream hover:text-ink",
                        )}
                      >
                        <ChildIcon
                          className="h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{child.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        }

        return (
          <Link
            key={item.label}
            href={item.href ?? "#"}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            aria-label={collapsed ? item.label : undefined}
            title={collapsed ? item.label : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-sm font-bold transition-all duration-150",
              collapsed && "justify-center",
              isActive
                ? "border-ink bg-brand shadow-brutal-sm"
                : "border-transparent text-ink/65 hover:border-ink hover:bg-cream hover:text-ink",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {collapsed ? (
              <span className="sr-only">{item.label}</span>
            ) : (
              <span>{item.label}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
});
