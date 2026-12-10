"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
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
import { gradeBadgeVariant } from "@/lib/academic";
import type {
  GradeRow,
  LecturerClassOption,
  StudentOption,
} from "@/lib/dto";
import { formatDateTime, formatScore } from "@/lib/format";
import { cn } from "@/lib/utils";

type GradeFormState = {
  classId: string;
  studentId: string;
  mataKuliah: string;
  nilaiAngka: string;
  semester: string;
};

function emptyForm(
  students: StudentOption[],
  classes: LecturerClassOption[],
): GradeFormState {
  const firstClass = classes[0] ?? null;

  return {
    classId: firstClass?.id ?? "",
    studentId: firstClass?.students[0]?.id ?? students[0]?.id ?? "",
    mataKuliah: firstClass?.courseNama ?? "",
    nilaiAngka: "",
    semester: String(firstClass?.semester ?? 1),
  };
}

function formFromGrade(grade: GradeRow): GradeFormState {
  return {
    classId: grade.classId ?? "",
    studentId: grade.studentId,
    mataKuliah: grade.mataKuliah,
    nilaiAngka: String(grade.nilaiAngka),
    semester: String(grade.semester),
  };
}

const DosenGradeForm = memo(function DosenGradeForm({
  editing,
  students,
  classes,
  editTrigger,
  onCancelEdit,
  onSaved,
  onError,
}: {
  editing: GradeRow | null;
  students: StudentOption[];
  classes: LecturerClassOption[];
  editTrigger: number;
  onCancelEdit: () => void;
  onSaved: (message: string) => void;
  onError: (message: string | null) => void;
}) {
  const [form, setForm] = useState<GradeFormState>(() =>
    editing
      ? formFromGrade(editing)
      : emptyForm(students, classes),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formCardRef = useRef<HTMLDivElement>(null);
  const firstEditableInputRef = useRef<HTMLInputElement>(null);

  const selectedClass = useMemo(
    () => classes.find((item) => item.id === form.classId) ?? null,
    [classes, form.classId],
  );
  const classStudents = useMemo(
    () => (selectedClass && !editing ? selectedClass.students : []),
    [editing, selectedClass],
  );
  const availableStudents: StudentOption[] = useMemo(() => {
    if (editing) {
      return students;
    }

    // Prioritas: mahasiswa pada kelas terpilih. Bila kelas belum memiliki
    // enrollment (data lama), tampilkan seluruh mahasiswa yang terkait dengan
    // dosen agar dropdown tidak kosong.
    return classStudents.length > 0 ? classStudents : students;
  }, [classStudents, editing, students]);
  const classMode = classes.length > 0;
  const attachToClass =
    classMode &&
    !editing &&
    Boolean(selectedClass) &&
    classStudents.length > 0;
  const effectiveStudentId = useMemo(
    () =>
      form.studentId &&
      availableStudents.some((student) => student.id === form.studentId)
        ? form.studentId
        : (availableStudents[0]?.id ?? ""),
    [availableStudents, form.studentId],
  );

  useEffect(() => {
    if (!editing || editTrigger === 0) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      formCardRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      firstEditableInputRef.current?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [editing, editTrigger]);

  function update<K extends keyof GradeFormState>(
    key: K,
    value: GradeFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onError(null);

    if (!form.mataKuliah.trim()) {
      onError("Mata kuliah wajib diisi.");
      return;
    }
    if (form.nilaiAngka.trim() === "") {
      onError("Nilai angka wajib diisi.");
      return;
    }
    if (form.semester.trim() === "") {
      onError("Semester wajib diisi.");
      return;
    }

    const payload = {
      mataKuliah: form.mataKuliah.trim(),
      nilaiAngka: Number(form.nilaiAngka),
      semester: Number(form.semester),
    };

    if (
      !Number.isFinite(payload.nilaiAngka) ||
      !Number.isFinite(payload.semester)
    ) {
      onError("Nilai angka dan semester harus berupa angka.");
      return;
    }

    if (!editing && !effectiveStudentId) {
      onError("Pilih mahasiswa terlebih dahulu.");
      return;
    }

    if (!editing && classMode && !form.classId) {
      onError("Pilih kelas terlebih dahulu.");
      return;
    }

    const gradePayload = attachToClass
      ? {
          classId: form.classId,
          mataKuliah: selectedClass?.courseNama ?? form.mataKuliah,
          nilaiAngka: Number(form.nilaiAngka),
          semester: selectedClass?.semester ?? Number(form.semester),
        }
      : payload;

    setIsSubmitting(true);

    const result = await apiFetch<{ id: string }>(
      editing ? `/api/dosen/grades/${editing.id}` : "/api/dosen/grades",
      {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(
          editing
            ? payload
            : { ...gradePayload, studentId: effectiveStudentId },
        ),
      },
    );

    setIsSubmitting(false);

    if (!result.ok) {
      onError(result.error);
      return;
    }

    if (!editing) {
      setForm(emptyForm(students, classes));
    }
    onSaved(editing ? "Nilai diperbarui." : "Nilai baru disimpan.");
  }

  return (
    <Card
      ref={formCardRef}
      id="form-nilai-dosen"
      className={cn(
        "h-fit scroll-mt-24 transition-shadow",
        editing && "ring-2 ring-brand ring-offset-2",
      )}
    >
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>{editing ? "Edit nilai" : "Input nilai"}</CardTitle>
              {editing ? <Badge variant="purple">Mode edit</Badge> : null}
            </div>
            <CardDescription>
              {editing
                ? `Mengedit nilai ${editing.studentNama} (${editing.studentNim}).`
                : "Nilai huruf dihitung otomatis di server. Dosen tidak dapat mengirim nilai huruf atau identitas dosen."}
            </CardDescription>
          </div>
          {editing ? (
            <button
              type="button"
              onClick={onCancelEdit}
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
          {classMode && !editing ? (
            <div>
              <Label htmlFor="grade-class">Kelas</Label>
              <Select
                id="grade-class"
                value={form.classId}
                onChange={(event) => {
                  const nextClass = classes.find(
                    (item) => item.id === event.target.value,
                  );
                  setForm((current) => ({
                    ...current,
                    classId: event.target.value,
                    studentId:
                      nextClass?.students[0]?.id ?? students[0]?.id ?? "",
                    mataKuliah: nextClass?.courseNama ?? "",
                    semester: String(nextClass?.semester ?? current.semester),
                  }));
                }}
                required
              >
                <option value="">Pilih kelas</option>
                {classes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.courseNama} — {item.nama} (Smt {item.semester})
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <div>
            <Label htmlFor="grade-student">Mahasiswa</Label>
            <Select
              id="grade-student"
              value={effectiveStudentId}
              onChange={(event) => update("studentId", event.target.value)}
              disabled={Boolean(editing) || availableStudents.length === 0}
              required
            >
              <option value="">
                {availableStudents.length === 0
                  ? "Belum ada mahasiswa"
                  : "Pilih mahasiswa"}
              </option>
              {availableStudents.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.nama} — {student.nim}
                </option>
              ))}
            </Select>
            {availableStudents.length === 0 ? (
              <p className="mt-1.5 text-[11px] leading-5 text-red-700">
                Belum ada mahasiswa yang terhubung dengan kelas atau riwayat
                penilaian Anda. Hubungi Admin untuk melengkapi enrollment.
              </p>
            ) : !editing && selectedClass && classStudents.length === 0 ? (
              <p className="mt-1.5 text-[11px] leading-5 text-ink/55">
                Kelas ini belum memiliki mahasiswa terdaftar. Nilai akan
                disimpan tanpa mengaitkan kelas.
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="grade-course">Mata kuliah</Label>
            <Input
              ref={firstEditableInputRef}
              id="grade-course"
              value={
                attachToClass
                  ? (selectedClass?.courseNama ?? "")
                  : form.mataKuliah
              }
              onChange={(event) => update("mataKuliah", event.target.value)}
              placeholder="Contoh: Basis Data"
              readOnly={attachToClass}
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
                onChange={(event) => update("nilaiAngka", event.target.value)}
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
                value={
                  attachToClass
                    ? String(selectedClass?.semester ?? form.semester)
                    : form.semester
                }
                onChange={(event) => update("semester", event.target.value)}
                readOnly={attachToClass}
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="submit"
              disabled={isSubmitting || availableStudents.length === 0}
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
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
                onClick={onCancelEdit}
                disabled={isSubmitting}
              >
                Batal
              </Button>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
});

const DosenGradeList = memo(function DosenGradeList({
  grades,
  editingId,
  busyId,
  onEdit,
  onDelete,
}: {
  grades: GradeRow[];
  editingId: string | null;
  busyId: string | null;
  onEdit: (grade: GradeRow) => void;
  onDelete: (grade: GradeRow) => void;
}) {
  const average = useMemo(() => {
    if (grades.length === 0) return null;
    return (
      grades.reduce((total, grade) => total + grade.nilaiAngka, 0) /
      grades.length
    );
  }, [grades]);

  return (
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
              grades.map((grade) => {
                const isEditing = editingId === grade.id;

                return (
                  <tr
                    key={grade.id}
                    className={cn(
                      "hover:bg-cream/60",
                      isEditing && "bg-brand/15",
                    )}
                  >
                    <Td>
                      <p className="text-sm font-bold">{grade.studentNama}</p>
                      <p className="font-mono text-[11px] text-ink/45">
                        {grade.studentNim}
                      </p>
                      {isEditing ? (
                        <p className="mt-1">
                          <Badge variant="purple">Sedang diedit</Badge>
                        </p>
                      ) : null}
                    </Td>
                    <Td className="text-xs font-medium">{grade.mataKuliah}</Td>
                    <Td className="text-xs font-bold">{grade.semester}</Td>
                    <Td>
                      <span className="flex items-center gap-2">
                        <span className="text-sm font-bold">
                          {grade.nilaiAngka}
                        </span>
                        <Badge variant={gradeBadgeVariant(grade.nilaiHuruf)}>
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
                          onClick={() => onEdit(grade)}
                          aria-label={
                            isEditing
                              ? `Sedang mengedit nilai ${grade.mataKuliah}`
                              : `Edit nilai ${grade.mataKuliah}`
                          }
                          aria-pressed={isEditing}
                          title={isEditing ? "Sedang diedit" : "Edit nilai"}
                          className={buttonStyles({
                            variant: isEditing ? "primary" : "outline",
                            size: "icon",
                            className: "h-8 w-8 rounded-lg",
                          })}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(grade)}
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
                );
              })
            )}
          </tbody>
        </Table>

        <p className="mt-3 flex items-center gap-2 text-[11px] text-ink/45">
          <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
          Daftar ini hanya memuat nilai dengan lecturerId dari sesi Anda.
        </p>
      </CardContent>
    </Card>
  );
});

export function DosenGradeManager({
  grades,
  students,
  classes = [],
}: {
  grades: GradeRow[];
  students: StudentOption[];
  classes?: LecturerClassOption[];
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTrigger, setEditTrigger] = useState(0);
  const [formKeyNonce, setFormKeyNonce] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const editing = useMemo(
    () =>
      editingId
        ? (grades.find((grade) => grade.id === editingId) ?? null)
        : null,
    [editingId, grades],
  );

  const startEdit = useCallback((grade: GradeRow) => {
    setEditingId(grade.id);
    setEditTrigger((count) => count + 1);
    setError(null);
    setSuccess(null);
  }, []);

  const cancelEdit = useCallback(() => {
    setEditingId(null);
    setError(null);
  }, []);

  const handleSaved = useCallback(
    (message: string) => {
      setSuccess(message);
      setEditingId(null);
      setFormKeyNonce((count) => count + 1);
      router.refresh();
    },
    [router],
  );

  const removeGrade = useCallback(
    async (grade: GradeRow) => {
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

      setEditingId((current) => (current === grade.id ? null : current));
      setSuccess(`Nilai ${grade.mataKuliah} dihapus.`);
      router.refresh();
    },
    [router],
  );

  return (
    <div className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
        <DosenGradeForm
          key={editing ? `edit-${editing.id}-${editTrigger}` : `create-${formKeyNonce}`}
          editing={editing}
          students={students}
          classes={classes}
          editTrigger={editTrigger}
          onCancelEdit={cancelEdit}
          onSaved={handleSaved}
          onError={setError}
        />

        <DosenGradeList
          grades={grades}
          editingId={editingId}
          busyId={busyId}
          onEdit={startEdit}
          onDelete={removeGrade}
        />
      </div>
    </div>
  );
}
