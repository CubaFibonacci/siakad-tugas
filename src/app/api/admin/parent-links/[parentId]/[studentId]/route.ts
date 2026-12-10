import { recordAuditEvent } from "@/lib/audit/log";
import { requireApiRole } from "@/lib/auth/api";
import { prisma } from "@/lib/prisma";
import { rejectCrossOrigin } from "@/lib/api/request";
import { jsonError, jsonOk } from "@/lib/api/response";
import { revalidateDashboardData } from "@/lib/revalidate";

export async function DELETE(
  request: Request,
  {
    params,
  }: { params: Promise<{ parentId: string; studentId: string }> },
) {
  const originError = rejectCrossOrigin(request);
  if (originError) {
    return originError;
  }

  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) {
    return auth.response;
  }

  const { parentId, studentId } = await params;

  const deleted = await prisma.parentStudent.deleteMany({
    where: { parentId, studentId },
  });

  if (deleted.count === 0) {
    return jsonError("Tautan tidak ditemukan.", 404);
  }

  await recordAuditEvent({
    action: "PARENT_LINK_DELETE",
    actor: auth.user,
    entityType: "parent_link",
    entityId: `${parentId}:${studentId}`,
    metadata: { parentId, studentId },
    request,
  });

  revalidateDashboardData();

  return jsonOk({ parentId, studentId, deleted: true });
}
