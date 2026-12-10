import { Badge } from "@/components/ui/badge";
import { Table, TableEmpty, Td, Th } from "@/components/ui/table";
import type { AttendanceStatusValue, StudentAttendanceRow } from "@/lib/dto";
import { formatDate } from "@/lib/format";

export const ATTENDANCE_LABELS: Record<AttendanceStatusValue, string> = {
  HADIR: "Hadir",
  SAKIT: "Sakit",
  IZIN: "Izin",
  ALFA: "Alfa",
};

const ATTENDANCE_BADGES: Record<
  AttendanceStatusValue,
  "lime" | "purple" | "white" | "danger"
> = {
  HADIR: "lime",
  SAKIT: "purple",
  IZIN: "white",
  ALFA: "danger",
};

export function AttendanceTable({ rows }: { rows: StudentAttendanceRow[] }) {
  return (
    <Table aria-label="Riwayat absensi">
      <thead>
        <tr>
          <Th>Tanggal</Th>
          <Th>Pertemuan</Th>
          <Th>Mata kuliah</Th>
          <Th>Kelas</Th>
          <Th>Status</Th>
          <Th>Catatan</Th>
          <Th>Dosen</Th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <TableEmpty colSpan={7}>
            Belum ada riwayat absensi pada semester ini.
          </TableEmpty>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="hover:bg-cream/60">
              <Td className="text-xs whitespace-nowrap">
                {formatDate(row.tanggal)}
              </Td>
              <Td className="text-xs font-bold whitespace-nowrap">
                {row.pertemuan ? `Pertemuan ${row.pertemuan}` : "—"}
              </Td>
              <Td>
                <p className="text-sm font-bold">{row.courseNama}</p>
                <p className="font-mono text-[11px] text-ink/45">
                  {row.courseKode}
                </p>
              </Td>
              <Td className="text-xs">{row.className}</Td>
              <Td>
                <Badge variant={ATTENDANCE_BADGES[row.status]}>
                  {ATTENDANCE_LABELS[row.status]}
                </Badge>
              </Td>
              <Td>
                <p className="max-w-[260px] text-xs leading-5 text-ink/65">
                  {row.catatan ?? "—"}
                </p>
              </Td>
              <Td className="text-xs text-ink/60">{row.lecturerNama}</Td>
            </tr>
          ))
        )}
      </tbody>
    </Table>
  );
}

export function attendanceSummary(rows: StudentAttendanceRow[]) {
  return rows.reduce(
    (summary, row) => {
      summary[row.status] += 1;
      summary.total += 1;
      return summary;
    },
    { HADIR: 0, SAKIT: 0, IZIN: 0, ALFA: 0, total: 0 } as Record<
      AttendanceStatusValue | "total",
      number
    >,
  );
}
