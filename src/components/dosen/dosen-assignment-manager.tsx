"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Plus,
  Users,
} from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  const [classId, setClassId] = useState(
    defaultClassId && classes.some((item) => item.id === defaultClassId)
      ? defaultClassId
      : (classes[0]?.id ?? ""),
  );
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [deadline, setDeadline] = useState(defaultDeadline);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const resolvedClassId = useMemo(() => {
    if (classId && classes.some((item) => item.id === classId)) {
      return classId;
    }

    if (
      defaultClassId &&
      classes.some((item) => item.id === defaultClassId)
    ) {
      return defaultClassId;
    }

    return classes[0]?.id ?? "";
  }, [classId, classes, defaultClassId]);

  const selectedClass = useMemo(
    () => classes.find((item) => item.id === resolvedClassId) ?? null,
    [classes, resolvedClassId],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (
      !resolvedClassId ||
      !classes.some((item) => item.id === resolvedClassId)
    ) {
      setError("Pilih kelas yang valid terlebih dahulu.");
      return;
    }

    if (judul.trim().length < 3) {
      setError("Judul tugas minimal 3 karakter.");
      return;
    }

    const deadlineDate = new Date(deadline);

    if (Number.isNaN(deadlineDate.getTime())) {
      setError("Deadline tidak valid.");
      return;
    }

    if (deadlineDate.getTime() <= Date.now()) {
      setError("Deadline harus berada di masa mendatang.");
      return;
    }

    setIsSubmitting(true);

    const result = await apiFetch<{ id: string }>("/api/dosen/assignments", {
      method: "POST",
      body: JSON.stringify({
        classId: resolvedClassId,
        judul: judul.trim(),
        deskripsi: deskripsi.trim() || undefined,
        deadline: deadlineDate.toISOString(),
      }),
    });

    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setJudul("");
    setDeskripsi("");
    setDeadline(defaultDeadline());
    setSuccess("Tugas baru dibuat untuk kelas yang dipilih.");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Buat tugas</CardTitle>
            <CardDescription>
              Tugas hanya dapat dibuat untuk kelas yang Anda ampu. Deadline
              wajib di masa mendatang.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {classes.length === 0 ? (
              <div className="mb-4 rounded-xl border-2 border-amber-500 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                Anda belum memiliki kelas yang dapat diberi tugas. Hubungi
                Admin untuk menetapkan kelas terlebih dahulu.
              </div>
            ) : null}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <Label htmlFor="task-class">Kelas</Label>
                <Select
                  id="task-class"
                  value={resolvedClassId}
                  onChange={(event) => setClassId(event.target.value)}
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
                    {selectedClass.studentCount} mahasiswa ·{" "}
                    {selectedClass.sks} SKS
                  </p>
                ) : null}
              </div>

              <div>
                <Label htmlFor="task-title">Judul tugas</Label>
                <Input
                  id="task-title"
                  value={judul}
                  onChange={(event) => setJudul(event.target.value)}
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
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="task-description">Deskripsi</Label>
                <Textarea
                  id="task-description"
                  value={deskripsi}
                  onChange={(event) => setDeskripsi(event.target.value)}
                  placeholder="Instruksi singkat untuk mahasiswa…"
                  maxLength={1000}
                />
              </div>

              <Button type="submit" disabled={isSubmitting || !resolvedClassId}>
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
                Simpan tugas
              </Button>
            </form>
          </CardContent>
        </Card>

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
                  const percent =
                    assignment.totalStudents > 0
                      ? Math.round(
                          (assignment.submittedCount /
                            assignment.totalStudents) *
                            100,
                        )
                      : 0;

                  return (
                    <li
                      key={assignment.id}
                      className={cn(
                        "rounded-xl border-2 border-ink p-3.5 shadow-brutal-sm",
                        late ? "bg-red-50" : "bg-cream",
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-[10px] font-bold tracking-wide text-ink/45">
                            {assignment.courseKode} · {assignment.className} ·
                            Smt {assignment.semester}
                          </p>
                          <p className="mt-0.5 text-sm font-bold">
                            {assignment.judul}
                          </p>
                          <p className="text-[11px] text-ink/55">
                            {assignment.courseNama}
                          </p>
                        </div>
                        <Badge variant={late ? "danger" : "lime"}>
                          <CalendarClock
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                          {late ? "Lewat deadline" : "Aktif"}
                        </Badge>
                      </div>

                      <p className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-ink/55">
                        <span className="flex items-center gap-1.5">
                          <CalendarClock
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          {formatDateTime(assignment.deadline)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          {assignment.submittedCount}/
                          {assignment.totalStudents} terkumpul
                        </span>
                      </p>

                      <div className="mt-2 h-2 overflow-hidden rounded-full border border-ink bg-white">
                        <div
                          className="h-full bg-brand"
                          style={{ width: `${percent}%` }}
                        />
                      </div>

                      {assignment.submittedCount ===
                        assignment.totalStudents &&
                      assignment.totalStudents > 0 ? (
                        <p className="mt-1.5 flex items-center gap-1.5 text-[10px] font-bold text-ink/45">
                          <CheckCircle2
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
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
      </div>
    </div>
  );
}
