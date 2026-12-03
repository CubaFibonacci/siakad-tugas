import type { Metadata } from "next";
import { Link2 } from "lucide-react";

import { AdminParentLinkManager } from "@/components/admin/admin-parent-link-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getParentLinkData } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: "Tautan Orang Tua",
};

export const instant = false;

export default async function AdminParentLinksPage() {
  await requireRole("ADMIN");
  const data = await getParentLinkData();

  return (
    <div>
      <PageHeader
        eyebrow="Admin · Tautan anak"
        title="Kendalikan akses orang tua."
        description="Akses orang tua ke data mahasiswa hanya diberikan melalui relasi ParentStudent yang dibuat di halaman ini. Endpoint orang tua selalu memverifikasi relasi tersebut."
        action={
          <Badge variant="lime">
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            Admin-only
          </Badge>
        }
      />
      <AdminParentLinkManager data={data} />
    </div>
  );
}
