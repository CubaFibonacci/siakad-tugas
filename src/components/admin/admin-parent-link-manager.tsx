"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Link2,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { ParentLinkData } from "@/lib/dto";
import { apiFetch } from "@/lib/client/api";
import { formatPhoneDisplay } from "@/lib/phone";

export function AdminParentLinkManager({ data }: { data: ParentLinkData }) {
  const router = useRouter();
  const [parentId, setParentId] = useState(data.parents[0]?.id ?? "");
  const [studentId, setStudentId] = useState("");
  const [confirmRelation, setConfirmRelation] = useState(false);
  const [query, setQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedParent = data.parents.find((parent) => parent.id === parentId);
  const selectedStudent = data.students.find(
    (student) => student.id === studentId,
  );

  const filteredParents = useMemo(() => {
    const needle = query.trim().toLowerCase();

    if (!needle) {
      return data.parents;
    }

    return data.parents.filter((parent) =>
      [parent.nama, parent.email, parent.noHp, ...parent.children.map((child) => `${child.nama} ${child.nim}`)]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [data.parents, query]);

  const linkedStudentIds = new Set(
    selectedParent?.children.map((child) => child.studentId) ?? [],
  );
  const availableStudents = data.students.filter(
    (student) => !linkedStudentIds.has(student.id),
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!parentId || !studentId) {
      setError("Pilih orang tua dan mahasiswa terlebih dahulu.");
      return;
    }

    if (!selectedParent || !selectedStudent) {
      setError("Data yang dipilih tidak ditemukan. Muat ulang halaman.");
      return;
    }

    if (!confirmRelation) {
      setError("Centang konfirmasi bahwa relasi orang tua dan mahasiswa sudah benar.");
      return;
    }

    setIsSubmitting(true);

    const result = await apiFetch<{ parentId: string; studentId: string }>(
      "/api/admin/parent-links",
      {
        method: "POST",
        body: JSON.stringify({
          parentId,
          studentId,
          parentName: selectedParent.nama,
          studentName: selectedStudent.nama,
          confirmRelation: true,
        }),
      },
    );

    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    const student = data.students.find((item) => item.id === studentId);
    setSuccess(
      `Tautan ${selectedParent?.nama ?? "orang tua"} ↔ ${student?.nama ?? "mahasiswa"} dibuat.`,
    );
    setStudentId("");
    setConfirmRelation(false);
    router.refresh();
  }

  async function removeLink(
    targetParentId: string,
    targetStudentId: string,
    label: string,
  ) {
    if (!window.confirm(`Hapus tautan ${label}?`)) {
      return;
    }

    setError(null);
    setSuccess(null);
    setBusyKey(`${targetParentId}:${targetStudentId}`);

    const result = await apiFetch<{ deleted: boolean }>(
      `/api/admin/parent-links/${targetParentId}/${targetStudentId}`,
      { method: "DELETE" },
    );

    setBusyKey(null);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess(`Tautan ${label} dihapus.`);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <Card>
        <CardHeader>
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-lime shadow-brutal-sm">
              <Link2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>Tambah tautan anak</CardTitle>
              <CardDescription>
                Hanya Admin yang dapat menautkan akun orang tua ke mahasiswa.
                Tidak ada penautan mandiri dari sisi orang tua.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="link-parent">Orang tua</Label>
                <Select
                  id="link-parent"
                  value={parentId}
                  onChange={(event) => {
                    setParentId(event.target.value);
                    setStudentId("");
                    setConfirmRelation(false);
                  }}
                  required
                >
                  <option value="">Pilih orang tua</option>
                  {data.parents.map((parent) => (
                    <option key={parent.id} value={parent.id}>
                      {parent.nama} — {parent.email}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label htmlFor="link-student">Mahasiswa</Label>
                <Select
                  id="link-student"
                  value={studentId}
                  onChange={(event) => {
                    setStudentId(event.target.value);
                    setConfirmRelation(false);
                  }}
                  required
                  disabled={!selectedParent || availableStudents.length === 0}
                >
                  <option value="">
                    {availableStudents.length === 0
                      ? "Semua mahasiswa sudah tertaut"
                      : "Pilih mahasiswa"}
                  </option>
                  {availableStudents.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.nama} — {student.nim}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {selectedParent ? (
              <div className="rounded-xl border-2 border-dashed border-ink/20 bg-cream/70 p-3.5">
                <p className="text-[10px] font-bold tracking-[0.16em] text-ink/45 uppercase">
                  Anak tertaut saat ini
                </p>
                {selectedParent.children.length === 0 ? (
                  <p className="mt-1.5 text-xs text-ink/55">
                    Belum ada anak yang tertaut ke akun ini.
                  </p>
                ) : (
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {selectedParent.children.map((child) => (
                      <li key={child.studentId}>
                        <Badge variant="white">
                          {child.nama} · {child.nim}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            {selectedParent && selectedStudent ? (
              <div className="rounded-xl border-2 border-ink bg-lime/25 p-3.5">
                <div className="flex items-start gap-2">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide">
                      Konfirmasi relasi
                    </p>
                    <p className="mt-1 text-xs leading-5 text-ink/70">
                      Anda akan menautkan{" "}
                      <strong>{selectedParent.nama}</strong> (orang tua) dengan{" "}
                      <strong>{selectedStudent.nama}</strong> (
                      {selectedStudent.nim}). Pastikan relasi ini benar sebelum
                      menyimpan.
                    </p>
                  </div>
                </div>
                <label className="mt-3 flex cursor-pointer items-start gap-2 text-xs font-bold">
                  <input
                    type="checkbox"
                    checked={confirmRelation}
                    onChange={(event) =>
                      setConfirmRelation(event.target.checked)
                    }
                    className="mt-0.5 h-4 w-4 rounded border-2 border-ink accent-brand-strong"
                  />
                  Saya sudah memverifikasi bahwa data orang tua dan mahasiswa
                  ini berpasangan dengan benar.
                </label>
              </div>
            ) : null}

            <Button
              type="submit"
              disabled={
                isSubmitting ||
                !parentId ||
                !studentId ||
                !confirmRelation
              }
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              Buat tautan
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Daftar tautan</CardTitle>
              <CardDescription>
                {data.parents.length} orang tua · {data.students.length} mahasiswa.
                Setiap perubahan langsung berlaku pada sesi berikutnya.
              </CardDescription>
            </div>
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari orang tua atau anak…"
                className="pl-9"
                aria-label="Cari tautan"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {filteredParents.length === 0 ? (
            <p className="rounded-xl border-2 border-dashed border-ink/20 bg-cream p-6 text-center text-sm text-ink/50">
              Tidak ada orang tua yang cocok dengan pencarian.
            </p>
          ) : (
            <ul className="space-y-3">
              {filteredParents.map((parent) => (
                <li
                  key={parent.id}
                  className="rounded-xl border-2 border-ink bg-white p-4 shadow-brutal-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-brand font-display text-xs shadow-brutal-sm">
                        {parent.nama.charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-sm font-bold">{parent.nama}</p>
                        <p className="font-mono text-[11px] text-ink/50">
                          {parent.email} · {formatPhoneDisplay(parent.noHp)}
                        </p>
                      </div>
                    </div>
                    <Badge variant={parent.children.length > 0 ? "lime" : "outline"}>
                      {parent.children.length} anak
                    </Badge>
                  </div>

                  <div className="mt-3 border-t-2 border-dashed border-ink/10 pt-3">
                    {parent.children.length === 0 ? (
                      <p className="flex items-center gap-2 text-xs text-ink/45">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Belum ada akses ke data mahasiswa.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {parent.children.map((child) => {
                          const key = `${parent.id}:${child.studentId}`;
                          return (
                            <li
                              key={child.studentId}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-ink/10 bg-cream/60 px-3 py-2"
                            >
                              <span className="flex items-center gap-2 text-xs font-bold">
                                <UserRound
                                  className="h-3.5 w-3.5 text-ink/50"
                                  aria-hidden="true"
                                />
                                {child.nama}
                                <span className="font-mono text-[11px] font-medium text-ink/45">
                                  {child.nim}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  removeLink(
                                    parent.id,
                                    child.studentId,
                                    `${parent.nama} ↔ ${child.nama}`,
                                  )
                                }
                                disabled={busyKey === key}
                                aria-label={`Hapus tautan ${parent.nama} dan ${child.nama}`}
                                className={buttonStyles({
                                  variant: "danger",
                                  size: "sm",
                                  className: "h-7 rounded-lg px-2",
                                })}
                              >
                                {busyKey === key ? (
                                  <Loader2
                                    className="h-3 w-3 animate-spin"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Trash2
                                    className="h-3 w-3"
                                    aria-hidden="true"
                                  />
                                )}
                                Hapus
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
