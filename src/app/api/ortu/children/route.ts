import { requireApiRole } from "@/lib/auth/api";
import { jsonError, jsonOk } from "@/lib/api/response";
import { getParentChildren } from "@/lib/data/academic";

export async function GET() {
  const auth = await requireApiRole("ORTU");
  if (!auth.ok) {
    return auth.response;
  }

  if (!auth.user.parentId) {
    return jsonError("Profil orang tua tidak ditemukan.", 403);
  }

  return jsonOk(await getParentChildren(auth.user.parentId));
}
