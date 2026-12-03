"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  Loader2,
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
import { apiFetch } from "@/lib/client/api";
import type { DosenStudentRow, GradeRow } from "@/lib/dto";
import { formatDateTime, formatScore } from "@/lib/format";

type GradeFormState = {
  studentId: string;
  mataKuliah: string;
  nilaiAngka: string;
  semester: string;
};

function emptyForm(students: DosenStudentRow[]): GradeFormState {
  return {
    studentId: students[0]?.id ?? "",
    mataKuliah: "",
    nilaiAngka: "",
    semester: "1",
  };
}

function formFromGrade(grade: GradeRow): GradeFormState {
  return {
    studentId: grade.studentId,
    mataKuliah: grade.mataKuliah,
    nilaiAngka: String(grade.nilaiAngka),
    semester: String(grade.semester),
  };
}

function letterVariant(letter: string): "lime" | "purple" | "white" | "danger" {
  if (letter.startsWith("A")) return "lime";
  if (letter.startsWith("B")) return "purple";
  if (letter.startsWith("C")) return "white";
  return "danger";
}

export function DosenGradeManager({
  grades,
  students,
}: {
  grades: GradeRow[];
  students: DosenStudentRow[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<GradeFormState>(() => emptyForm(students));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const editing = editingId
    ? grades.find((grade) => grade.id === editingId) ?? null
    : null;

  const average = useMemo(() => {
    if (grades.length === 0) return null;
    return (
      grades.reduce((total, grade) => total + grade.nilaiAngka, 0) /
      grades.length
    );
  }, [grades]);

  function update<K extends keyof GradeFormState>(
    key: K,
    value: GradeFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm(students));
    setError(null);
  }

  function startEdit(grade: GradeRow) {
    setEditingId(grade.id);
    setForm(formFromGrade(grade));
    setError(null);
    setSuccess(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.mataKuliah.trim()) {
      setError("Mata kuliah wajib diisi.");
      return;
    }
    if (form.nilaiAngka.trim() === "") {
      setError("Nilai angka wajib diisi.");
      return;
    }
    if (form.semester.trim() === "") {
      setError("Semester wajib diisi.");
      return;
    }

    const payload = {
      mataKuliah: form.mataKuliah.trim(),
      nilaiAngka: Number(form.nilaiAngka),
      semester: Number(form.semester),
    };

    if (!Number.isFinite(payload.nilaiAngka) || !Number.isFinite(payload.semester)) {
      setError("Nilai angka dan semester harus berupa angka.");
      return;
    }

    if (!editingId && !form.studentId) {
      setError("Pilih mahasiswa terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);

    const result = await apiFetch<{ id: string }>(
      editingId ? `/api/dosen/grades/${editingId}` : "/api/dosen/grades",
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

    setSuccess(editingId ? "Nilai diperbarui." : "Nilai baru disimpan.");
    setEditingId(null);
    setForm(emptyForm(students));
    router.refresh();
  }

  async function removeGrade(grade: GradeRow) {
    if (
      !window.confirm(
        `Hapus nilai ${grade.mataKuliah} milik ${grade.studentNama}?`,
      )
    ) {
      return;
    }

    setError(null);
    setSuccess(null);
    setBusyId(grade.id);

    const result = await apiFetch<{ deleted: boolean }>(
      `/api/dosen/grades/${grade.id}`,
      { method: "DELETE" },
    );

    setBusyId(null);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    if (editingId === grade.id) {
      setEditingId(null);
      setForm(emptyForm(students));
    }

    setSuccess(`Nilai ${grade.mataKuliah} dihapus.`);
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
                <CardTitle>{editing ? "Edit nilai" : "Input nilai"}</CardTitle>
                <CardDescription>
                  Nilai huruf dihitung otomatis di server. Dosen tidak dapat
                  mengirim nilai huruf atau identitas dosen.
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
                <Label htmlFor="grade-student">Mahasiswa</Label>
                <Select
                  id="grade-student"
                  value={form.studentId}
                  onChange={(event) => update("studentId", event.target.value)}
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

              <div>
                <Label htmlFor="grade-course">Mata kuliah</Label>
                <Input
                  id="grade-course"
                  value={form.mataKuliah}
                  onChange={(event) =>
                    update("mataKuliah", event.target.value)
                  }
                  placeholder="Contoh: Basis Data"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="grade-score">Nilai angka</Label>
                  <Input
                    id="grade-score"
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={form.nilaiAngka}
                    onChange={(event) =>
                      update("nilaiAngka", event.target.value)
                    }
                    placeholder="0–100"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="grade-semester">Semester</Label>
                  <Input
                    id="grade-semester"
                    type="number"
                    min={1}
                    max={14}
                    value={form.semester}
                    onChange={(event) =>
                      update("semester", event.target.value)
                    }
                    required
                  />
                </div>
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
                  {editing ? "Simpan perubahan" : "Simpan nilai"}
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
                <CardTitle>Nilai yang Anda input</CardTitle>
                <CardDescription>
                  {grades.length} nilai · rata-rata{" "}
                  <strong>{formatScore(average)}</strong>
                </CardDescription>
              </div>
              <Badge variant="purple">Hanya milik Anda</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <Table aria-label="Daftar nilai yang diinput dosen">
              <thead>
                <tr>
                  <Th>Mahasiswa</Th>
                  <Th>Mata kuliah</Th>
                  <Th>Smt</Th>
                  <Th>Nilai</Th>
                  <Th>Diperbarui</Th>
                  <Th className="text-right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {grades.length === 0 ? (
                  <TableEmpty colSpan={6}>
                    Belum ada nilai. Gunakan formulir di samping untuk mulai
                    menginput.
                  </TableEmpty>
                ) : (
                  grades.map((grade) => (
                    <tr key={grade.id} className="hover:bg-cream/60">
                      <Td>
                        <p className="text-sm font-bold">{grade.studentNama}</p>
                        <p className="font-mono text-[11px] text-ink/45">
                          {grade.studentNim}
                        </p>
                      </Td>
                      <Td className="text-xs font-medium">
                        {grade.mataKuliah}
                      </Td>
                      <Td className="text-xs font-bold">{grade.semester}</Td>
                      <Td>
                        <span className="flex items-center gap-2">
                          <span className="text-sm font-bold">
                            {grade.nilaiAngka}
                          </span>
                          <Badge variant={letterVariant(grade.nilaiHuruf)}>
                            {grade.nilaiHuruf}
                          </Badge>
                        </span>
                      </Td>
                      <Td className="text-[11px] text-ink/50">
                        {formatDateTime(grade.updatedAt)}
                      </Td>
                      <Td>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(grade)}
                            aria-label={`Edit nilai ${grade.mataKuliah}`}
                            title="Edit nilai"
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
                            onClick={() => removeGrade(grade)}
                            disabled={busyId === grade.id}
                            aria-label={`Hapus nilai ${grade.mataKuliah}`}
                            title="Hapus nilai"
                            className={buttonStyles({
                              variant: "danger",
                              size: "icon",
                              className: "h-8 w-8 rounded-lg",
                            })}
                          >
                            {busyId === grade.id ? (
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
              <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
              Daftar ini hanya memuat nilai dengan lecturerId dari sesi Anda.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
