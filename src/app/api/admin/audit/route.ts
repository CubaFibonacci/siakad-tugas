import { requireApiRole } from "@/lib/auth/api";
import { validationError } from "@/lib/api/request";
import { jsonOk } from "@/lib/api/response";
import { getAuditLogs } from "@/lib/data/admin";
import { auditQuerySchema } from "@/lib/validation/audit";

export async function GET(request: Request) {
  const auth = await requireApiRole("ADMIN");
  if (!auth.ok) {
    return auth.response;
  }

  const url = new URL(request.url);
  const parsed = auditQuerySchema.safeParse({
    action: url.searchParams.get("action") || undefined,
    q: url.searchParams.get("q") || undefined,
    limit: url.searchParams.get("limit") || undefined,
  });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const logs = await getAuditLogs({
    ...parsed.data,
    limit: parsed.data.limit ?? 100,
  });

  return jsonOk(logs);
}
