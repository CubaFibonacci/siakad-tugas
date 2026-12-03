import "server-only";

import type { ChildOption } from "@/lib/dto";
import { verifyParentAccess } from "@/lib/security/verify-parent-access";

import { getParentChildren } from "./academic";

export type OrtuChildResolution = {
  children: ChildOption[];
  selected: ChildOption | null;
  denied: boolean;
};

/**
 * Menentukan anak yang boleh dilihat pada halaman Server Component.
 *
 * `parentUserId` berasal dari sesi. Jika halaman menerima `studentId` dari
 * query string (mis. ?anak=...), nilai itu TIDAK dipercaya sebelum
 * diverifikasi lewat verifyParentAccess().
 */
export async function resolveOrtuChild(
  parentId: string,
  parentUserId: string,
  requestedStudentId?: string,
): Promise<OrtuChildResolution> {
  const children = await getParentChildren(parentId);

  if (!requestedStudentId) {
    return { children, selected: children[0] ?? null, denied: false };
  }

  const allowed = await verifyParentAccess(parentUserId, requestedStudentId);

  if (!allowed) {
    return { children, selected: null, denied: true };
  }

  const selected =
    children.find((child) => child.id === requestedStudentId) ?? null;

  return { children, selected, denied: selected === null };
}
