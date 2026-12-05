import type { Metadata } from "next";
import { UserRound } from "lucide-react";

import { AdminRoleUsersPage } from "@/components/admin/admin-role-users-page";

export const metadata: Metadata = {
  title: "Kelola Dosen",
};

export const instant = false;

export default function AdminLecturersPage() {
  return (
    <AdminRoleUsersPage
      role="DOSEN"
      title="Kelola dosen."
      description="Kelola profil pengajar dan identitas NIDN/NIDK. Identitas bersifat opsional jika dosen belum memilikinya, dan role dapat diubah selama belum ada nilai atau catatan perilaku."
      icon={UserRound}
    />
  );
}
