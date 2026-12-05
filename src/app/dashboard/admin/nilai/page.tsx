import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";

import { AdminGradeManager } from "@/components/admin/admin-grade-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import {
  getAllGradesForAdmin,
  getLecturerOptions,
} from "@/lib/data/academic";
import { getStudentOptions } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: "Kelola Nilai",
};

export const instant = false;

export default async function AdminGradesPage() {
  await requireRole("ADMIN");
  const [grades, students, lecturers] = await Promise.all([
    getAllGradesForAdmin(),
    getStudentOptions(),
    getLecturerOptions(),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Admin · Nilai"
        title="Kelola nilai mahasiswa."
        description="Tambah, ubah, atau hapus nilai lintas mahasiswa dan dosen. Nilai huruf selalu dihitung ulang di server dari nilai angka."
        action={
          <Badge variant="lime">
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            {grades.length} nilai
          </Badge>
        }
      />
      <AdminGradeManager
        grades={grades}
        students={students}
        lecturers={lecturers}
      />
    </div>
  );
}
