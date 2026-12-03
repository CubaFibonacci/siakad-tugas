import { redirect } from "next/navigation";

import { ROLE_HOME } from "@/lib/auth/roles";
import { requireSessionUser } from "@/lib/auth/session";

export const instant = false;

export default async function DashboardIndexPage() {
  const user = await requireSessionUser();
  redirect(ROLE_HOME[user.role]);
}
