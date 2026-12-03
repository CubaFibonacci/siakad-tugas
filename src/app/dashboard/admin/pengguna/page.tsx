import type { Metadata } from "next";
import { Users } from "lucide-react";

import { AdminUserManager } from "@/components/admin/admin-user-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getAdminUsers } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: "Kelola Pengguna",
};

export const instant = false;

export default async function AdminUsersPage() {
  await requireRole("ADMIN");
  const users = await getAdminUsers();

  return (
    <div>
      <PageHeader
        eyebrow="Admin · Pengguna"
        title="Kelola akun SIAKAD."
        description="Buat akun, reset password, nonaktifkan, atau hapus pengguna. Role tidak dapat diubah setelah akun dibuat agar jejak akademik tetap konsisten."
        action={
          <Badge variant="purple">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {users.length} akun
          </Badge>
        }
      />
      <AdminUserManager users={users} />
    </div>
  );
}
