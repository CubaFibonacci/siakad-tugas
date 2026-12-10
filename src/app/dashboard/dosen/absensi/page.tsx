import type { Metadata } from "next";
import { CalendarCheck2 } from "lucide-react";

import { DosenAttendanceManager } from "@/components/dosen/dosen-attendance-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import {
  ATTENDANCE_MEETING_COUNT,
  getAttendanceGridForLecturer,
  getClassOptionsForLecturer,
} from "@/lib/data/learning";

export const metadata: Metadata = {
  title: "Absensi Kelas",
};

export const instant = false;

export default async function DosenAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string | string[] }>;
}) {
  const user = await requireRole("DOSEN");

  if (!user.lecturerId) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Dosen · Absensi"
          title="Profil dosen tidak ditemukan."
          description="Akun ini belum memiliki profil Lecturer."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil dosen.
        </Alert>
      </div>
    );
  }

  const params = await searchParams;
  const requestedClassId = Array.isArray(params.classId)
    ? params.classId[0]
    : params.classId;

  const classes = await getClassOptionsForLecturer(user.lecturerId);

  const selectedClassId =
    requestedClassId && classes.some((item) => item.id === requestedClassId)
      ? requestedClassId
      : (classes[0]?.id ?? "");

  const data = selectedClassId
    ? await getAttendanceGridForLecturer(user.lecturerId, selectedClassId)
    : null;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Dosen · Absensi"
        title="Absensi 13 pertemuan."
        description="Isi kehadiran setiap mahasiswa per pertemuan. Data disimpan terstruktur dan dapat diperbarui kembali."
        action={
          <Badge variant="lime">
            <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            {ATTENDANCE_MEETING_COUNT} pertemuan
          </Badge>
        }
      />

      <DosenAttendanceManager
        key={selectedClassId || "no-class"}
        classes={classes}
        data={data}
        selectedClassId={selectedClassId}
      />
    </div>
  );
}
