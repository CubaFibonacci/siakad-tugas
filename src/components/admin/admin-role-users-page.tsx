import type { LucideIcon } from "lucide-react";

import { AdminUserManager } from "@/components/admin/admin-user-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { ROLE_LABELS, type AppRole } from "@/lib/auth/roles";
import {
  getAdminUsers,
  getParentOptions,
  getStudentOptions,
} from "@/lib/data/admin";

const ROLE_BADGE: Record<
  AppRole,
  "purple" | "lime" | "white" | "outline"
> = {
  ADMIN: "purple",
  DOSEN: "lime",
  MAHASISWA: "white",
  ORTU: "outline",
};

export async function AdminRoleUsersPage({
  role,
  title,
  description,
  icon: Icon,
}: {
  role: AppRole;
  title: string;
  description: string;
  icon: LucideIcon;
}) {
  const currentUser = await requireRole("ADMIN");
  const [roleUsers, parentOptions, studentOptions] = await Promise.all([
    getAdminUsers(role),
    role === "MAHASISWA" ? getParentOptions() : Promise.resolve([]),
    role === "ORTU" ? getStudentOptions() : Promise.resolve([]),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow={`Admin · Pengguna · ${ROLE_LABELS[role]}`}
        title={title}
        description={description}
        action={
          <Badge variant={ROLE_BADGE[role]}>
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {roleUsers.length} akun
          </Badge>
        }
      />
      <AdminUserManager
        users={roleUsers}
        parentOptions={parentOptions}
        studentOptions={studentOptions}
        currentUserId={currentUser.id}
        lockedRole={role}
      />
    </div>
  );
}
