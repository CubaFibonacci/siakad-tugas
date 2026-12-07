import "server-only";

import { prisma } from "@/lib/prisma";

export async function verifyParentAccess(
  parentUserId: string,
  studentId: string,
): Promise<boolean> {
  if (typeof parentUserId !== "string" || typeof studentId !== "string") {
    return false;
  }

  const normalizedParentUserId = parentUserId.trim();
  const normalizedStudentId = studentId.trim();

  if (!normalizedParentUserId || !normalizedStudentId) {
    return false;
  }

  const parent = await prisma.parent.findUnique({
    where: { userId: normalizedParentUserId },
    select: { id: true },
  });

  if (!parent) {
    return false;
  }

  const link = await prisma.parentStudent.findUnique({
    where: {
      parentId_studentId: {
        parentId: parent.id,
        studentId: normalizedStudentId,
      },
    },
    select: { parentId: true },
  });

  return link !== null;
}
