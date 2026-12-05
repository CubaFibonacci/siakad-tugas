import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";

import { DosenGradeManager } from "@/components/dosen/dosen-grade-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import {
  getGradesForLecturer,
  getStudentPickerOptions,
} from "@/lib/data/academic";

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

  const [grades, students] = await Promise.all([
    getGradesForLecturer(user.lecturerId),
    getStudentPickerOptions(),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Dosen · Nilai"
        title="Input dan kelola nilai."
        description="Nilai tersimpan dengan lecturerId dari sesi Anda. Mengubah URL atau body request tidak dapat mengakses nilai dosen lain."
        action={
          <Badge variant="purple">
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            {grades.length} nilai
          </Badge>
        }
      />
      <DosenGradeManager grades={grades} students={students} />
    </div>
  );
}
