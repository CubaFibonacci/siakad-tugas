import { requireApiRole } from "@/lib/auth/api";
import { jsonError, jsonOk } from "@/lib/api/response";
import { getBehaviorForStudent } from "@/lib/data/academic";
import { verifyParentAccess } from "@/lib/security/verify-parent-access";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ studentId: string }> },
) {
  const auth = await requireApiRole("ORTU");
  if (!auth.ok) {
    return auth.response;
  }

  const { studentId } = await params;

  // ANTI-IDOR: parentUserId diambil dari sesi, bukan dari URL/body.
  const allowed = await verifyParentAccess(auth.user.id, studentId);

  if (!allowed) {
    return jsonError("Anda tidak memiliki akses ke data mahasiswa ini.", 403);
  }

  return jsonOk(await getBehaviorForStudent(studentId));
}
