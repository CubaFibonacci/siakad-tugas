import "server-only";

import type { Prisma } from "@prisma/client";

import type { AppRole } from "@/lib/auth/roles";
import { prisma } from "@/lib/prisma";
import { hashClientIp, getUserAgent } from "@/lib/security/request-meta";

import type { AuditAction } from "./actions";

export type AuditActor = {
  id: string;
  email: string;
  role: AppRole;
};

export type AuditMetadata = Record<
  string,
  string | number | boolean | null
>;

type AuditEvent = {
  action: AuditAction;
  actor?: AuditActor | null;
  actorEmail?: string | null;
  entityType: string;
  entityId?: string | null;
  metadata?: AuditMetadata;
  request?: Request;
};

/**
 * Audit log bersifat best-effort: kegagalan menulis log tidak boleh membuat
 * operasi utama (mis. login) gagal. Jangan pernah mengirim password, NIK,
 * token, atau data sensitif lain ke metadata.
 */
export async function recordAuditEvent(event: AuditEvent): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: event.actor?.id ?? null,
        actorEmail: event.actor?.email ?? event.actorEmail ?? null,
        actorRole: event.actor?.role ?? null,
        action: event.action,
        entityType: event.entityType,
        entityId: event.entityId ?? null,
        metadata: event.metadata
          ? (event.metadata as Prisma.InputJsonObject)
          : undefined,
        ipHash: event.request ? hashClientIp(event.request) : null,
        userAgent: event.request ? getUserAgent(event.request) : null,
      },
    });
  } catch (error) {
    console.error("Gagal menulis audit log:", error);
  }
}
