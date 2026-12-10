import type { Metadata } from "next";
import { Wallet } from "lucide-react";

import { AdminFundingManager } from "@/components/admin/admin-funding-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getStudentFundingOverview } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: "Pembiayaan Mahasiswa",
};

export const instant = false;

export default async function AdminFundingPage() {
  await requireRole("ADMIN");
  const students = await getStudentFundingOverview();
  const beasiswa = students.filter(
    (student) => student.fundingType === "BEASISWA",
  ).length;
  const mandiri = students.length - beasiswa;

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Admin · Pembiayaan"
        title="Mahasiswa beasiswa & mandiri."
        description="Pantau jalur pembiayaan setiap mahasiswa, filter berdasarkan kelompok, dan perbarui status beasiswa/mandiri."
        action={
          <div className="flex flex-wrap gap-2">
            <Badge variant="lime">{beasiswa} beasiswa</Badge>
            <Badge variant="white">
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              {mandiri} mandiri
            </Badge>
          </div>
        }
      />
      <AdminFundingManager students={students} />
    </div>
  );
}
