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
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users,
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
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/client/api";
import type { AssignmentRow, LecturerClassOption } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

function defaultDeadline(): string {
  const date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  date.setHours(23, 59, 0, 0);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function toDateTimeLocal(iso: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

type AssignmentFormState = {
  classId: string;
  judul: string;
  deskripsi: string;
  deadline: string;
};

function emptyForm(
  classes: LecturerClassOption[],
  defaultClassId?: string,
): AssignmentFormState {
  return {
    classId:
      defaultClassId && classes.some((item) => item.id === defaultClassId)
        ? defaultClassId
        : (classes[0]?.id ?? ""),
    judul: "",
    deskripsi: "",
    deadline: defaultDeadline(),
  };
}

function formFromAssignment(assignment: AssignmentRow): AssignmentFormState {
  return {
    classId: assignment.classId,
    judul: assignment.judul,
    deskripsi: assignment.deskripsi ?? "",
    deadline: toDateTimeLocal(assignment.deadline),
  };
}

const DosenAssignmentForm = memo(function DosenAssignmentForm({
  editing,
  classes,
  defaultClassId,
  editTrigger,
  onCancelEdit,
  onSaved,
  onError,
}: {
  editing: AssignmentRow | null;
  classes: LecturerClassOption[];
  defaultClassId?: string;
  editTrigger: number;
  onCancelEdit: () => void;
  onSaved: (message: string) => void;
  onError: (message: string | null) => void;
}) {
  const [form, setForm] = useState<AssignmentFormState>(() =>
    editing ? formFromAssignment(editing) : emptyForm(classes, defaultClassId),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formCardRef = useRef<HTMLDivElement>(null);
  const firstEditableInputRef = useRef<HTMLInputElement>(null);

  const resolvedClassId = useMemo(() => {
    if (form.classId && classes.some((item) => item.id === form.classId)) {
      return form.classId;
    }

    if (defaultClassId && classes.some((item) => item.id === defaultClassId)) {
      return defaultClassId;
    }

    return classes[0]?.id ?? "";
  }, [form.classId, classes, defaultClassId]);

  const selectedClass = useMemo(
    () => classes.find((item) => item.id === resolvedClassId) ?? null,
    [classes, resolvedClassId],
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

  function update<K extends keyof AssignmentFormState>(
    key: K,
    value: AssignmentFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onError(null);

    if (
      !resolvedClassId ||
      !classes.some((item) => item.id === resolvedClassId)
    ) {
      onError("Pilih kelas yang valid terlebih dahulu.");
      return;
    }

    const judul = form.judul.trim();

    if (judul.length < 3) {
      onError("Judul tugas minimal 3 karakter.");
      return;
    }

    const deadlineDate = new Date(form.deadline);

    if (Number.isNaN(deadlineDate.getTime())) {
      onError("Deadline tidak valid.");
      return;
    }

    if (!editing && deadlineDate.getTime() <= Date.now()) {
      onError("Deadline harus berada di masa mendatang.");
      return;
    }

    setIsSubmitting(true);

    const result = await apiFetch<{ id: string }>(
      editing
        ? `/api/dosen/assignments/${editing.id}`
        : "/api/dosen/assignments",
      {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify({
          classId: resolvedClassId,
          judul,
          deskripsi: form.deskripsi.trim(),
          deadline: deadlineDate.toISOString(),
        }),
      },
    );

    setIsSubmitting(false);

    if (!result.ok) {
      onError(result.error);
      return;
    }

    if (!editing) {
      setForm(emptyForm(classes, defaultClassId));
    }
    onSaved(
      editing
        ? "Tugas berhasil diperbarui."
        : "Tugas baru dibuat untuk kelas yang dipilih.",
    );
  }

  return (
    <Card
      ref={formCardRef}
      id="form-tugas-dosen"
      className={cn(
        "h-fit scroll-mt-24 transition-shadow",
        editing && "ring-2 ring-brand ring-offset-2",
      )}
    >
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>{editing ? "Edit tugas" : "Buat tugas"}</CardTitle>
              {editing ? <Badge variant="purple">Mode edit</Badge> : null}
            </div>
            <CardDescription>
              {editing
                ? `Mengedit tugas "${editing.judul}" pada kelas ${editing.className}.`
                : "Tugas hanya dapat dibuat untuk kelas yang Anda ampu. Deadline wajib di masa mendatang."}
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
        {classes.length === 0 ? (
          <div className="mb-4 rounded-xl border-2 border-amber-500 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
            Anda belum memiliki kelas yang dapat diberi tugas. Hubungi Admin
            untuk menetapkan kelas terlebih dahulu.
          </div>
        ) : null}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="task-class">Kelas</Label>
            <Select
              id="task-class"
              value={resolvedClassId}
              onChange={(event) => update("classId", event.target.value)}
              required
            >
              <option value="">Pilih kelas</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.courseNama} — {item.nama} (Smt {item.semester})
                </option>
              ))}
            </Select>
            {selectedClass ? (
              <p className="mt-1.5 text-[11px] text-ink/45">
                {selectedClass.studentCount} mahasiswa · {selectedClass.sks} SKS
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="task-title">Judul tugas</Label>
            <Input
              ref={firstEditableInputRef}
              id="task-title"
              value={form.judul}
              onChange={(event) => update("judul", event.target.value)}
              placeholder="Contoh: Proposal proyek akhir"
              maxLength={160}
              required
            />
          </div>

          <div>
            <Label htmlFor="task-deadline">Deadline</Label>
            <Input
              id="task-deadline"
              type="datetime-local"
              value={form.deadline}
              onChange={(event) => update("deadline", event.target.value)}
              required
            />
          </div>

          <div>
            <Label htmlFor="task-description">Deskripsi</Label>
            <Textarea
              id="task-description"
              value={form.deskripsi}
              onChange={(event) => update("deskripsi", event.target.value)}
              placeholder="Instruksi singkat untuk mahasiswa…"
              maxLength={1000}
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="submit" disabled={isSubmitting || !resolvedClassId}>
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : editing ? (
                <Pencil className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              {editing ? "Simpan perubahan" : "Simpan tugas"}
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

const DosenAssignmentList = memo(function DosenAssignmentList({
  assignments,
  editingId,
  busyId,
  onEdit,
  onDelete,
}: {
  assignments: AssignmentRow[];
  editingId: string | null;
  busyId: string | null;
  onEdit: (assignment: AssignmentRow) => void;
  onDelete: (assignment: AssignmentRow) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Tugas yang Anda buat</CardTitle>
            <CardDescription>
              {assignments.length} tugas lintas kelas · progres pengumpulan
              dihitung dari submission mahasiswa.
            </CardDescription>
          </div>
          <Badge variant="purple">
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            Hanya kelas Anda
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {assignments.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed border-ink/20 p-4 text-xs leading-5 text-ink/55">
            Belum ada tugas. Gunakan formulir di samping untuk membuat tugas
            pertama.
          </p>
        ) : (
          <ul className="space-y-3">
            {assignments.map((assignment) => {
              const late = assignment.isLate;
              const isEditing = editingId === assignment.id;
              const percent =
                assignment.totalStudents > 0
                  ? Math.round(
                      (assignment.submittedCount / assignment.totalStudents) *
                        100,
                    )
                  : 0;

              return (
                <li
                  key={assignment.id}
                  className={cn(
                    "rounded-xl border-2 border-ink p-3.5 shadow-brutal-sm",
                    isEditing
                      ? "bg-brand/15"
                      : late
                        ? "bg-red-50"
                        : "bg-cream",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[10px] font-bold tracking-wide text-ink/45">
                        {assignment.courseKode} · {assignment.className} · Smt{" "}
                        {assignment.semester}
                      </p>
                      <p className="mt-0.5 text-sm font-bold">
                        {assignment.judul}
                      </p>
                      <p className="text-[11px] text-ink/55">
                        {assignment.courseNama}
                      </p>
                      {isEditing ? (
                        <p className="mt-1">
                          <Badge variant="purple">Sedang diedit</Badge>
                        </p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={late ? "danger" : "lime"}>
                        <CalendarClock
                          className="h-3 w-3"
                          aria-hidden="true"
                        />
                        {late ? "Lewat deadline" : "Aktif"}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => onEdit(assignment)}
                        aria-label={
                          isEditing
                            ? `Sedang mengedit tugas ${assignment.judul}`
                            : `Edit tugas ${assignment.judul}`
                        }
                        aria-pressed={isEditing}
                        title={isEditing ? "Sedang diedit" : "Edit tugas"}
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
                        onClick={() => onDelete(assignment)}
                        disabled={busyId === assignment.id}
                        aria-label={`Hapus tugas ${assignment.judul}`}
                        title="Hapus tugas"
                        className={buttonStyles({
                          variant: "danger",
                          size: "icon",
                          className: "h-8 w-8 rounded-lg",
                        })}
                      >
                        {busyId === assignment.id ? (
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
                  </div>

                  <p className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-ink/55">
                    <span className="flex items-center gap-1.5">
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDateTime(assignment.deadline)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      {assignment.submittedCount}/{assignment.totalStudents}{" "}
                      terkumpul
                    </span>
                  </p>

                  <div className="mt-2 h-2 overflow-hidden rounded-full border border-ink bg-white">
                    <div
                      className="h-full bg-brand"
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  {assignment.submittedCount === assignment.totalStudents &&
                  assignment.totalStudents > 0 ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[10px] font-bold text-ink/45">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Semua mahasiswa sudah mengumpulkan.
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
});

export function DosenAssignmentManager({
  assignments,
  classes,
  defaultClassId,
}: {
  assignments: AssignmentRow[];
  classes: LecturerClassOption[];
  defaultClassId?: string;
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
        ? (assignments.find((assignment) => assignment.id === editingId) ??
          null)
        : null,
    [editingId, assignments],
  );

  const startEdit = useCallback((assignment: AssignmentRow) => {
    setEditingId(assignment.id);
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

  const removeAssignment = useCallback(
    async (assignment: AssignmentRow) => {
      if (
        !window.confirm(
          `Hapus tugas "${assignment.judul}" pada kelas ${assignment.className}? Data pengumpulan (submission) mahasiswa untuk tugas ini juga akan terhapus.`,
        )
      ) {
        return;
      }

      setError(null);
      setSuccess(null);
      setBusyId(assignment.id);

      const result = await apiFetch<{ deleted: boolean }>(
        `/api/dosen/assignments/${assignment.id}`,
        { method: "DELETE" },
      );

      setBusyId(null);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setEditingId((current) =>
        current === assignment.id ? null : current,
      );
      setSuccess("Tugas berhasil dihapus.");
      router.refresh();
    },
    [router],
  );

  return (
    <div className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
        <DosenAssignmentForm
          key={
            editing
              ? `edit-${editing.id}-${editTrigger}`
              : `create-${formKeyNonce}`
          }
          editing={editing}
          classes={classes}
          defaultClassId={defaultClassId}
          editTrigger={editTrigger}
          onCancelEdit={cancelEdit}
          onSaved={handleSaved}
          onError={setError}
        />

        <DosenAssignmentList
          assignments={assignments}
          editingId={editingId}
          busyId={busyId}
          onEdit={startEdit}
          onDelete={removeAssignment}
        />
      </div>
    </div>
  );
}


