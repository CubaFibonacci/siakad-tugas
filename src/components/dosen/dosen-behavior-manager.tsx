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
  Loader2,
  NotebookPen,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import {
  BEHAVIOR_CATEGORY_BADGE,
  BEHAVIOR_CATEGORY_LABELS,
} from "@/components/academic/behavior-table";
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
  StudentOption,
} from "@/lib/dto";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const CATEGORIES = Object.keys(
  BEHAVIOR_CATEGORY_LABELS,
) as BehaviorCategoryValue[];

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

function emptyForm(students: StudentOption[]): BehaviorFormState {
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

const DosenBehaviorForm = memo(function DosenBehaviorForm({
  editing,
  students,
  editTrigger,
  onCancelEdit,
  onSaved,
  onError,
}: {
  editing: BehaviorRow | null;
  students: StudentOption[];
  editTrigger: number;
  onCancelEdit: () => void;
  onSaved: (message: string) => void;
  onError: (message: string | null) => void;
}) {
  const [form, setForm] = useState<BehaviorFormState>(() =>
    editing ? formFromLog(editing) : emptyForm(students),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formCardRef = useRef<HTMLDivElement>(null);
  const firstEditableInputRef = useRef<HTMLInputElement>(null);

  const effectiveStudentId = useMemo(() => {
    if (editing) {
      return editing.studentId;
    }

    return students.some((student) => student.id === form.studentId)
      ? form.studentId
      : (students[0]?.id ?? "");
  }, [editing, form.studentId, students]);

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

  function update<K extends keyof BehaviorFormState>(
    key: K,
    value: BehaviorFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onError(null);

    if (!form.tanggal) {
      onError("Tanggal wajib diisi.");
      return;
    }

    const tanggal = new Date(`${form.tanggal}T00:00:00Z`);

    if (Number.isNaN(tanggal.getTime())) {
      onError("Tanggal tidak valid.");
      return;
    }

    const deskripsi = form.deskripsi.trim();

    if (deskripsi.length < 3) {
      onError("Deskripsi minimal 3 karakter.");
      return;
    }

    const payload = {
      tanggal: tanggal.toISOString(),
      kategori: form.kategori,
      deskripsi,
    };

    if (!editing && !effectiveStudentId) {
      onError("Pilih mahasiswa terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);

    const result = await apiFetch<{ id: string }>(
      editing ? `/api/dosen/behavior/${editing.id}` : "/api/dosen/behavior",
      {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(
          editing ? payload : { ...payload, studentId: effectiveStudentId },
        ),
      },
    );

    setIsSubmitting(false);

    if (!result.ok) {
      onError(result.error);
      return;
    }

    if (!editing) {
      setForm(emptyForm(students));
    }
    onSaved(
      editing
        ? "Catatan perilaku diperbarui."
        : "Catatan perilaku baru disimpan.",
    );
  }

  return (
    <Card
      ref={formCardRef}
      id="form-perilaku-dosen"
      className={cn(
        "h-fit scroll-mt-24 transition-shadow",
        editing && "ring-2 ring-brand ring-offset-2",
      )}
    >
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>
                {editing ? "Edit catatan" : "Catat perilaku"}
              </CardTitle>
              {editing ? <Badge variant="purple">Mode edit</Badge> : null}
            </div>
            <CardDescription>
              {editing
                ? `Mengedit catatan ${editing.studentNama} (${editing.studentNim}).`
                : "Catatan selalu tersimpan atas nama dosen yang sedang login. Mahasiswa hanya dapat membacanya."}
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
          <div>
            <Label htmlFor="behavior-student">Mahasiswa</Label>
            <Select
              id="behavior-student"
              value={effectiveStudentId}
              onChange={(event) => update("studentId", event.target.value)}
              disabled={Boolean(editing) || students.length === 0}
              required
            >
              <option value="">
                {students.length === 0
                  ? "Belum ada mahasiswa"
                  : "Pilih mahasiswa"}
              </option>
              {editing &&
              !students.some((student) => student.id === editing.studentId) ? (
                <option value={editing.studentId}>
                  {editing.studentNama} — {editing.studentNim}
                </option>
              ) : null}
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.nama} — {student.nim}
                </option>
              ))}
            </Select>
            {!editing && students.length === 0 ? (
              <p className="mt-1.5 text-[11px] leading-5 text-red-700">
                Belum ada mahasiswa pada kelas yang Anda ampu. Hubungi Admin
                untuk melengkapi enrollment.
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="behavior-date">Tanggal</Label>
              <Input
                ref={firstEditableInputRef}
                id="behavior-date"
                type="date"
                value={form.tanggal}
                onChange={(event) => update("tanggal", event.target.value)}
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
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {BEHAVIOR_CATEGORY_LABELS[category]}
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
              onChange={(event) => update("deskripsi", event.target.value)}
              placeholder="Tuliskan kejadian secara singkat dan objektif…"
              maxLength={500}
              required
            />
            <p className="mt-1.5 text-right font-mono text-[10px] text-ink/35">
              {form.deskripsi.length}/500
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="submit"
              disabled={isSubmitting || (!editing && students.length === 0)}
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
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

const DosenBehaviorList = memo(function DosenBehaviorList({
  logs,
  editingId,
  busyId,
  onEdit,
  onDelete,
}: {
  logs: BehaviorRow[];
  editingId: string | null;
  busyId: string | null;
  onEdit: (log: BehaviorRow) => void;
  onDelete: (log: BehaviorRow) => void;
}) {
  const counts = useMemo(
    () =>
      logs.reduce(
        (total, log) => {
          total[log.kategori] += 1;
          return total;
        },
        { POSITIF: 0, PELANGGARAN: 0, CATATAN: 0 } as Record<
          BehaviorCategoryValue,
          number
        >,
      ),
    [logs],
  );

  return (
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
              logs.map((log) => {
                const isEditing = editingId === log.id;

                return (
                  <tr
                    key={log.id}
                    className={cn(
                      "hover:bg-cream/60",
                      isEditing && "bg-brand/15",
                    )}
                  >
                    <Td>
                      <p className="text-sm font-bold">{log.studentNama}</p>
                      <p className="font-mono text-[11px] text-ink/45">
                        {log.studentNim}
                      </p>
                      {isEditing ? (
                        <p className="mt-1">
                          <Badge variant="purple">Sedang diedit</Badge>
                        </p>
                      ) : null}
                    </Td>
                    <Td className="whitespace-nowrap text-xs">
                      {formatDate(log.tanggal)}
                    </Td>
                    <Td>
                      <Badge variant={BEHAVIOR_CATEGORY_BADGE[log.kategori]}>
                        {BEHAVIOR_CATEGORY_LABELS[log.kategori]}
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
                          onClick={() => onEdit(log)}
                          aria-label={
                            isEditing
                              ? `Sedang mengedit catatan ${log.studentNama}`
                              : `Edit catatan ${log.studentNama}`
                          }
                          aria-pressed={isEditing}
                          title={isEditing ? "Sedang diedit" : "Edit catatan"}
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
                          onClick={() => onDelete(log)}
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
                );
              })
            )}
          </tbody>
        </Table>

        <p className="mt-3 flex items-center gap-2 text-[11px] text-ink/45">
          <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
          Daftar ini hanya memuat catatan dengan lecturerId dari sesi Anda.
        </p>
      </CardContent>
    </Card>
  );
});

export function DosenBehaviorManager({
  logs,
  students,
}: {
  logs: BehaviorRow[];
  students: StudentOption[];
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
      editingId ? (logs.find((log) => log.id === editingId) ?? null) : null,
    [editingId, logs],
  );

  const startEdit = useCallback((log: BehaviorRow) => {
    setEditingId(log.id);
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

  const removeLog = useCallback(
    async (log: BehaviorRow) => {
      if (
        !window.confirm(
          `Hapus catatan ${BEHAVIOR_CATEGORY_LABELS[log.kategori]} untuk ${log.studentNama}?`,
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

      setEditingId((current) => (current === log.id ? null : current));
      setSuccess("Catatan perilaku dihapus.");
      router.refresh();
    },
    [router],
  );

  return (
    <div className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
        <DosenBehaviorForm
          key={editing ? `edit-${editing.id}-${editTrigger}` : `create-${formKeyNonce}`}
          editing={editing}
          students={students}
          editTrigger={editTrigger}
          onCancelEdit={cancelEdit}
          onSaved={handleSaved}
          onError={setError}
        />

        <DosenBehaviorList
          logs={logs}
          editingId={editingId}
          busyId={busyId}
          onEdit={startEdit}
          onDelete={removeLog}
        />
      </div>
    </div>
  );
}
