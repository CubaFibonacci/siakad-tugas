import { z } from "zod";

import { AUDIT_ACTIONS } from "@/lib/audit/actions";

export const auditQuerySchema = z
  .object({
    action: z.enum(AUDIT_ACTIONS).optional(),
    q: z.string().trim().max(100).optional(),
    limit: z.coerce.number().int().min(1).max(200).optional(),
  })
  .strict();

export type AuditQuery = z.infer<typeof auditQuerySchema>;
