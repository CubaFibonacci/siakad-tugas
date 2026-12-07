import { PageHeader } from "@/components/dashboard/page-header";
import { Alert } from "@/components/ui/alert";

export function StudentProfileMissing({ eyebrow }: { eyebrow: string }) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title="Profil mahasiswa tidak ditemukan."
        description="Akun ini memiliki role MAHASISWA, tetapi belum memiliki profil Student."
      />
      <Alert variant="error">
        Hubungi Admin untuk melengkapi profil mahasiswa sebelum menggunakan
        dashboard.
      </Alert>
    </div>
  );
}
