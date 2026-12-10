import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";

import { DosenGradeManager } from "@/components/dosen/dosen-grade-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import {
  getGradesForLecturer,
  getStudentsForDosen,
} from "@/lib/data/academic";
import { getClassOptionsForLecturer } from "@/lib/data/learning";

export const metadata: Metadata = {
  title: "Input Nilai",
};

export const instant = false;

export default async function DosenGradesPage() {
  const user = await requireRole("DOSEN");

  if (!user.lecturerId) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Dosen · Nilai"
          title="Profil dosen tidak ditemukan."
          description="Akun ini belum memiliki profil Lecturer."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil dosen.
        </Alert>
      </div>
    );
  }

  const [grades, classes, students] = await Promise.all([
    getGradesForLecturer(user.lecturerId),
    getClassOptionsForLecturer(user.lecturerId),
    getStudentsForDosen(user.lecturerId),
  ]);

  const studentOptions = students.map((student) => ({
    id: student.id,
    nim: student.nim,
    nama: student.nama,
    prodi: student.prodi,
    semester: student.semester,
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Dosen · Nilai"
        title="Input dan kelola nilai."
        description="Nilai hanya dapat diinput untuk mahasiswa pada kelas yang Anda ampu. lecturerId, mata kuliah, semester, dan SKS diambil dari kelas di server."
        action={
          <div className="flex flex-wrap gap-2">
            <Badge variant="purple">
              <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
              {grades.length} nilai
            </Badge>
            <Badge variant="lime">{classes.length} kelas</Badge>
          </div>
        }
      />

      <section aria-labelledby="dosen-grades-heading" className="space-y-4">
        <div>
          <h2
            id="dosen-grades-heading"
            className="font-display text-2xl leading-tight"
          >
            Nilai mahasiswa
          </h2>
          <p className="mt-1 text-xs leading-5 text-ink/55">
            Pilih kelas, lalu mahasiswa. Nilai huruf dihitung ulang di server
            dari nilai angka.
          </p>
        </div>
        <DosenGradeManager
          grades={grades}
          students={studentOptions}
          classes={classes}
        />
      </section>
    </div>
  );
}
