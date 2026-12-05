"use client";

import { useMemo, useState } from "react";
import { Check, Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type RelationOption = {
  id: string;
  label: string;
  description?: string;
};

export function RelationPicker({
  id,
  label,
  hint,
  placeholder = "Cari nama atau NIM…",
  options,
  selected,
  onChange,
  emptyText = "Belum ada pilihan yang tersedia.",
}: {
  id: string;
  label: string;
  hint?: string;
  placeholder?: string;
  options: RelationOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  emptyText?: string;
}) {
  const [query, setQuery] = useState("");
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const selectedOptions = useMemo(
    () => options.filter((option) => selectedSet.has(option.id)),
    [options, selectedSet],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();

    if (!needle) {
      return options;
    }

    return options.filter((option) =>
      `${option.label} ${option.description ?? ""}`
        .toLowerCase()
        .includes(needle),
    );
  }, [options, query]);

  function toggle(optionId: string) {
    onChange(
      selectedSet.has(optionId)
        ? selected.filter((id) => id !== optionId)
        : [...selected, optionId],
    );
  }

  function remove(optionId: string) {
    onChange(selected.filter((id) => id !== optionId));
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p id={`${id}-label`} className="text-sm font-bold text-ink">
          {label}
        </p>
        <span className="font-mono text-[10px] font-bold text-ink/45">
          {selected.length} dipilih
        </span>
      </div>

      {selectedOptions.length > 0 ? (
        <ul className="mb-2 flex flex-wrap gap-1.5" aria-label="Pilihan aktif">
          {selectedOptions.map((option) => (
            <li key={option.id}>
              <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-brand/35 py-1 pr-1.5 pl-2.5 text-[11px] font-bold shadow-brutal-sm">
                {option.label}
                <button
                  type="button"
                  onClick={() => remove(option.id)}
                  aria-label={`Hapus ${option.label}`}
                  className="rounded-full p-0.5 hover:bg-white/70"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40"
          aria-hidden="true"
        />
        <Input
          id={id}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={placeholder}
          aria-labelledby={`${id}-label`}
          autoComplete="off"
          className="pl-9"
        />
      </div>

      <div className="mt-2 max-h-52 overflow-y-auto rounded-xl border-2 border-ink bg-white shadow-brutal-sm">
        {filtered.length === 0 ? (
          <p className="px-3.5 py-4 text-xs font-medium text-ink/45">
            {query.trim()
              ? "Tidak ada pilihan yang cocok dengan pencarian."
              : emptyText}
          </p>
        ) : (
          <ul className="divide-y-2 divide-dashed divide-ink/10">
            {filtered.map((option) => {
              const active = selectedSet.has(option.id);

              return (
                <li key={option.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={active}
                    onClick={() => toggle(option.id)}
                    className={cn(
                      "flex w-full items-start gap-3 px-3.5 py-2.5 text-left transition-colors",
                      active ? "bg-brand/20" : "hover:bg-cream/70",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 border-ink",
                        active ? "bg-lime" : "bg-white",
                      )}
                    >
                      {active ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : null}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-bold">
                        {option.label}
                      </span>
                      {option.description ? (
                        <span className="mt-0.5 block truncate font-mono text-[10px] text-ink/45">
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {hint ? (
        <p className="mt-1.5 text-[11px] leading-4 text-ink/50">{hint}</p>
      ) : null}
    </div>
  );
}
