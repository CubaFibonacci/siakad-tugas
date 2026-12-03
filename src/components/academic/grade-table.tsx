import { Table, TableEmpty, Td, Th } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { GradeRow } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";

function letterVariant(letter: string): "lime" | "purple" | "white" | "danger" {
  if (letter.startsWith("A")) return "lime";
  if (letter.startsWith("B")) return "purple";
  if (letter.startsWith("C")) return "white";
  return "danger";
}

export function GradeTable({
  grades,
  showStudent = false,
  showLecturer = true,
}: {
  grades: GradeRow[];
  showStudent?: boolean;
  showLecturer?: boolean;
}) {
  const columnCount =
    4 + (showStudent ? 1 : 0) + (showLecturer ? 1 : 0);

  return (
    <Table aria-label="Daftar nilai">
      <thead>
        <tr>
          {showStudent ? <Th>Mahasiswa</Th> : null}
          <Th>Mata kuliah</Th>
          <Th>Smt</Th>
          <Th>Nilai angka</Th>
          <Th>Huruf</Th>
          {showLecturer ? <Th>Dosen</Th> : null}
          <Th>Diperbarui</Th>
        </tr>
      </thead>
      <tbody>
        {grades.length === 0 ? (
          <TableEmpty colSpan={columnCount}>
            Belum ada nilai yang tercatat.
          </TableEmpty>
        ) : (
          grades.map((grade) => (
            <tr key={grade.id} className="hover:bg-cream/60">
              {showStudent ? (
                <Td>
                  <p className="text-sm font-bold">{grade.studentNama}</p>
                  <p className="font-mono text-[11px] text-ink/45">
                    {grade.studentNim}
                  </p>
                </Td>
              ) : null}
              <Td className="text-xs font-medium">{grade.mataKuliah}</Td>
              <Td className="text-xs font-bold">{grade.semester}</Td>
              <Td className="text-sm font-bold">{grade.nilaiAngka}</Td>
              <Td>
                <Badge variant={letterVariant(grade.nilaiHuruf)}>
                  {grade.nilaiHuruf}
                </Badge>
              </Td>
              {showLecturer ? (
                <Td className="text-xs text-ink/60">{grade.lecturerNama}</Td>
              ) : null}
              <Td className="text-[11px] whitespace-nowrap text-ink/50">
                {formatDateTime(grade.updatedAt)}
              </Td>
            </tr>
          ))
        )}
      </tbody>
    </Table>
  );
}
