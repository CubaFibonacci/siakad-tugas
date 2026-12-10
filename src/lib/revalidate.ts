import { revalidatePath } from "next/cache";

export function revalidateDashboardData(): void {
  revalidatePath("/dashboard", "layout");
  revalidatePath("/dashboard/admin", "layout");
  revalidatePath("/dashboard/dosen", "layout");
  revalidatePath("/dashboard/mahasiswa", "layout");
  revalidatePath("/dashboard/ortu", "layout");

  revalidatePath("/dashboard/mahasiswa/tugas");
  revalidatePath("/dashboard/mahasiswa/keuangan");
  revalidatePath("/dashboard/mahasiswa/nilai");
  revalidatePath("/dashboard/mahasiswa/absensi");
  revalidatePath("/dashboard/mahasiswa/perilaku");
  revalidatePath("/dashboard/mahasiswa/transkrip");
  revalidatePath("/dashboard/mahasiswa/jadwal");
  revalidatePath("/dashboard/mahasiswa/kalender");

  revalidatePath("/dashboard/ortu/tugas");
  revalidatePath("/dashboard/ortu/keuangan");
  revalidatePath("/dashboard/ortu/nilai");
  revalidatePath("/dashboard/ortu/absensi");
  revalidatePath("/dashboard/ortu/perilaku");
  revalidatePath("/dashboard/ortu/jadwal");
  revalidatePath("/dashboard/ortu/kalender");

  revalidatePath("/dashboard/dosen/tugas");
  revalidatePath("/dashboard/dosen/nilai");
  revalidatePath("/dashboard/dosen/perilaku");
  revalidatePath("/dashboard/dosen/absensi");
  revalidatePath("/dashboard/dosen/kelas");
  revalidatePath("/dashboard/dosen/mahasiswa");
  revalidatePath("/dashboard/dosen/jadwal");
  revalidatePath("/dashboard/dosen/kalender");

  revalidatePath("/dashboard/admin/keuangan");
  revalidatePath("/dashboard/admin/pembiayaan");
  revalidatePath("/dashboard/admin/nilai");
  revalidatePath("/dashboard/admin/akademik");
  revalidatePath("/dashboard/admin/pengguna");
}

export function revalidateMahasiswaData(): void {
  revalidatePath("/dashboard/mahasiswa", "layout");
  revalidatePath("/dashboard/mahasiswa/tugas");
  revalidatePath("/dashboard/mahasiswa/keuangan");
  revalidatePath("/dashboard/mahasiswa/nilai");
  revalidatePath("/dashboard/mahasiswa/absensi");
  revalidatePath("/dashboard/mahasiswa/perilaku");
  revalidatePath("/dashboard/mahasiswa/transkrip");
  revalidatePath("/dashboard/mahasiswa/jadwal");
  revalidatePath("/dashboard/mahasiswa/kalender");
}

export function revalidateOrtuData(): void {
  revalidatePath("/dashboard/ortu", "layout");
  revalidatePath("/dashboard/ortu/tugas");
  revalidatePath("/dashboard/ortu/keuangan");
  revalidatePath("/dashboard/ortu/nilai");
  revalidatePath("/dashboard/ortu/absensi");
  revalidatePath("/dashboard/ortu/perilaku");
  revalidatePath("/dashboard/ortu/jadwal");
  revalidatePath("/dashboard/ortu/kalender");
}

export function revalidateDosenData(): void {
  revalidatePath("/dashboard/dosen", "layout");
  revalidatePath("/dashboard/dosen/tugas");
  revalidatePath("/dashboard/dosen/nilai");
  revalidatePath("/dashboard/dosen/perilaku");
  revalidatePath("/dashboard/dosen/absensi");
  revalidatePath("/dashboard/dosen/kelas");
  revalidatePath("/dashboard/dosen/mahasiswa");
  revalidatePath("/dashboard/dosen/jadwal");
  revalidatePath("/dashboard/dosen/kalender");
}

export function revalidateAdminData(): void {
  revalidatePath("/dashboard/admin", "layout");
  revalidatePath("/dashboard/admin/keuangan");
  revalidatePath("/dashboard/admin/pembiayaan");
  revalidatePath("/dashboard/admin/nilai");
  revalidatePath("/dashboard/admin/akademik");
  revalidatePath("/dashboard/admin/pengguna");
  revalidatePath("/dashboard/admin/tautan");
  revalidatePath("/dashboard/admin/kalender");
  revalidatePath("/dashboard/admin/aktivitas");
  revalidatePath("/dashboard/admin/audit");
}
