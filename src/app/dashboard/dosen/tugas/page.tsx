import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";

import { DosenAssignmentManager } from "@/components/dosen/dosen-assignment-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import {
  getAssignmentsForLecturer,
  getClassOptionsForLecturer,
} from "@/lib/data/learning";

export const metadata: Metadata = {
  title: "Tugas",
};

export const instant = false;

export default async function DosenAssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string | string[] }>;
}) {
  const user = await requireRole("DOSEN");

  if (!user.lecturerId) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Dosen · Tugas"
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
  const requestedClassId =
    typeof params.classId === "string" ? params.classId : undefined;

  const [assignments, classes] = await Promise.all([
    getAssignmentsForLecturer(user.lecturerId),
    getClassOptionsForLecturer(user.lecturerId),
  ]);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Dosen · Tugas"
        title="Tugas & pengumpulan."
        description="Buat tugas untuk kelas yang Anda ampu dan pantau jumlah mahasiswa yang sudah mengumpulkan."
        action={
          <Badge variant="purple">
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            {assignments.length} tugas
          </Badge>
        }
      />

      <DosenAssignmentManager
        assignments={assignments}
        classes={classes}
        defaultClassId={requestedClassId}
      />
    </div>
  );
}
