import { requireApiRole } from "@/lib/auth/api";
import { jsonError, jsonOk } from "@/lib/api/response";
import { getBehaviorForStudent } from "@/lib/data/academic";

export async function GET() {
  const auth = await requireApiRole("MAHASISWA");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.studentId) {
    return jsonError("Profil mahasiswa tidak ditemukan.", 403);
  }

  return jsonOk(await getBehaviorForStudent(auth.user.studentId));
}
