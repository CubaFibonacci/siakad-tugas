"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap, Loader2, Wallet } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Table, TableEmpty, Td, Th } from "@/components/ui/table";
import { apiFetch } from "@/lib/client/api";
import type {
  StudentFundingRow,
  StudentFundingTypeValue,
} from "@/lib/dto";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

const FUNDING_LABELS: Record<StudentFundingTypeValue, string> = {
  BEASISWA: "Beasiswa",
  MANDIRI: "Mandiri",
};

type FundingFilter = "ALL" | StudentFundingTypeValue;

const FILTERS: Array<{ value: FundingFilter; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "BEASISWA", label: "Beasiswa" },
  { value: "MANDIRI", label: "Mandiri" },
];

export function AdminFundingManager({
  students,
}: {
  students: StudentFundingRow[];
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<FundingFilter>("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      ALL: students.length,
      BEASISWA: students.filter((student) => student.fundingType === "BEASISWA")
        .length,
      MANDIRI: students.filter((student) => student.fundingType === "MANDIRI")
        .length,
    }),
    [students],
  );

  const filtered = useMemo(
    () =>
      filter === "ALL"
        ? students
        : students.filter((student) => student.fundingType === filter),
    [filter, students],
  );

  async function updateFunding(
    student: StudentFundingRow,
    fundingType: StudentFundingTypeValue,
  ) {
    if (fundingType === student.fundingType) {
      return;
    }

    setError(null);
    setSuccess(null);
    setBusyId(student.id);

    const result = await apiFetch<{ id: string; fundingType: string }>(
      `/api/admin/students/${student.id}/funding`,
      {
        method: "PATCH",
        body: JSON.stringify({ fundingType }),
      },
    );

    setBusyId(null);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess(
      `Pembiayaan ${student.nama} diubah menjadi ${FUNDING_LABELS[fundingType]}.`,
    );
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-[10px] font-bold tracking-[0.16em] text-ink/45 uppercase">
            Total mahasiswa
          </p>
          <p className="mt-1 flex items-center gap-2 font-display text-2xl">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
            {counts.ALL}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-bold tracking-[0.16em] text-ink/45 uppercase">
            Penerima beasiswa
          </p>
          <p className="mt-1 font-display text-2xl text-brand-strong">
            {counts.BEASISWA}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] font-bold tracking-[0.16em] text-ink/45 uppercase">
            Jalur mandiri
          </p>
          <p className="mt-1 font-display text-2xl">{counts.MANDIRI}</p>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Pembiayaan mahasiswa</CardTitle>
              <p className="mt-1 text-xs leading-5 text-ink/55">
                Kelompokkan mahasiswa penerima beasiswa dan jalur mandiri.
                Perubahan langsung tersimpan ke profil mahasiswa.
              </p>
            </div>
            <Badge variant="purple">
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              {filtered.length} mahasiswa
            </Badge>
          </div>

          <div
            role="tablist"
            aria-label="Filter pembiayaan"
            className="mt-4 flex flex-wrap gap-1.5"
          >
            {FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={filter === item.value}
                onClick={() => setFilter(item.value)}
                className={cn(
                  "rounded-lg border-2 px-3 py-1.5 text-xs font-bold transition-colors",
                  filter === item.value
                    ? "border-ink bg-brand shadow-brutal-sm"
                    : "border-ink/20 bg-white text-ink/60 hover:border-ink hover:text-ink",
                )}
              >
                {item.label} ({counts[item.value]})
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent>
          <Table aria-label="Daftar pembiayaan mahasiswa">
            <thead>
              <tr>
                <Th>Mahasiswa</Th>
                <Th>Prodi</Th>
                <Th>Smt</Th>
                <Th>Pembiayaan</Th>
                <Th>Tagihan</Th>
                <Th className="text-right">Ubah</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <TableEmpty colSpan={6}>
                  Tidak ada mahasiswa pada filter ini.
                </TableEmpty>
              ) : (
                filtered.map((student) => (
                  <tr key={student.id} className="hover:bg-cream/60">
                    <Td>
                      <p className="text-sm font-bold">{student.nama}</p>
                      <p className="font-mono text-[11px] text-ink/45">
                        {student.nim}
                      </p>
                    </Td>
                    <Td className="text-xs font-medium">{student.prodi}</Td>
                    <Td className="text-xs font-bold">{student.semester}</Td>
                    <Td>
                      <Badge
                        variant={
                          student.fundingType === "BEASISWA" ? "lime" : "white"
                        }
                      >
                        {FUNDING_LABELS[student.fundingType]}
                      </Badge>
                    </Td>
                    <Td>
                      <p className="text-xs font-bold">
                        {formatCurrency(student.totalTagihan)}
                      </p>
                      <p className="text-[11px] text-ink/45">
                        dibayar {formatCurrency(student.totalDibayar)}
                      </p>
                    </Td>
                    <Td>
                      <div className="flex items-center justify-end gap-2">
                        {busyId === student.id ? (
                          <Loader2
                            className="h-4 w-4 animate-spin text-ink/50"
                            aria-hidden="true"
                          />
                        ) : null}
                        <Select
                          aria-label={`Ubah pembiayaan ${student.nama}`}
                          value={student.fundingType}
                          disabled={busyId === student.id}
                          onChange={(event) =>
                            updateFunding(
                              student,
                              event.target.value as StudentFundingTypeValue,
                            )
                          }
                          className="h-9 w-36 rounded-lg text-xs"
                        >
                          <option value="BEASISWA">Beasiswa</option>
                          <option value="MANDIRI">Mandiri</option>
                        </Select>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
