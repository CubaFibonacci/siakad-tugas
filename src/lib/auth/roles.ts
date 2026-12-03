export const APP_ROLES = ["ADMIN", "DOSEN", "MAHASISWA", "ORTU"] as const;

export type AppRole = (typeof APP_ROLES)[number];

export function isAppRole(value: unknown): value is AppRole {
  return (
    typeof value === "string" &&
    (APP_ROLES as readonly string[]).includes(value)
  );
}

export const ROLE_LABELS: Record<AppRole, string> = {
  ADMIN: "Admin",
  DOSEN: "Dosen",
  MAHASISWA: "Mahasiswa",
  ORTU: "Orang Tua",
};

export const ROLE_HOME: Record<AppRole, string> = {
  ADMIN: "/dashboard/admin",
  DOSEN: "/dashboard/dosen",
  MAHASISWA: "/dashboard/mahasiswa",
  ORTU: "/dashboard/ortu",
};
