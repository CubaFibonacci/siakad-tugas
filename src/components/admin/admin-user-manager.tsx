"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Table, TableEmpty, Td, Th } from "@/components/ui/table";
import { apiFetch } from "@/lib/client/api";
import { ROLE_LABELS, type AppRole } from "@/lib/auth/roles";
import type { AdminUserRow } from "@/lib/dto";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const ROLES: AppRole[] = ["ADMIN", "DOSEN", "MAHASISWA", "ORTU"];

const ROLE_BADGE: Record<AppRole, "purple" | "lime" | "white" | "outline"> = {
  ADMIN: "purple",
  DOSEN: "lime",
  MAHASISWA: "white",
  ORTU: "outline",
};

type FormMode = "create" | "edit" | null;

type UserFormState = {
  email: string;
  password: string;
  role: AppRole;
  isActive: boolean;
  nama: string;
  nidn: string;
  nim: string;
  nik: string;
  prodi: string;
  semester: string;
  noHp: string;
};

function emptyForm(role: AppRole = "MAHASISWA"): UserFormState {
  return {
    email: "",
    password: "",
    role,
    isActive: true,
    nama: "",
    nidn: "",
    nim: "",
    nik: "",
    prodi: "",
    semester: "1",
    noHp: "",
  };
}

function formFromUser(user: AdminUserRow): UserFormState {
  return {
    email: user.email,
    password: "",
    role: user.role,
    isActive: user.isActive,
    nama: user.student?.nama ?? user.lecturer?.nama ?? user.parent?.nama ?? "",
    nidn: user.lecturer?.nidn ?? "",
    nim: user.student?.nim ?? "",
    nik: user.student?.nik ?? "",
    prodi: user.student?.prodi ?? "",
    semester: user.student ? String(user.student.semester) : "1",
    noHp: user.parent?.noHp ?? "",
  };
}

function displayName(user: AdminUserRow): string {
  return (
    user.student?.nama ??
    user.lecturer?.nama ??
    user.parent?.nama ??
    "Akun Admin"
  );
}

function roleDetail(user: AdminUserRow): string {
  if (user.student) {
    return `${user.student.nim} · ${user.student.prodi} · Smt ${user.student.semester}`;
  }
  if (user.lecturer) {
    return `NIDN ${user.lecturer.nidn}`;
  }
  if (user.parent) {
    return `${user.parent.noHp} · ${user.parent.childCount} anak tertaut`;
  }
  return "Tanpa profil tambahan";
}

