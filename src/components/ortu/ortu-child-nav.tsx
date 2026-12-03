import Link from "next/link";
import { LockKeyhole, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { ChildOption } from "@/lib/dto";
import { cn } from "@/lib/utils";

export function OrtuChildNav({
  students,
  activeId,
  basePath,
}: {
  students: ChildOption[];
  activeId: string | null;
  basePath: string;
}) {
  if (students.length === 0) {
    return null;
  }

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border-2 border-ink bg-white p-3 shadow-brutal-sm">
      <span className="flex items-center gap-1.5 px-1 text-[10px] font-bold tracking-[0.16em] text-ink/45 uppercase">
        <Users className="h-3.5 w-3.5" aria-hidden="true" />
        Pilih anak
      </span>

      {students.map((child) => {
        const isActive = child.id === activeId;
        return (
          <Link
            key={child.id}
            href={`${basePath}?anak=${encodeURIComponent(child.id)}`}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border-2 border-ink px-3 py-1.5 text-xs font-bold transition-colors",
              isActive
                ? "bg-brand shadow-brutal-sm"
                : "bg-white text-ink/65 hover:bg-cream hover:text-ink",
            )}
          >
            {child.nama}
            <span className="font-mono text-[10px] font-medium text-ink/45">
              {child.nim}
            </span>
          </Link>
        );
      })}

      <Badge variant="outline" className="ml-auto">
        <LockKeyhole className="h-3 w-3" aria-hidden="true" />
        Server-verified
      </Badge>
    </div>
  );
}
