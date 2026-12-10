import type { Metadata } from "next";
import { NotebookPen } from "lucide-react";

import { DosenBehaviorManager } from "@/components/dosen/dosen-behavior-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import {
  getBehaviorForLecturer,
  getStudentOptionsForLecturer,
} from "@/lib/data/academic";

export const metadata: Metadata = {
  title: "Catatan Perilaku",
};

export const instant = false;

export default async function DosenBehaviorPage() {
  const user = await requireRole("DOSEN");

  if (!user.lecturerId) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Dosen · Perilaku"
          title="Profil dosen tidak ditemukan."
          description="Akun ini belum memiliki profil Lecturer."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil dosen.
        </Alert>
      </div>
    );
  }

  const [logs, students] = await Promise.all([
    getBehaviorForLecturer(user.lecturerId),
    getStudentOptionsForLecturer(user.lecturerId),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Dosen · Perilaku"
        title="Catatan perilaku mahasiswa."
        description="Catat perilaku positif, pelanggaran, atau catatan umum untuk mahasiswa di kelas yang Anda ampu. Mahasiswa dan orang tua yang terverifikasi dapat membaca catatan ini."
        action={
          <Badge variant="lime">
            <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
            {logs.length} catatan
          </Badge>
        }
      />
      <DosenBehaviorManager logs={logs} students={students} />
    </div>
  );
}
