import type { Metadata } from "next";
import { Users } from "lucide-react";

import { AdminUserManager } from "@/components/admin/admin-user-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getAdminUsers } from "@/lib/data/admin";
import type { ParentOption, StudentOption } from "@/lib/dto";

export const metadata: Metadata = {
  title: "Kelola Pengguna",
};

export const instant = false;

export default async function AdminUsersPage() {
  const currentUser = await requireRole("ADMIN");
  const users = await getAdminUsers();

  const parentOptions: ParentOption[] = users
    .filter((user) => user.parent !== null)
    .map((user) => ({
      id: user.parent!.id,
      nama: user.parent!.nama,
      email: user.email,
      noHp: user.parent!.noHp,
      children: user.parent!.children.map((child) => ({
        studentId: child.id,
        nim: child.nim,
        nama: child.nama,
      })),
    }))
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));

  const studentOptions: StudentOption[] = users
    .filter((user) => user.student !== null)
    .map((user) => ({
      id: user.student!.id,
      nim: user.student!.nim,
      nama: user.student!.nama,
      prodi: user.student!.prodi,
      semester: user.student!.semester,
    }))
    .sort((a, b) => a.nama.localeCompare(b.nama, "id"));

  return (
    <div>
      <PageHeader
        eyebrow="Admin · Pengguna"
        title="Kelola akun SIAKAD."
        description="Buat akun, reset password, nonaktifkan, tautkan relasi, atau ubah role dengan konfirmasi. Perubahan role hanya berhasil jika profil lama belum memiliki data akademik atau relasi."
        action={
          <Badge variant="purple">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {users.length} akun
          </Badge>
        }
      />
      <AdminUserManager
        users={users}
        parentOptions={parentOptions}
        studentOptions={studentOptions}
        currentUserId={currentUser.id}
      />
    </div>
  );
}
