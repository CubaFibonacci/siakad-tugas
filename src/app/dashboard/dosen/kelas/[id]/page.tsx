import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  ClipboardList,
  GraduationCap,
  MapPin,
  NotebookPen,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableEmpty, Td, Th } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { dayLabel, getClassDetailForLecturer } from "@/lib/data/learning";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Detail Kelas",
};

export const instant = false;

export default async function DosenClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRole("DOSEN");

  if (!user.lecturerId) {
    notFound();
  }

  const { id } = await params;
  const detail = await getClassDetailForLecturer(user.lecturerId, id);

  if (!detail) {
    notFound();
  }

  const { classRow, students, schedules, assignments } = detail;
  const totalAlfa = students.reduce(
    (total, student) => total + student.attendance.alfa,
    0,
  );
  const gradedCount = students.filter((student) => student.grade !== null)
    .length;

  return (
    <div className="space-y-7">
      <Link
        href="/dashboard/dosen/kelas"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-ink/55 hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Kembali ke daftar kelas
      </Link>

      <PageHeader
        eyebrow={`Dosen · ${classRow.courseKode}`}
        title={`${classRow.courseNama} — ${classRow.nama}.`}
        description={`${classRow.sks} SKS · Semester ${classRow.semester} · ${classRow.prodi}. Data hanya dapat dibuka oleh dosen pengampu kelas.`}
        action={
          <div className="flex flex-wrap gap-2">
            <Badge variant="purple">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {classRow.studentCount} mahasiswa
            </Badge>
            <Link
              href={`/dashboard/dosen/tugas?classId=${classRow.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-lime px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase shadow-brutal-sm"
            >
              <NotebookPen className="h-3 w-3" aria-hidden="true" />
              Buat tugas
            </Link>
          </div>
        }
      />

      <section
        aria-label="Ringkasan kelas"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Mahasiswa"
          value={classRow.studentCount}
          icon={GraduationCap}
          accent="purple"
          hint="Terdaftar pada kelas"
        />
        <StatCard
          label="Sudah dinilai"
          value={`${gradedCount}/${students.length}`}
          icon={BookOpen}
          accent="lime"
          hint="Nilai kelas ini"
        />
        <StatCard
          label="Alfa tercatat"
          value={totalAlfa}
          icon={CalendarClock}
          accent={totalAlfa > 0 ? "orange" : "cream"}
          hint="Akumulasi absensi"
        />
        <StatCard
          label="Tugas"
          value={assignments.length}
          icon={ClipboardList}
          accent="white"
          hint="Tugas kelas ini"
        />
      </section>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Mahasiswa, absensi & progres nilai</CardTitle>
              <p className="mt-1 text-xs leading-5 text-ink/55">
                Progres = 60% komponen nilai (jika sudah ada) + 40% rasio
                kehadiran.
              </p>
            </div>
            <Badge variant="outline">{students.length} mahasiswa</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Table aria-label="Mahasiswa pada kelas">
            <thead>
              <tr>
                <Th>Mahasiswa</Th>
                <Th>Hadir</Th>
                <Th>Sakit</Th>
                <Th>Izin</Th>
                <Th>Alfa</Th>
                <Th>Nilai</Th>
                <Th>Progres</Th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <TableEmpty colSpan={7}>
                  Belum ada mahasiswa terdaftar pada kelas ini.
                </TableEmpty>
              ) : (
                students.map((student) => (
                  <tr key={student.studentId} className="hover:bg-cream/60">
                    <Td>
                      <p className="text-sm font-bold">{student.nama}</p>
                      <p className="font-mono text-[11px] text-ink/45">
                        {student.nim}
                      </p>
                    </Td>
                    <Td className="text-xs font-bold">
                      {student.attendance.hadir}
                    </Td>
                    <Td className="text-xs">{student.attendance.sakit}</Td>
                    <Td className="text-xs">{student.attendance.izin}</Td>
                    <Td className="text-xs font-bold">
                      {student.attendance.alfa > 0 ? (
                        <Badge variant="danger">
                          {student.attendance.alfa}
                        </Badge>
                      ) : (
                        student.attendance.alfa
                      )}
                    </Td>
                    <Td>
                      {student.grade ? (
                        <span className="flex items-center gap-2">
                          <span className="text-sm font-bold">
                            {student.grade.nilaiAngka}
                          </span>
                          <Badge
                            variant={
                              student.grade.nilaiHuruf.startsWith("A")
                                ? "lime"
                                : student.grade.nilaiHuruf.startsWith("B")
                                  ? "purple"
                                  : student.grade.nilaiHuruf.startsWith("C")
                                    ? "white"
                                    : "danger"
                            }
                          >
                            {student.grade.nilaiHuruf}
                          </Badge>
                        </span>
                      ) : (
                        <span className="text-xs text-ink/40">—</span>
                      )}
                    </Td>
                    <Td>
                      <div className="flex min-w-28 items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full border border-ink bg-white">
                          <div
                            className="h-full bg-brand"
                            style={{ width: `${student.progressPercent}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] font-bold">
                          {student.progressPercent}%
                        </span>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5" aria-hidden="true" />
              Jadwal kelas
            </CardTitle>
          </CardHeader>
          <CardContent>
            {schedules.length === 0 ? (
              <p className="text-xs text-ink/50">Belum ada jadwal rutin.</p>
            ) : (
              <ul className="space-y-2">
                {schedules.map((schedule) => (
                  <li
                    key={schedule.id}
                    className="flex items-center justify-between gap-3 rounded-xl border-2 border-ink/15 bg-cream p-3"
                  >
                    <div>
                      <p className="text-sm font-bold">
                        {dayLabel(schedule.hari)}
                      </p>
                      <p className="flex items-center gap-1.5 text-[11px] text-ink/55">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {schedule.ruang}
                      </p>
                    </div>
                    <Badge variant="purple">
                      {schedule.mulai}–{schedule.selesai}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5" aria-hidden="true" />
                Tugas kelas
              </CardTitle>
              <Link
                href={`/dashboard/dosen/tugas?classId=${classRow.id}`}
                className="text-[11px] font-bold underline decoration-dotted underline-offset-4"
              >
                Kelola tugas
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {assignments.length === 0 ? (
              <p className="text-xs text-ink/50">Belum ada tugas.</p>
            ) : (
              <ul className="space-y-2">
                {assignments.map((assignment) => (
                  <li
                    key={assignment.id}
                    className="rounded-xl border-2 border-ink/15 bg-cream p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold">{assignment.judul}</p>
                        <p className="mt-0.5 text-[11px] text-ink/55">
                          Deadline {formatDateTime(assignment.deadline)}
                        </p>
                      </div>
                      <Badge variant="white">
                        {assignment.submittedCount}/
                        {assignment.totalStudents}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href={`/dashboard/dosen/tugas?classId=${classRow.id}`}
              className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-ink/55 hover:text-ink"
            >
              Buat tugas baru
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
