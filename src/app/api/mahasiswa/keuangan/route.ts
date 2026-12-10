import { requireApiRole } from "@/lib/auth/api";
import { jsonError, jsonOk } from "@/lib/api/response";
import { getStudentFinanceOverview } from "@/lib/data/learning";

export async function GET() {
  const auth = await requireApiRole("MAHASISWA");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.studentId) {
    return jsonError("Profil mahasiswa tidak ditemukan.", 403);
  }

  return jsonOk(await getStudentFinanceOverview(auth.user.studentId));
}
