export const AUDIT_ACTIONS = [
  "AUTH_LOGIN_SUCCESS",
  "AUTH_LOGIN_FAILED",
  "AUTH_LOGOUT",
  "USER_CREATE",
  "USER_UPDATE",
  "USER_DELETE",
  "PARENT_LINK_CREATE",
  "PARENT_LINK_DELETE",
  "GRADE_CREATE",
  "GRADE_UPDATE",
  "GRADE_DELETE",
  "BEHAVIOR_CREATE",
  "BEHAVIOR_UPDATE",
  "BEHAVIOR_DELETE",
  "ASSIGNMENT_CREATE",
  "ASSIGNMENT_UPDATE",
  "ASSIGNMENT_DELETE",
  "ASSIGNMENT_SUBMIT",
  "ATTENDANCE_SAVE",
  "STUDENT_FUNDING_UPDATE",
  "FINANCE_INVOICE_CREATE",
  "FINANCE_INVOICE_UPDATE",
  "FINANCE_INVOICE_DELETE",
  "FINANCE_PAYMENT_CREATE",
  "ACADEMIC_EVENT_CREATE",
  "ACADEMIC_EVENT_UPDATE",
  "ACADEMIC_EVENT_DELETE",
  "COURSE_CREATE",
  "COURSE_UPDATE",
  "COURSE_DELETE",
  "CLASS_CREATE",
  "CLASS_UPDATE",
  "CLASS_DELETE",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  AUTH_LOGIN_SUCCESS: "Login berhasil",
  AUTH_LOGIN_FAILED: "Login gagal",
  AUTH_LOGOUT: "Logout",
  USER_CREATE: "Buat pengguna",
  USER_UPDATE: "Ubah pengguna",
  USER_DELETE: "Hapus pengguna",
  PARENT_LINK_CREATE: "Tautkan anak",
  PARENT_LINK_DELETE: "Hapus tautan anak",
  GRADE_CREATE: "Tambah nilai",
  GRADE_UPDATE: "Ubah nilai",
  GRADE_DELETE: "Hapus nilai",
  BEHAVIOR_CREATE: "Tambah perilaku",
  BEHAVIOR_UPDATE: "Ubah perilaku",
  BEHAVIOR_DELETE: "Hapus perilaku",
  ASSIGNMENT_CREATE: "Buat tugas",
  ASSIGNMENT_UPDATE: "Ubah tugas",
  ASSIGNMENT_DELETE: "Hapus tugas",
  ASSIGNMENT_SUBMIT: "Kumpulkan tugas",
  ATTENDANCE_SAVE: "Simpan absensi",
  STUDENT_FUNDING_UPDATE: "Ubah pembiayaan mahasiswa",
  FINANCE_INVOICE_CREATE: "Buat tagihan",
  FINANCE_INVOICE_UPDATE: "Ubah tagihan",
  FINANCE_INVOICE_DELETE: "Hapus tagihan",
  FINANCE_PAYMENT_CREATE: "Catat pembayaran",
  ACADEMIC_EVENT_CREATE: "Tambah event akademik",
  ACADEMIC_EVENT_UPDATE: "Ubah event akademik",
  ACADEMIC_EVENT_DELETE: "Hapus event akademik",
  COURSE_CREATE: "Tambah mata kuliah",
  COURSE_UPDATE: "Ubah mata kuliah",
  COURSE_DELETE: "Hapus mata kuliah",
  CLASS_CREATE: "Tambah kelas",
  CLASS_UPDATE: "Ubah kelas",
  CLASS_DELETE: "Hapus kelas",
};

export const AUDIT_ACTION_BADGE: Record<
  AuditAction,
  "purple" | "lime" | "white" | "dark" | "outline" | "danger"
> = {
  AUTH_LOGIN_SUCCESS: "lime",
  AUTH_LOGIN_FAILED: "danger",
  AUTH_LOGOUT: "outline",
  USER_CREATE: "purple",
  USER_UPDATE: "purple",
  USER_DELETE: "danger",
  PARENT_LINK_CREATE: "lime",
  PARENT_LINK_DELETE: "danger",
  GRADE_CREATE: "lime",
  GRADE_UPDATE: "white",
  GRADE_DELETE: "danger",
  BEHAVIOR_CREATE: "lime",
  BEHAVIOR_UPDATE: "white",
  BEHAVIOR_DELETE: "danger",
  ASSIGNMENT_CREATE: "purple",
  ASSIGNMENT_UPDATE: "white",
  ASSIGNMENT_DELETE: "danger",
  ASSIGNMENT_SUBMIT: "lime",
  ATTENDANCE_SAVE: "lime",
  STUDENT_FUNDING_UPDATE: "white",
  FINANCE_INVOICE_CREATE: "purple",
  FINANCE_INVOICE_UPDATE: "white",
  FINANCE_INVOICE_DELETE: "danger",
  FINANCE_PAYMENT_CREATE: "lime",
  ACADEMIC_EVENT_CREATE: "purple",
  ACADEMIC_EVENT_UPDATE: "white",
  ACADEMIC_EVENT_DELETE: "danger",
  COURSE_CREATE: "purple",
  COURSE_UPDATE: "white",
  COURSE_DELETE: "danger",
  CLASS_CREATE: "lime",
  CLASS_UPDATE: "white",
  CLASS_DELETE: "danger",
};

export function isAuditAction(value: string): value is AuditAction {
  return (AUDIT_ACTIONS as readonly string[]).includes(value);
}

export function auditActionLabel(action: string): string {
  return isAuditAction(action)
    ? AUDIT_ACTION_LABELS[action]
    : action.replaceAll("_", " ");
}

export function auditActionBadge(
  action: string,
): "purple" | "lime" | "white" | "dark" | "outline" | "danger" {
  return isAuditAction(action) ? AUDIT_ACTION_BADGE[action] : "outline";
}
