import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * ATURAN KEAMANAN INTI (ANTI-IDOR)
 *
 * Jangan pernah memanggil fungsi ini dengan `parentUserId` yang berasal dari
 * URL/body. Nilai tersebut wajib diambil dari sesi yang sudah terverifikasi.
 *
 * Alur:
 *   parentUserId (dari sesi) → Parent.userId → ParentStudent → studentId
 *
 * Mengembalikan true HANYA jika parent tersebut benar-benar tertaut ke
 * mahasiswa yang diminta. Semua kegagalan (input kosong, parent tidak ada,
 * atau tautan tidak ada) menghasilkan false — pemanggil API wajib
 * menerjemahkannya menjadi HTTP 403 Forbidden.
 */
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
