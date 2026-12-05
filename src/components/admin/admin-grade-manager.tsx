"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  ClipboardList,
  GraduationCap,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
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
import { toGradeLetter } from "@/lib/academic";
import type {
  GradeRow,
  LecturerOption,
  StudentOption,
} from "@/lib/dto";
import { formatDateTime, formatScore } from "@/lib/format";

type GradeFormState = {
  studentId: string;
  lecturerId: string;
  mataKuliah: string;
  nilaiAngka: string;
  semester: string;
};

function emptyForm(
  students: StudentOption[],
  lecturers: LecturerOption[],
): GradeFormState {
  return {
    studentId: students[0]?.id ?? "",
    lecturerId: lecturers[0]?.id ?? "",
    mataKuliah: "",
    nilaiAngka: "",
    semester: "1",
  };
}

function formFromGrade(grade: GradeRow): GradeFormState {
  return {
    studentId: grade.studentId,
    lecturerId: grade.lecturerId,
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

export function AdminGradeManager({
  grades,
  students,
  lecturers,
}: {
  grades: GradeRow[];
  students: StudentOption[];
  lecturers: LecturerOption[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<GradeFormState>(() =>
    emptyForm(students, lecturers),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [semesterFilter, setSemesterFilter] = useState<"ALL" | string>("ALL");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const editing = editingId
    ? (grades.find((grade) => grade.id === editingId) ?? null)
    : null;

  const semesters = useMemo(
    () =>
      [...new Set(grades.map((grade) => grade.semester))].sort(
        (a, b) => a - b,
      ),
    [grades],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return grades.filter((grade) => {
      if (semesterFilter !== "ALL" && grade.semester !== Number(semesterFilter)) {
        return false;
      }
      if (!needle) {
        return true;
      }

      return [
        grade.studentNama,
        grade.studentNim,
        grade.mataKuliah,
        grade.lecturerNama,
        grade.nilaiHuruf,
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [grades, query, semesterFilter]);

  const average =
    grades.length === 0
      ? null
      : grades.reduce((total, grade) => total + grade.nilaiAngka, 0) /
        grades.length;
  const studentCount = new Set(grades.map((grade) => grade.studentId)).size;
  const lecturerCount = new Set(grades.map((grade) => grade.lecturerId)).size;

  const previewLetter =
    form.nilaiAngka.trim() === "" ? null : toGradeLetter(Number(form.nilaiAngka));

  function update<K extends keyof GradeFormState>(
    key: K,
    value: GradeFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm(students, lecturers));
    setError(null);
  }

  function startEdit(grade: GradeRow) {
    setEditingId(grade.id);
    setForm(formFromGrade(grade));
    setError(null);
    setSuccess(null);

    window.requestAnimationFrame(() => {
      document
        .getElementById("form-nilai")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      (
        document.getElementById("grade-student-admin") as HTMLSelectElement | null
      )?.focus({ preventScroll: true });
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.studentId) {
      setError("Pilih mahasiswa terlebih dahulu.");
      return;
    }
    if (!form.lecturerId) {
      setError("Pilih dosen pengampu terlebih dahulu.");
      return;
    }
    if (form.mataKuliah.trim().length < 2) {
      setError("Mata kuliah wajib diisi minimal 2 karakter.");
      return;
    }

    const nilaiAngka = Number(form.nilaiAngka);
    const semester = Number(form.semester);

    if (!Number.isInteger(nilaiAngka) || nilaiAngka < 0 || nilaiAngka > 100) {
      setError("Nilai angka harus bilangan bulat 0–100.");
      return;
    }
    if (!Number.isInteger(semester) || semester < 1 || semester > 14) {
      setError("Semester harus bilangan bulat 1–14.");
      return;
    }

    setIsSubmitting(true);

    const payload = {
      studentId: form.studentId,
      lecturerId: form.lecturerId,
      mataKuliah: form.mataKuliah.trim(),
      nilaiAngka,
      semester,
    };

    const result = await apiFetch<{ id: string }>(
      editingId ? `/api/admin/grades/${editingId}` : "/api/admin/grades",
      {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      },
    );

    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess(editingId ? "Nilai diperbarui." : "Nilai baru disimpan.");
    setEditingId(null);
    setForm(emptyForm(students, lecturers));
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
      `/api/admin/grades/${grade.id}`,
      { method: "DELETE" },
    );

    setBusyId(null);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    if (editingId === grade.id) {
      setEditingId(null);
      setForm(emptyForm(students, lecturers));
    }

    setSuccess(`Nilai ${grade.mataKuliah} dihapus.`);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <section
        aria-label="Ringkasan nilai"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Total nilai"
          value={grades.length}
          icon={ClipboardList}
          accent="purple"
          hint="Seluruh semester"
        />
        <StatCard
          label="Rata-rata"
          value={formatScore(average)}
          icon={BookOpen}
          accent="lime"
          hint="Seluruh nilai angka"
        />
        <StatCard
          label="Mahasiswa"
          value={studentCount}
          icon={GraduationCap}
          accent="white"
          hint="Punya nilai tercatat"
        />
        <StatCard
          label="Dosen"
          value={lecturerCount}
          icon={Users}
          accent="cream"
          hint="Mengampu nilai"
        />
      </section>

      <div className="grid gap-5 xl:grid-cols-[0.82fr_1.18fr]">
        <Card id="form-nilai" className="h-fit scroll-mt-24">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>
                    {editing ? "Edit nilai" : "Tambah nilai"}
                  </CardTitle>
                  {editing ? <Badge variant="purple">Mode edit</Badge> : null}
                </div>
                <CardDescription>
                  Admin dapat menentukan dosen pengampu. Nilai huruf dihitung
                  otomatis di server.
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
            {students.length === 0 || lecturers.length === 0 ? (
              <Alert variant="info">
                Tambahkan minimal satu mahasiswa dan satu dosen sebelum mengelola
                nilai.
              </Alert>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="grade-student-admin">Mahasiswa</Label>
                  <Select
                    id="grade-student-admin"
                    value={form.studentId}
                    onChange={(event) =>
                      update("studentId", event.target.value)
                    }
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
                  <Label htmlFor="grade-lecturer-admin">Dosen pengampu</Label>
                  <Select
                    id="grade-lecturer-admin"
                    value={form.lecturerId}
                    onChange={(event) =>
                      update("lecturerId", event.target.value)
                    }
                    required
                  >
                    <option value="">Pilih dosen</option>
                    {lecturers.map((lecturer) => (
                      <option key={lecturer.id} value={lecturer.id}>
                        {lecturer.nama}
                        {lecturer.identifierNumber
                          ? ` — ${lecturer.identifierType ?? "NIDN"} ${lecturer.identifierNumber}`
                          : ""}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <Label htmlFor="grade-course-admin">Mata kuliah</Label>
                  <Input
                    id="grade-course-admin"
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
                    <Label htmlFor="grade-score-admin">Nilai angka</Label>
                    <Input
                      id="grade-score-admin"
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
                    <Label htmlFor="grade-semester-admin">Semester</Label>
                    <Input
                      id="grade-semester-admin"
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

                {previewLetter ? (
                  <p className="flex items-center gap-2 text-xs font-bold text-ink/60">
                    Predikat nilai huruf:
                    <Badge variant={letterVariant(previewLetter)}>
                      {previewLetter}
                    </Badge>
                  </p>
                ) : null}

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
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Daftar nilai</CardTitle>
                <CardDescription>
                  {grades.length} nilai tercatat dari {studentCount} mahasiswa.
                </CardDescription>
              </div>
              <Badge variant="dark">Admin</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_150px]">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40"
                  aria-hidden="true"
                />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari mahasiswa, mata kuliah, dosen…"
                  className="pl-9"
                  aria-label="Cari nilai"
                />
              </div>
              <Select
                value={semesterFilter}
                onChange={(event) => setSemesterFilter(event.target.value)}
                aria-label="Filter semester"
              >
                <option value="ALL">Semua semester</option>
                {semesters.map((semester) => (
                  <option key={semester} value={String(semester)}>
                    Semester {semester}
                  </option>
                ))}
              </Select>
            </div>

            <Table aria-label="Daftar nilai seluruh mahasiswa">
              <thead>
                <tr>
                  <Th>Mahasiswa</Th>
                  <Th>Mata kuliah</Th>
                  <Th>Dosen</Th>
                  <Th>Smt</Th>
                  <Th>Nilai</Th>
                  <Th>Diperbarui</Th>
                  <Th className="text-right">Aksi</Th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <TableEmpty colSpan={7}>
                    Tidak ada nilai yang cocok dengan filter.
                  </TableEmpty>
                ) : (
                  filtered.map((grade) => (
                    <tr
                      key={grade.id}
                      className={
                        editingId === grade.id
                          ? "bg-brand/15"
                          : "hover:bg-cream/60"
                      }
                    >
                      <Td>
                        <p className="text-sm font-bold">{grade.studentNama}</p>
                        <p className="font-mono text-[11px] text-ink/45">
                          {grade.studentNim}
                        </p>
                      </Td>
                      <Td className="text-xs font-medium">
                        {grade.mataKuliah}
                      </Td>
                      <Td className="text-xs">{grade.lecturerNama}</Td>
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
                              variant:
                                editingId === grade.id ? "primary" : "outline",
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
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
