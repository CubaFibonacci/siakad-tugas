/**
 * Daftar aksi audit yang dikenal aplikasi.
 * Disimpan sebagai string di database agar penambahan aksi baru tidak
 * memerlukan migrasi enum PostgreSQL.
 */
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
