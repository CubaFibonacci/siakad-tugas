import type { Metadata } from "next";
import { GraduationCap, Users } from "lucide-react";

import { PageHeader } from "@/components/dashboard/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Table, TableEmpty, Td, Th } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { getStudentsForDosen } from "@/lib/data/academic";
import { formatScore } from "@/lib/format";

export const metadata: Metadata = {
  title: "Mahasiswa Dosen",
};

export const instant = false;

export default async function DosenStudentsPage() {
  const user = await requireRole("DOSEN");

  if (!user.lecturerId) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Dosen · Mahasiswa"
          title="Profil dosen tidak ditemukan."
          description="Akun ini belum memiliki profil Lecturer."
        />
        <Alert variant="error">
          Hubungi Admin untuk melengkapi profil dosen.
        </Alert>
      </div>
    );
  }

  const students = await getStudentsForDosen();

  return (
    <div>
      <PageHeader
        eyebrow="Dosen · Mahasiswa"
        title="Daftar mahasiswa."
        description="Data ini digunakan untuk memilih mahasiswa saat menginput nilai atau catatan perilaku. Identitas sensitif seperti NIK tidak ditampilkan di area dosen."
        action={
          <Badge variant="lime">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {students.length} mahasiswa
          </Badge>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Profil mahasiswa</CardTitle>
          <CardDescription>
            Rata-rata dihitung dari seluruh nilai yang tercatat, termasuk nilai
            dari dosen lain.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table aria-label="Daftar mahasiswa">
            <thead>
              <tr>
                <Th>Mahasiswa</Th>
                <Th>NIM</Th>
                <Th>Program studi</Th>
                <Th>Smt</Th>
                <Th>Nilai</Th>
                <Th>Rata-rata</Th>
                <Th>Perilaku</Th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <TableEmpty colSpan={7}>
                  Belum ada profil mahasiswa di database.
                </TableEmpty>
              ) : (
                students.map((student) => (
                  <tr key={student.id} className="hover:bg-cream/60">
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-brand font-display text-[10px] shadow-brutal-sm">
                          {student.nama.charAt(0).toUpperCase()}
                        </span>
                        <span className="text-sm font-bold">{student.nama}</span>
                      </div>
                    </Td>
                    <Td className="font-mono text-xs">{student.nim}</Td>
                    <Td className="text-xs">{student.prodi}</Td>
                    <Td className="text-xs font-bold">{student.semester}</Td>
                    <Td className="text-xs font-bold">{student.gradeCount}</Td>
                    <Td className="text-sm font-bold">
                      {formatScore(student.averageScore)}
                    </Td>
                    <Td className="text-xs font-bold">
                      {student.behaviorCount}
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>

          <p className="mt-3 flex items-center gap-2 text-[11px] text-ink/45">
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            NIK dan data pribadi lain hanya tersedia untuk Admin dan mahasiswa
            yang bersangkutan.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
