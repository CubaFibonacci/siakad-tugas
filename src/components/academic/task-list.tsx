import { CheckCircle2, Clock, XCircle } from "lucide-react";

import { AssignmentSubmitButton } from "@/components/academic/assignment-submit-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { AssignmentRow } from "@/lib/dto";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export function TaskList({
  assignments,
  canSubmit = false,
}: {
  assignments: AssignmentRow[];
  canSubmit?: boolean;
}) {
  if (assignments.length === 0) {
    return (
      <Card className="p-5">
        <p className="text-sm font-bold">Tidak ada tugas pada semester ini.</p>
        <p className="mt-1 text-xs leading-5 text-ink/55">
          Tugas dari dosen akan muncul di sini beserta status pengumpulannya.
        </p>
      </Card>
    );
  }

  return (
    <ul className="space-y-3">
      {assignments.map((assignment) => {
        const submitted = Boolean(assignment.submission?.submittedAt);
        const late = !submitted && assignment.isLate;

        return (
          <li key={assignment.id}>
            <Card
              className={cn(
                "p-4 shadow-brutal-sm sm:p-5",
                late ? "bg-red-50" : submitted ? "bg-lime/20" : "bg-white",
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold tracking-wide text-ink/45">
                    {assignment.courseKode} · {assignment.className} · Semester{" "}
                    {assignment.semester}
                  </p>
                  <p className="mt-0.5 text-sm font-bold">{assignment.judul}</p>
                  <p className="text-[11px] text-ink/55">
                    {assignment.courseNama}
                  </p>
                  {assignment.deskripsi ? (
                    <p className="mt-2 max-w-2xl text-xs leading-5 text-ink/65">
                      {assignment.deskripsi}
                    </p>
                  ) : null}
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-ink/50">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Deadline {formatDateTime(assignment.deadline)}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  {submitted ? (
                    <Badge variant="lime">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Dikumpulkan
                    </Badge>
                  ) : late ? (
                    <Badge variant="danger">
                      <XCircle className="h-3 w-3" aria-hidden="true" />
                      Terlambat
                    </Badge>
                  ) : (
                    <Badge variant="outline">Belum dikumpulkan</Badge>
                  )}
                  {assignment.submission?.nilai !== null &&
                  assignment.submission?.nilai !== undefined ? (
                    <span className="text-sm font-bold">
                      Nilai {assignment.submission.nilai}
                    </span>
                  ) : null}
                  {canSubmit && !submitted ? (
                    <AssignmentSubmitButton
                      assignmentId={assignment.id}
                      late={late}
                    />
                  ) : null}
                </div>
              </div>

              {assignment.submission?.catatan ? (
                <p className="mt-3 rounded-lg border-2 border-dashed border-ink/20 bg-white/70 p-2.5 text-[11px] leading-5 text-ink/60">
                  {assignment.submission.catatan}
                </p>
              ) : null}
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
