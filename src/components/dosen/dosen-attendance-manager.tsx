"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarCheck2,
  CheckCircle2,
  Loader2,
  Save,
  Users,
} from "lucide-react";

import {
  ATTENDANCE_LABELS,
} from "@/components/academic/attendance-table";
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
import { Table, TableEmpty, Td, Th } from "@/components/ui/table";
import { apiFetch } from "@/lib/client/api";
import type {
  AttendanceStatusValue,
  LecturerAttendanceData,
  LecturerClassOption,
} from "@/lib/dto";
import { formatJakartaDateKey, jakartaDayStart } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUSES: AttendanceStatusValue[] = [
  "HADIR",
  "SAKIT",
  "IZIN",
  "ALFA",
];

function todayJakarta(): string {
  return formatJakartaDateKey(new Date());
}

type AttendanceEdit = {
  status: AttendanceStatusValue;
  catatan: string;
};

export function DosenAttendanceManager({
  classes,
  data,
  selectedClassId,
}: {
  classes: LecturerClassOption[];
  data: LecturerAttendanceData | null;
  selectedClassId: string;
}) {
  const router = useRouter();
  const [isNavigating, startTransition] = useTransition();
  const [meeting, setMeeting] = useState(1);
  const [date, setDate] = useState(() => {
    const recorded = data?.meetings.find((item) => item.pertemuan === 1)
      ?.tanggal;
    return recorded ? formatJakartaDateKey(recorded) : todayJakarta();
  });
  const [edits, setEdits] = useState<Record<string, AttendanceEdit>>({});
  const [savedMeetings, setSavedMeetings] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const meetingSummary = useMemo(() => {
    const summary = new Map<number, string>();

    if (data) {
      for (const item of data.meetings) {
        if (item.tanggal) {
          summary.set(item.pertemuan, item.tanggal);
        }
      }
    }

    for (const [pertemuan, tanggal] of Object.entries(savedMeetings)) {
      summary.set(Number(pertemuan), tanggal);
    }

    return summary;
  }, [data, savedMeetings]);

  const recordsByStudent = useMemo(() => {
    const map = new Map<
      string,
      { status: AttendanceStatusValue; catatan: string | null }
    >();

    if (!data) {
      return map;
    }

    for (const record of data.records) {
      if (record.pertemuan === meeting) {
        map.set(record.studentId, record);
      }
    }

    return map;
  }, [data, meeting]);

  function editKey(studentId: string) {
    return `${meeting}:${studentId}`;
  }

  function valueFor(studentId: string): AttendanceEdit {
    const edit = edits[editKey(studentId)];

    if (edit) {
      return edit;
    }

    const record = recordsByStudent.get(studentId);

    return {
      status: record?.status ?? "HADIR",
      catatan: record?.catatan ?? "",
    };
  }

  function updateStatus(studentId: string, status: AttendanceStatusValue) {
    setEdits((current) => {
      const key = editKey(studentId);
      const base = current[key] ?? valueFor(studentId);
      return { ...current, [key]: { ...base, status } };
    });
  }

  function updateNote(studentId: string, catatan: string) {
    setEdits((current) => {
      const key = editKey(studentId);
      const base = current[key] ?? valueFor(studentId);
      return { ...current, [key]: { ...base, catatan } };
    });
  }

  function changeMeeting(next: number) {
    setMeeting(next);

    const meetingDate = data?.meetings.find(
      (item) => item.pertemuan === next,
    )?.tanggal;

    setDate(
      meetingDate ? formatJakartaDateKey(meetingDate) : todayJakarta(),
    );
  }

  function changeClass(nextClassId: string) {
    const target = nextClassId
      ? `/dashboard/dosen/absensi?classId=${encodeURIComponent(nextClassId)}`
      : "/dashboard/dosen/absensi";
    startTransition(() => {
      router.push(target);
    });
  }

  async function handleSubmit() {
    if (!data) {
      return;
    }

    if (data.students.length === 0) {
      setError("Kelas ini belum memiliki mahasiswa terdaftar.");
      return;
    }

    const tanggal = jakartaDayStart(date);

    if (Number.isNaN(tanggal.getTime())) {
      setError("Tanggal pertemuan tidak valid.");
      return;
    }

    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    const result = await apiFetch<{
      classId: string;
      pertemuan: number;
      saved: number;
    }>("/api/dosen/attendance", {
      method: "POST",
      body: JSON.stringify({
        classId: data.classRow.id,
        pertemuan: meeting,
        tanggal: tanggal.toISOString(),
        entries: data.students.map((student) => {
          const value = valueFor(student.id);

          return {
            studentId: student.id,
            status: value.status,
            catatan: value.catatan.trim() || null,
          };
        }),
      }),
    });

    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess(
      `Absensi pertemuan ${meeting} tersimpan untuk ${result.data.saved} mahasiswa.`,
    );
    setSavedMeetings((current) => ({
      ...current,
      [meeting]: tanggal.toISOString(),
    }));
    setEdits((current) => {
      const next = { ...current };
      for (const student of data.students) {
        delete next[editKey(student.id)];
      }
      return next;
    });
    router.refresh();
  }

  if (classes.length === 0) {
    return (
      <Card className="p-6">
        <p className="text-sm font-bold">Belum ada kelas.</p>
        <p className="mt-1 text-xs leading-5 text-ink/55">
          Absensi dapat diisi setelah Admin menetapkan kelas yang Anda ampu.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="w-full sm:max-w-md">
              <Label htmlFor="attendance-class">Kelas</Label>
              <Select
                id="attendance-class"
                value={selectedClassId}
                onChange={(event) => changeClass(event.target.value)}
                disabled={isNavigating}
              >
                <option value="">Pilih kelas</option>
                {classes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.courseNama} — {item.nama} (Smt {item.semester})
                  </option>
                ))}
              </Select>
            </div>
            {isNavigating ? (
              <span className="flex items-center gap-2 text-xs font-bold text-ink/50">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Memuat kelas…
              </span>
            ) : null}
          </div>
        </CardHeader>
      </Card>

      {data ? (
        <>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">
                    Pertemuan 1–13
                  </CardTitle>
                  <CardDescription>
                    {data.classRow.courseNama} · {data.classRow.nama} ·{" "}
                    {data.students.length} mahasiswa
                  </CardDescription>
                </div>
                <Badge variant="purple">
                  <CalendarCheck2
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  />
                  {meetingSummary.size}/13 terisi
                </Badge>
              </div>

              <div
                role="tablist"
                aria-label="Pilih pertemuan"
                className="mt-4 flex flex-wrap gap-1.5"
              >
                {data.meetings.map((item) => (
                  <button
                    key={item.pertemuan}
                    type="button"
                    role="tab"
                    aria-selected={meeting === item.pertemuan}
                    onClick={() => changeMeeting(item.pertemuan)}
                    className={cn(
                      "relative flex h-9 w-9 items-center justify-center rounded-lg border-2 text-xs font-bold transition-colors",
                      meeting === item.pertemuan
                        ? "border-ink bg-brand shadow-brutal-sm"
                        : "border-ink/20 bg-white text-ink/60 hover:border-ink hover:text-ink",
                    )}
                  >
                    {item.pertemuan}
                    {meetingSummary.has(item.pertemuan) ? (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border border-ink bg-lime"
                      />
                    ) : null}
                  </button>
                ))}
              </div>
            </CardHeader>

            <CardContent>
              <div className="mb-4 grid gap-3 sm:max-w-xs">
                <div>
                  <Label htmlFor="attendance-date">
                    Tanggal pertemuan {meeting}
                  </Label>
                  <Input
                    id="attendance-date"
                    type="date"
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                  />
                </div>
              </div>

              <Table aria-label={`Absensi pertemuan ${meeting}`}>
                <thead>
                  <tr>
                    <Th>Mahasiswa</Th>
                    <Th>Status</Th>
                    <Th>Catatan</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.students.length === 0 ? (
                    <TableEmpty colSpan={3}>
                      Belum ada mahasiswa terdaftar pada kelas ini.
                    </TableEmpty>
                  ) : (
                    data.students.map((student) => (
                      <tr key={student.id} className="hover:bg-cream/60">
                        <Td>
                          <p className="text-sm font-bold">{student.nama}</p>
                          <p className="font-mono text-[11px] text-ink/45">
                            {student.nim}
                          </p>
                        </Td>
                        <Td>
                          <Select
                            aria-label={`Status ${student.nama}`}
                            value={valueFor(student.id).status}
                            onChange={(event) =>
                              updateStatus(
                                student.id,
                                event.target.value as AttendanceStatusValue,
                              )
                            }
                            className="h-9 w-32 rounded-lg text-xs"
                          >
                            {STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {ATTENDANCE_LABELS[status]}
                              </option>
                            ))}
                          </Select>
                        </Td>
                        <Td>
                          <Input
                            aria-label={`Catatan ${student.nama}`}
                            value={valueFor(student.id).catatan}
                            onChange={(event) =>
                              updateNote(student.id, event.target.value)
                            }
                            placeholder="Opsional"
                            maxLength={200}
                            className="h-9 rounded-lg text-xs"
                          />
                        </Td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting || data.students.length === 0}
                >
                  {isSubmitting ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  Simpan pertemuan {meeting}
                </Button>
                <p className="flex items-center gap-1.5 text-[11px] text-ink/45">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {data.students.length} mahasiswa · data tersimpan per
                  pertemuan
                </p>
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card className="p-6">
          <p className="flex items-center gap-2 text-sm font-bold">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Pilih kelas untuk mengisi absensi.
          </p>
          <p className="mt-1 text-xs leading-5 text-ink/55">
            Setelah memilih kelas, Anda dapat mengisi status kehadiran untuk 13
            pertemuan.
          </p>
        </Card>
      )}
    </div>
  );
}
