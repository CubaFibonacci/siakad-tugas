import { requireApiRole } from "@/lib/auth/api";
import { jsonOk } from "@/lib/api/response";
import { getStudentsForDosen } from "@/lib/data/academic";

export async function GET() {
  const auth = await requireApiRole("DOSEN");
  if (!auth.ok) {
    return auth.response;
  }

  return jsonOk(await getStudentsForDosen());
}
