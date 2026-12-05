import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { AdminRoleUsersPage } from "@/components/admin/admin-role-users-page";

export const metadata: Metadata = {
  title: "Kelola Orang Tua",
};

export const instant = false;

export default function AdminParentsPage() {
  return (
    <AdminRoleUsersPage
      role="ORTU"
      title="Kelola orang tua."
      description="Buat akun orang tua dan pilih mahasiswa yang dapat dipantau. Tautan anak dapat diubah dari formulir ini atau halaman Tautan Anak."
      icon={ShieldCheck}
    />
  );
}
