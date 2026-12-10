"use client";

import { memo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  GraduationCap,
  History,
  LayoutDashboard,
  Link2,
  MessageSquareText,
  NotebookPen,
  School,
  ShieldCheck,
  UserRound,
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

const NAV_ITEMS: Record<AppRole, NavItem[]> = {
  ADMIN: [
    { label: "Ringkasan", href: "/dashboard/admin", icon: LayoutDashboard },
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
    {
      label: "Akademik",
      href: "/dashboard/admin/akademik",
      icon: BookOpen,
    },
    {
      label: "Mata Kuliah & Kelas",
      href: "/dashboard/admin/mata-kuliah",
      icon: School,
    },
    {
      label: "Kelola Nilai",
      href: "/dashboard/admin/nilai",
      icon: ClipboardList,
    },
    {
      label: "Kelola Keuangan",
      href: "/dashboard/admin/keuangan",
      icon: Wallet,
    },
    {
      label: "Pembiayaan Mahasiswa",
      href: "/dashboard/admin/pembiayaan",
      icon: GraduationCap,
    },
    {
      label: "Event & Kalender Akademik",
      href: "/dashboard/admin/kalender",
      icon: CalendarDays,
    },
    {
      label: "Aktivitas Terbaru",
      href: "/dashboard/admin/aktivitas",
      icon: History,
    },
  ],
  DOSEN: [
    { label: "Beranda", href: "/dashboard/dosen", icon: LayoutDashboard },
    { label: "Jadwal Mengajar", href: "/dashboard/dosen/jadwal", icon: Clock },
    { label: "Daftar Kelas", href: "/dashboard/dosen/kelas", icon: BookOpen },
    {
      label: "Absensi Kelas",
      href: "/dashboard/dosen/absensi",
      icon: CheckCircle2,
    },
    {
      label: "Input Nilai",
      href: "/dashboard/dosen/nilai",
      icon: ClipboardList,
    },
    {
      label: "Catatan Perilaku",
      href: "/dashboard/dosen/perilaku",
      icon: MessageSquareText,
    },
    { label: "Tugas", href: "/dashboard/dosen/tugas", icon: NotebookPen },
    {
      label: "Event & Kalender Akademik",
      href: "/dashboard/dosen/kalender",
      icon: CalendarDays,
    },
  ],
  MAHASISWA: [
    {
      label: "Beranda",
      href: "/dashboard/mahasiswa",
      icon: LayoutDashboard,
    },
    {
      label: "Nilai & IPK",
      href: "/dashboard/mahasiswa/nilai",
      icon: BookOpen,
    },
    {
      label: "Absensi",
      href: "/dashboard/mahasiswa/absensi",
      icon: CheckCircle2,
    },
    {
      label: "Event & Kalender Akademik",
      href: "/dashboard/mahasiswa/kalender",
      icon: CalendarDays,
    },
    {
      label: "Keuangan",
      href: "/dashboard/mahasiswa/keuangan",
      icon: Wallet,
    },
    {
      label: "Tugas",
      href: "/dashboard/mahasiswa/tugas",
      icon: NotebookPen,
    },
    {
      label: "Jadwal Kuliah",
      href: "/dashboard/mahasiswa/jadwal",
      icon: Clock,
    },
  ],
  ORTU: [
    { label: "Beranda", href: "/dashboard/ortu", icon: LayoutDashboard },
    { label: "Nilai/Penilaian & IPK", href: "/dashboard/ortu/nilai", icon: BookOpen },
    {
      label: "Absensi",
      href: "/dashboard/ortu/absensi",
      icon: CheckCircle2,
    },
    {
      label: "Event & Kalender Akademik",
      href: "/dashboard/ortu/kalender",
      icon: CalendarDays,
    },
    { label: "Keuangan", href: "/dashboard/ortu/keuangan", icon: Wallet },
    { label: "Tugas", href: "/dashboard/ortu/tugas", icon: NotebookPen },
    { label: "Jadwal Kuliah", href: "/dashboard/ortu/jadwal", icon: Clock },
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
              prefetch={true}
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
                prefetch={true}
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
                        prefetch={true}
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
            prefetch={true}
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
