"use client";

import { useRouter } from "next/navigation";
import { CalendarRange } from "lucide-react";

import { Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function SemesterFilter({
  basePath,
  semester,
  semesters,
  activeSemester,
  extraQuery = {},
  allowAll = false,
  id = "semester-filter",
  label = "Filter semester",
}: {
  basePath: string;
  semester: number | "all";
  semesters: number[];
  activeSemester?: number;
  extraQuery?: Record<string, string | undefined>;
  allowAll?: boolean;
  id?: string;
  label?: string;
}) {
  const router = useRouter();

  function handleChange(next: string) {
    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(extraQuery)) {
      if (value) {
        params.set(key, value);
      }
    }

    params.set("semester", next);
    router.push(`${basePath}?${params.toString()}`);
  }

  return (
    <div className="w-full max-w-[220px]">
      <Label htmlFor={id} className="flex items-center gap-1.5">
        <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </Label>
      <Select
        id={id}
        value={String(semester)}
        onChange={(event) => handleChange(event.target.value)}
      >
        {allowAll ? <option value="all">Semua semester</option> : null}
        {semesters.map((option) => (
          <option key={option} value={option}>
            Semester {option}
            {option === (activeSemester ?? semesters[semesters.length - 1])
              ? " (aktif)"
              : ""}
          </option>
        ))}
      </Select>
    </div>
  );
}