export function AdminUserManager({ users }: { users: AdminUserRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | AppRole>("ALL");
  const [mode, setMode] = useState<FormMode>(null);
  const [editing, setEditing] = useState<AdminUserRow | null>(null);
  const [form, setForm] = useState<UserFormState>(emptyForm());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return users.filter((user) => {
      if (roleFilter !== "ALL" && user.role !== roleFilter) {
        return false;
      }
      if (!needle) {
        return true;
      }

      const haystack = [
        user.email,
        user.student?.nama,
        user.student?.nim,
        user.student?.nik,
        user.lecturer?.nama,
        user.lecturer?.nidn,
        user.parent?.nama,
        user.parent?.noHp,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(needle);
    });
  }, [users, query, roleFilter]);

  const activeCount = users.filter((user) => user.isActive).length;

  function update<K extends keyof UserFormState>(
    key: K,
    value: UserFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openCreate() {
    setMode("create");
    setEditing(null);
    setForm(emptyForm());
    setError(null);
    setSuccess(null);
  }

  function openEdit(user: AdminUserRow) {
    setMode("edit");
    setEditing(user);
    setForm(formFromUser(user));
    setError(null);
    setSuccess(null);
  }

  function closeForm() {
    setMode(null);
    setEditing(null);
    setError(null);
  }

  function buildCreateBody(): Record<string, unknown> {
    const base = {
      email: form.email.trim(),
      password: form.password,
      role: form.role,
    };

    switch (form.role) {
      case "DOSEN":
        return {
          ...base,
          nidn: form.nidn.trim(),
          nama: form.nama.trim(),
        };
      case "MAHASISWA":
        return {
          ...base,
          nim: form.nim.trim(),
          nik: form.nik.trim(),
          nama: form.nama.trim(),
          prodi: form.prodi.trim(),
          semester: Number(form.semester),
        };
      case "ORTU":
        return {
          ...base,
          nama: form.nama.trim(),
          noHp: form.noHp.trim(),
        };
      case "ADMIN":
        return base;
    }
  }

  function buildUpdateBody(): Record<string, unknown> {
    const body: Record<string, unknown> = {
      email: form.email.trim(),
      isActive: form.isActive,
    };

    if (form.password.trim()) {
      body.password = form.password;
    }

    if (form.role === "DOSEN") {
      if (form.nama.trim()) body.nama = form.nama.trim();
      if (form.nidn.trim()) body.nidn = form.nidn.trim();
    }

    if (form.role === "MAHASISWA") {
      if (form.nama.trim()) body.nama = form.nama.trim();
      if (form.nim.trim()) body.nim = form.nim.trim();
      if (form.nik.trim()) body.nik = form.nik.trim();
      if (form.prodi.trim()) body.prodi = form.prodi.trim();
      if (form.semester.trim()) body.semester = Number(form.semester);
    }

    if (form.role === "ORTU") {
      if (form.nama.trim()) body.nama = form.nama.trim();
      if (form.noHp.trim()) body.noHp = form.noHp.trim();
    }

    return body;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    const result = await apiFetch<{ id: string }>(
      mode === "edit" && editing
        ? `/api/admin/users/${editing.id}`
        : "/api/admin/users",
      {
        method: mode === "edit" ? "PATCH" : "POST",
        body: JSON.stringify(
          mode === "edit" ? buildUpdateBody() : buildCreateBody(),
        ),
      },
    );

    if (!result.ok) {
      setError(result.error);
      setIsSubmitting(false);
      return;
    }

    setSuccess(
      mode === "edit"
        ? "Perubahan pengguna disimpan."
        : "Pengguna baru berhasil dibuat.",
    );
    setMode(null);
    setEditing(null);
    setIsSubmitting(false);
    router.refresh();
  }

  async function toggleActive(user: AdminUserRow) {
    setError(null);
    setSuccess(null);
    setBusyId(user.id);

    const result = await apiFetch<{ id: string }>(
      `/api/admin/users/${user.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({ isActive: !user.isActive }),
      },
    );

    setBusyId(null);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess(
      user.isActive
        ? `Akun ${user.email} dinonaktifkan.`
        : `Akun ${user.email} diaktifkan kembali.`,
    );
    router.refresh();
  }

  async function removeUser(user: AdminUserRow) {
    if (
      !window.confirm(
        `Hapus akun ${user.email}? Tindakan ini tidak dapat dibatalkan.`,
      )
    ) {
      return;
    }

    setError(null);
    setSuccess(null);
    setBusyId(user.id);

    const result = await apiFetch<{ id: string; deleted: boolean }>(
      `/api/admin/users/${user.id}`,
      { method: "DELETE" },
    );

    setBusyId(null);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess(`Akun ${user.email} dihapus.`);
    router.refresh();
  }

  const showProfileFields = form.role !== "ADMIN";

  return (
    <div className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Daftar pengguna</CardTitle>
              <CardDescription>
                {users.length} akun · {activeCount} aktif. Password tidak pernah
                ditampilkan.
              </CardDescription>
            </div>
            <Button type="button" onClick={openCreate} className="shrink-0">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah pengguna
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_180px]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari email, nama, NIM, NIK, NIDN…"
                className="pl-9"
                aria-label="Cari pengguna"
              />
            </div>
            <Select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value as "ALL" | AppRole)
              }
              aria-label="Filter role"
            >
              <option value="ALL">Semua role</option>
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </Select>
          </div>

          <Table aria-label="Daftar pengguna SIAKAD">
            <thead>
              <tr>
                <Th>Pengguna</Th>
                <Th>Role</Th>
                <Th>Detail</Th>
                <Th>Status</Th>
                <Th className="text-right">Aksi</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <TableEmpty colSpan={5}>
                  Tidak ada pengguna yang cocok dengan filter.
                </TableEmpty>
              ) : (
                filtered.map((user) => (
                  <tr key={user.id} className="hover:bg-cream/60">
                    <Td>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-brand font-display text-xs shadow-brutal-sm">
                          {displayName(user).charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">
                            {displayName(user)}
                          </p>
                          <p className="truncate font-mono text-[11px] text-ink/50">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <Badge variant={ROLE_BADGE[user.role]}>
                        {ROLE_LABELS[user.role]}
                      </Badge>
                    </Td>
                    <Td>
                      <p className="max-w-[220px] text-xs leading-5 text-ink/60">
                        {roleDetail(user)}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-ink/35">
                        Dibuat {formatDate(user.createdAt)}
                      </p>
                    </Td>
                    <Td>
                      <Badge variant={user.isActive ? "lime" : "danger"}>
                        {user.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(user)}
                          aria-label={`Edit ${user.email}`}
                          title="Edit pengguna"
                          className={buttonStyles({
                            variant: "outline",
                            size: "icon",
                            className: "h-8 w-8 rounded-lg",
                          })}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActive(user)}
                          disabled={busyId === user.id}
                          aria-label={
                            user.isActive
                              ? `Nonaktifkan ${user.email}`
                              : `Aktifkan ${user.email}`
                          }
                          title={user.isActive ? "Nonaktifkan" : "Aktifkan"}
                          className={buttonStyles({
                            variant: user.isActive ? "outline" : "secondary",
                            size: "icon",
                            className: "h-8 w-8 rounded-lg",
                          })}
                        >
                          {busyId === user.id ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : user.isActive ? (
                            <UserX
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <UserCheck
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeUser(user)}
                          disabled={busyId === user.id}
                          aria-label={`Hapus ${user.email}`}
                          title="Hapus pengguna"
                          className={buttonStyles({
                            variant: "danger",
                            size: "icon",
                            className: "h-8 w-8 rounded-lg",
                          })}
                        >
                          <Trash2
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardContent>
      </Card>

      {mode ? (
        <Card className="scroll-mt-24" id="form-pengguna">
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle>
                  {mode === "edit" ? "Edit pengguna" : "Tambah pengguna"}
                </CardTitle>
                <CardDescription>
                  {mode === "edit"
                    ? "Role tidak dapat diubah. Kosongkan password jika tidak ingin mereset."
                    : "Akun langsung aktif dan dapat login dengan password yang diisi."}
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={closeForm}
                aria-label="Tutup formulir"
                className={buttonStyles({
                  variant: "outline",
                  size: "icon",
                  className: "h-8 w-8 shrink-0 rounded-lg",
                })}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="user-email">Email</Label>
                  <Input
                    id="user-email"
                    type="email"
                    autoComplete="off"
                    value={form.email}
                    onChange={(event) => update("email", event.target.value)}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="user-password">
                    {mode === "edit" ? "Password baru (opsional)" : "Password"}
                  </Label>
                  <Input
                    id="user-password"
                    type="password"
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(event) => update("password", event.target.value)}
                    required={mode === "create"}
                    minLength={8}
                    placeholder={
                      mode === "edit" ? "Kosongkan jika tetap" : "Minimal 8 karakter"
                    }
                  />
                </div>

                <div>
                  <Label htmlFor="user-role">Role</Label>
                  <Select
                    id="user-role"
                    value={form.role}
                    onChange={(event) =>
                      update("role", event.target.value as AppRole)
                    }
                    disabled={mode === "edit"}
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </option>
                    ))}
                  </Select>
                </div>

                {mode === "edit" ? (
                  <div className="flex items-end">
                    <label className="flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl border-2 border-ink bg-cream px-3.5 text-sm font-bold shadow-brutal-sm">
                      <input
                        type="checkbox"
                        checked={form.isActive}
                        onChange={(event) =>
                          update("isActive", event.target.checked)
                        }
                        className="h-4 w-4 accent-[#7c3aed]"
                      />
                      Akun aktif
                    </label>
                  </div>
                ) : null}
              </div>

              {showProfileFields ? (
                <div className="rounded-2xl border-2 border-dashed border-ink/20 bg-cream/60 p-4">
                  <p className="mb-3 flex items-center gap-2 text-[10px] font-bold tracking-[0.16em] text-ink/45 uppercase">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Profil {ROLE_LABELS[form.role]}
                  </p>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="user-nama">Nama lengkap</Label>
                      <Input
                        id="user-nama"
                        value={form.nama}
                        onChange={(event) =>
                          update("nama", event.target.value)
                        }
                        required={mode === "create"}
                      />
                    </div>

                    {form.role === "DOSEN" ? (
                      <div>
                        <Label htmlFor="user-nidn">NIDN</Label>
                        <Input
                          id="user-nidn"
                          value={form.nidn}
                          onChange={(event) =>
                            update("nidn", event.target.value)
                          }
                          inputMode="numeric"
                          required={mode === "create"}
                        />
                      </div>
                    ) : null}

                    {form.role === "MAHASISWA" ? (
                      <>
                        <div>
                          <Label htmlFor="user-nim">NIM</Label>
                          <Input
                            id="user-nim"
                            value={form.nim}
                            onChange={(event) =>
                              update("nim", event.target.value)
                            }
                            inputMode="numeric"
                            required={mode === "create"}
                          />
                        </div>
                        <div>
                          <Label htmlFor="user-nik">NIK</Label>
                          <Input
                            id="user-nik"
                            value={form.nik}
                            onChange={(event) =>
                              update("nik", event.target.value)
                            }
                            inputMode="numeric"
                            required={mode === "create"}
                          />
                        </div>
                        <div>
                          <Label htmlFor="user-prodi">Program studi</Label>
                          <Input
                            id="user-prodi"
                            value={form.prodi}
                            onChange={(event) =>
                              update("prodi", event.target.value)
                            }
                            required={mode === "create"}
                          />
                        </div>
                        <div>
                          <Label htmlFor="user-semester">Semester</Label>
                          <Input
                            id="user-semester"
                            type="number"
                            min={1}
                            max={14}
                            value={form.semester}
                            onChange={(event) =>
                              update("semester", event.target.value)
                            }
                            required={mode === "create"}
                          />
                        </div>
                      </>
                    ) : null}

                    {form.role === "ORTU" ? (
                      <div>
                        <Label htmlFor="user-hp">Nomor HP</Label>
                        <Input
                          id="user-hp"
                          type="tel"
                          value={form.noHp}
                          onChange={(event) =>
                            update("noHp", event.target.value)
                          }
                          required={mode === "create"}
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className={cn("sm:min-w-44")}
                >
                  {isSubmitting ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  )}
                  {mode === "edit" ? "Simpan perubahan" : "Buat pengguna"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeForm}
                  disabled={isSubmitting}
                >
                  Batal
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
