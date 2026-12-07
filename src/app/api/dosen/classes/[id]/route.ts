import { requireApiRole } from "@/lib/auth/api";
import { jsonError, jsonOk } from "@/lib/api/response";
import { getClassDetailForLecturer } from "@/lib/data/learning";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole("DOSEN");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.lecturerId) {
    return jsonError("Profil dosen tidak ditemukan.", 403);
  }

  const { id } = await params;
  const detail = await getClassDetailForLecturer(auth.user.lecturerId, id);

  if (!detail) {
    return jsonError(
      "Kelas tidak ditemukan atau bukan kelas yang Anda ampu.",
      404,
    );
  }

  return jsonOk(detail);
}
