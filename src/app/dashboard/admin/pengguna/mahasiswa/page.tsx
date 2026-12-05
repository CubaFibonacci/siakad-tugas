import type { Metadata } from "next";
import { GraduationCap } from "lucide-react";

import { AdminRoleUsersPage } from "@/components/admin/admin-role-users-page";

export const metadata: Metadata = {
  title: "Kelola Mahasiswa",
};

export const instant = false;

export default function AdminStudentsPage() {
  return (
    <AdminRoleUsersPage
      role="MAHASISWA"
      title="Kelola mahasiswa."
      description="Buat akun mahasiswa, perbarui NIM/NIK/prodi/semester, tautkan orang tua, atau ubah role selama data akademik dan relasi sudah bersih."
      icon={GraduationCap}
    />
  );
}
