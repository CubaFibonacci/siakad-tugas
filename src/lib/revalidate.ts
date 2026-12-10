import { revalidatePath } from "next/cache";

/**
 * Invalidasi seluruh halaman dashboard setelah mutasi Admin/Dosen/Mahasiswa.
 *
 * Dashboard setiap role memakai layout yang sama di `/dashboard`, sehingga
 * revalidasi level layout memastikan halaman Mahasiswa dan Orang Tua melihat
 * data terbaru tanpa menunggu cache kedaluwarsa.
 */
export function revalidateDashboardData(): void {
  revalidatePath("/dashboard", "layout");
}
