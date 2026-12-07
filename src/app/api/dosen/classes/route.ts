import { requireApiRole } from "@/lib/auth/api";
import { jsonError, jsonOk } from "@/lib/api/response";
import { getClassesForLecturer } from "@/lib/data/learning";

export async function GET() {
  const auth = await requireApiRole("DOSEN");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.lecturerId) {
    return jsonError("Profil dosen tidak ditemukan.", 403);
  }

  return jsonOk(await getClassesForLecturer(auth.user.lecturerId));
}
