import { requireApiRole } from "@/lib/auth/api";
import { jsonError, jsonOk } from "@/lib/api/response";
import { getGradesForStudent } from "@/lib/data/academic";

export async function GET() {
  const auth = await requireApiRole("MAHASISWA");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.studentId) {
    return jsonError("Profil mahasiswa tidak ditemukan.", 403);
  }

  // studentId selalu dari sesi; query string tidak pernah dibaca.
  return jsonOk(await getGradesForStudent(auth.user.studentId));
}
