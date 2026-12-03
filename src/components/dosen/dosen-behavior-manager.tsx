"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  NotebookPen,
  Pencil,
  Plus,
  Trash2,
  X,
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
import { Table, TableEmpty, Td, Th } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/client/api";
import type {
  BehaviorCategoryValue,
  BehaviorRow,
  DosenStudentRow,
} from "@/lib/dto";
import { formatDate, formatDateTime } from "@/lib/format";

const CATEGORY_LABELS: Record<BehaviorCategoryValue, string> = {
  POSITIF: "Positif",
  PELANGGARAN: "Pelanggaran",
  CATATAN: "Catatan",
};

const CATEGORY_BADGE: Record<
  BehaviorCategoryValue,
  "lime" | "danger" | "white"
> = {
  POSITIF: "lime",
  PELANGGARAN: "danger",
  CATATAN: "white",
};

type BehaviorFormState = {
  studentId: string;
  tanggal: string;
  kategori: BehaviorCategoryValue;
  deskripsi: string;
};

function todayInputValue(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function emptyForm(students: DosenStudentRow[]): BehaviorFormState {
  return {
    studentId: students[0]?.id ?? "",
    tanggal: todayInputValue(),
    kategori: "CATATAN",
    deskripsi: "",
  };
}

function formFromLog(log: BehaviorRow): BehaviorFormState {
  return {
    studentId: log.studentId,
    tanggal: log.tanggal.slice(0, 10),
    kategori: log.kategori,
    deskripsi: log.deskripsi,
  };
}

export function DosenBehaviorManager({
  logs,
  students,
}: {
  logs: BehaviorRow[];
  students: DosenStudentRow[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<BehaviorFormState>(() =>
    emptyForm(students),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const editing = editingId
    ? logs.find((log) => log.id === editingId) ?? null
    : null;

  const counts = useMemo(() => {
    return logs.reduce(
      (total, log) => {
        total[log.kategori] += 1;
        return total;
      },
      { POSITIF: 0, PELANGGARAN: 0, CATATAN: 0 } as Record<
        BehaviorCategoryValue,
        number
      >,
    );
  }, [logs]);

  function update<K extends keyof BehaviorFormState>(
    key: K,
    value: BehaviorFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm(students));
    setError(null);
  }

  function startEdit(log: BehaviorRow) {
    setEditingId(log.id);
    setForm(formFromLog(log));
    setError(null);
    setSuccess(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.tanggal) {
      setError("Tanggal wajib diisi.");
      return;
    }

    const tanggal = new Date(`${form.tanggal}T00:00:00Z`);

    if (Number.isNaN(tanggal.getTime())) {
      setError("Tanggal tidak valid.");
      return;
    }

    const deskripsi = form.deskripsi.trim();

    if (deskripsi.length < 3) {
      setError("Deskripsi minimal 3 karakter.");
      return;
    }

    const payload = {
      tanggal: tanggal.toISOString(),
      kategori: form.kategori,
      deskripsi,
    };

    if (!editingId && !form.studentId) {
      setError("Pilih mahasiswa terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);

    const result = await apiFetch<{ id: string }>(
      editingId ? `/api/dosen/behavior/${editingId}` : "/api/dosen/behavior",
      {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify(
          editingId ? payload : { ...payload, studentId: form.studentId },
        ),
      },
    );

    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess(
      editingId
        ? "Catatan perilaku diperbarui."
        : "Catatan perilaku baru disimpan.",
    );
    setEditingId(null);
    setForm(emptyForm(students));
    router.refresh();
  }

  async function removeLog(log: BehaviorRow) {
    if (
      !window.confirm(
        `Hapus catatan ${CATEGORY_LABELS[log.kategori]} untuk ${log.studentNama}?`,
      )
    ) {
      return;
    }

    setError(null);
    setSuccess(null);
    setBusyId(log.id);

    const result = await apiFetch<{ deleted: boolean }>(
      `/api/dosen/behavior/${log.id}`,
      { method: "DELETE" },
    );

    setBusyId(null);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    if (editingId === log.id) {
      setEditingId(null);
      setForm(emptyForm(students));
    }

    setSuccess("Catatan perilaku dihapus.");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
        <Card className="h-fit">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle>
                  {editing ? "Edit catatan" : "Catat perilaku"}
                </CardTitle>
                <CardDescription>
                  Catatan selalu tersimpan atas nama dosen yang sedang login.
                  Mahasiswa hanya dapat membacanya.
                </CardDescription>
              </div>
              {editing ? (
                <button
                  type="button"
                  onClick={resetForm}
                  aria-label="Batal edit"
                  className={buttonStyles({
                    variant: "outline",
                    size: "icon",
                    className: "h-8 w-8 shrink-0 rounded-lg",
                  })}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <Label htmlFor="behavior-student">Mahasiswa</Label>
                <Select
                  id="behavior-student"
                  value={form.studentId}
                  onChange={(event) =>
                    update("studentId", event.target.value)
                  }
                  disabled={Boolean(editing)}
                  required
                >
                  <option value="">Pilih mahasiswa</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.nama} — {student.nim}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="behavior-date">Tanggal</Label>
                  <Input
                    id="behavior-date"
                    type="date"
                    value={form.tanggal}
                    onChange={(event) =>
                      update("tanggal", event.target.value)
                    }
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="behavior-category">Kategori</Label>
                  <Select
                    id="behavior-category"
                    value={form.kategori}
                    onChange={(event) =>
                      update(
                        "kategori",
                        event.target.value as BehaviorCategoryValue,
                      )
                    }
                  >
                    {(
                      Object.keys(CATEGORY_LABELS) as BehaviorCategoryValue[]
                    ).map((category) => (
                      <option key={category} value={category}>
                        {CATEGORY_LABELS[category]}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="behavior-description">Deskripsi</Label>
                <Textarea
                  id="behavior-description"
                  value={form.deskripsi}
                  onChange={(event) =>
                    update("deskripsi", event.target.value)
                  }
                  placeholder="Tuliskan kejadian secara singkat dan objektif…"
                  maxLength={500}
                  required
                />
                <p className="mt-1.5 text-right font-mono text-[10px] text-ink/35">
                  {form.deskripsi.length}/500
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : editing ? (
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  )}
                  {editing ? "Simpan perubahan" : "Simpan catatan"}
                </Button>
                {editing ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    disabled={isSubmitting}
                  >
                    Batal
                  </Button>
                ) : null}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Catatan yang Anda buat</CardTitle>
                <CardDescription>
                  {logs.length} catatan · {counts.POSITIF} positif ·{" "}
                  {counts.PELANGGARAN} pelanggaran · {counts.CATATAN} catatan
                </CardDescription>
              </div>
              <Badge variant="lime">Hanya milik Anda</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <Table aria-label="Daftar catatan perilaku yang dibuat dosen">
              <thead>
                <tr>
                  <Th>Mahasiswa</Th>
                  <Th>Tanggal</Th>
                  <Th>Kategori</Th>
                  <Th>Deskripsi</Th>
                  <Th className="text-right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <TableEmpty colSpan={5}>
                    Belum ada catatan. Gunakan formulir di samping untuk mulai
                    mencatat.
                  </TableEmpty>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-cream/60">
                      <Td>
                        <p className="text-sm font-bold">{log.studentNama}</p>
                        <p className="font-mono text-[11px] text-ink/45">
                          {log.studentNim}
                        </p>
                      </Td>
                      <Td className="whitespace-nowrap text-xs">
                        {formatDate(log.tanggal)}
                      </Td>
                      <Td>
                        <Badge variant={CATEGORY_BADGE[log.kategori]}>
                          {CATEGORY_LABELS[log.kategori]}
                        </Badge>
                      </Td>
                      <Td>
                        <p className="max-w-[260px] text-xs leading-5 text-ink/70">
                          {log.deskripsi}
                        </p>
                        <p className="mt-0.5 font-mono text-[10px] text-ink/35">
                          dibuat {formatDateTime(log.createdAt)}
                        </p>
                      </Td>
                      <Td>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(log)}
                            aria-label="Edit catatan perilaku"
                            title="Edit catatan"
                            className={buttonStyles({
                              variant: "outline",
                              size: "icon",
                              className: "h-8 w-8 rounded-lg",
                            })}
                          >
                            <Pencil
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeLog(log)}
                            disabled={busyId === log.id}
                            aria-label="Hapus catatan perilaku"
                            title="Hapus catatan"
                            className={buttonStyles({
                              variant: "danger",
                              size: "icon",
                              className: "h-8 w-8 rounded-lg",
                            })}
                          >
                            {busyId === log.id ? (
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        </div>
                      </Td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>

            <p className="mt-3 flex items-center gap-2 text-[11px] text-ink/45">
              <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
              Daftar ini hanya memuat catatan dengan lecturerId dari sesi Anda.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
