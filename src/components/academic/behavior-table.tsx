import { Badge } from "@/components/ui/badge";
import { Table, TableEmpty, Td, Th } from "@/components/ui/table";
import type { BehaviorCategoryValue, BehaviorRow } from "@/lib/dto";
import { formatDate } from "@/lib/format";

export const BEHAVIOR_CATEGORY_LABELS: Record<
  BehaviorCategoryValue,
  string
> = {
  POSITIF: "Positif",
  PELANGGARAN: "Pelanggaran",
  CATATAN: "Catatan",
};

export const BEHAVIOR_CATEGORY_BADGE: Record<
  BehaviorCategoryValue,
  "lime" | "danger" | "white"
> = {
  POSITIF: "lime",
  PELANGGARAN: "danger",
  CATATAN: "white",
};

export function BehaviorTable({
  logs,
  showStudent = false,
}: {
  logs: BehaviorRow[];
  showStudent?: boolean;
}) {
  const columnCount = 4 + (showStudent ? 1 : 0);

  return (
    <Table aria-label="Daftar catatan perilaku">
      <thead>
        <tr>
          {showStudent ? <Th>Mahasiswa</Th> : null}
          <Th>Tanggal</Th>
          <Th>Kategori</Th>
          <Th>Deskripsi</Th>
          <Th>Dosen</Th>
        </tr>
      </thead>
      <tbody>
        {logs.length === 0 ? (
          <TableEmpty colSpan={columnCount}>
            Belum ada catatan perilaku.
          </TableEmpty>
        ) : (
          logs.map((log) => (
            <tr key={log.id} className="hover:bg-cream/60">
              {showStudent ? (
                <Td>
                  <p className="text-sm font-bold">{log.studentNama}</p>
                  <p className="font-mono text-[11px] text-ink/45">
                    {log.studentNim}
                  </p>
                </Td>
              ) : null}
              <Td className="text-xs whitespace-nowrap">
                {formatDate(log.tanggal)}
              </Td>
              <Td>
                <Badge variant={BEHAVIOR_CATEGORY_BADGE[log.kategori]}>
                  {BEHAVIOR_CATEGORY_LABELS[log.kategori]}
                </Badge>
              </Td>
              <Td>
                <p className="max-w-[360px] text-xs leading-5 text-ink/70">
                  {log.deskripsi}
                </p>
              </Td>
              <Td className="text-xs text-ink/60">{log.lecturerNama}</Td>
            </tr>
          ))
        )}
      </tbody>
    </Table>
  );
}
