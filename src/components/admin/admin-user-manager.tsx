"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Pencil,
  Plus,
  Save,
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
import {
  RelationPicker,
  type RelationOption,
} from "@/components/ui/relation-picker";
import { Select } from "@/components/ui/select";
import { Table, TableEmpty, Td, Th } from "@/components/ui/table";
import { apiFetch } from "@/lib/client/api";
import { ROLE_LABELS, type AppRole } from "@/lib/auth/roles";
import type {
  AdminUserRow,
  LecturerEmploymentStatusValue,
  ParentOption,
  StudentFundingTypeValue,
  StudentOption,
} from "@/lib/dto";
import { formatDate } from "@/lib/format";
import { formatPhoneDisplay, isValidPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";

const ROLES: AppRole[] = ["ADMIN", "DOSEN", "MAHASISWA", "ORTU"];

const ROLE_BADGE: Record<AppRole, "purple" | "lime" | "white" | "outline"> = {
  ADMIN: "purple",
  DOSEN: "lime",
  MAHASISWA: "white",
  ORTU: "outline",
};

const ROLE_PLURAL: Record<AppRole, string> = {
  ADMIN: "admin",
  DOSEN: "dosen",
  MAHASISWA: "mahasiswa",
  ORTU: "orang tua",
};

const EMPLOYMENT_LABELS: Record<LecturerEmploymentStatusValue, string> = {
  TETAP: "Dosen tetap",
  KONTRAK: "Dosen kontrak",
};

const FUNDING_LABELS: Record<StudentFundingTypeValue, string> = {
  BEASISWA: "Beasiswa",
  MANDIRI: "Mandiri",
};

type FormMode = "create" | "edit" | null;
type IdentifierChoice = "" | "NIDN" | "NIDK";

type UserFormState = {
  email: string;
  password: string;
  role: AppRole;
  isActive: boolean;
  nama: string;
  identifierType: IdentifierChoice;
  identifierNumber: string;
  employmentStatus: LecturerEmploymentStatusValue;
  nim: string;
  nik: string;
  prodi: string;
  semester: string;
  fundingType: StudentFundingTypeValue;
  phone: string;
  parentIds: string[];
  studentIds: string[];
};

function emptyForm(role: AppRole = "MAHASISWA"): UserFormState {
  return {
    email: "",
    password: "",
    role,
    isActive: true,
    nama: "",
    identifierType: "",
    identifierNumber: "",
    employmentStatus: "TETAP",
    nim: "",
    nik: "",
    prodi: "",
    semester: "1",
    fundingType: "MANDIRI",
    phone: "",
    parentIds: [],
    studentIds: [],
  };
}

function formFromUser(user: AdminUserRow): UserFormState {
  const identifierNumber = user.lecturer?.identifierNumber ?? "";

  return {
    email: user.email,
    password: "",
    role: user.role,
    isActive: user.isActive,
    nama: user.student?.nama ?? user.lecturer?.nama ?? user.parent?.nama ?? "",
    identifierType:
      user.lecturer?.identifierType ?? (identifierNumber ? "NIDN" : ""),
    identifierNumber,
    employmentStatus: user.lecturer?.employmentStatus ?? "TETAP",
    nim: user.student?.nim ?? "",
    nik: user.student?.nik ?? "",
    prodi: user.student?.prodi ?? "",
    semester: user.student ? String(user.student.semester) : "1",
    fundingType: user.student?.fundingType ?? "MANDIRI",
    phone: user.phone ?? user.parent?.noHp ?? "",
    parentIds: user.student?.parents.map((parent) => parent.id) ?? [],
    studentIds: user.parent?.children.map((child) => child.id) ?? [],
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
    return `${user.student.nim} · ${user.student.prodi} · Smt ${user.student.semester} · ${FUNDING_LABELS[user.student.fundingType]}`;
  }
  if (user.lecturer) {
    return `${EMPLOYMENT_LABELS[user.lecturer.employmentStatus]} · ${user.lecturer.gradeCount} nilai · ${user.lecturer.behaviorCount} catatan perilaku`;
  }
  if (user.parent) {
    return `${user.parent.childCount} anak tertaut`;
  }
  return "Tanpa profil tambahan";
}

function phoneLabel(user: AdminUserRow): string | null {
  if (user.role === "ADMIN") {
    return null;
  }

  return user.phone
    ? formatPhoneDisplay(user.phone)
    : "Nomor HP belum diisi";
}

function identifierLabel(user: AdminUserRow): string | null {
  if (!user.lecturer?.identifierNumber) {
    return null;
  }

  return `${user.lecturer.identifierType ?? "NIDN"} ${user.lecturer.identifierNumber}`;
}

export function AdminUserManager({
  users,
  parentOptions = [],
  studentOptions = [],
  currentUserId,
  lockedRole,
}: {
  users: AdminUserRow[];
  parentOptions?: ParentOption[];
  studentOptions?: StudentOption[];
  currentUserId: string;
  lockedRole?: AppRole;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | AppRole>("ALL");
  const [mode, setMode] = useState<FormMode>(null);
  const [editing, setEditing] = useState<AdminUserRow | null>(null);
  const [form, setForm] = useState<UserFormState>(() => emptyForm());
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
        user.phone,
        user.student?.nama,
        user.student?.nim,
        user.student?.nik,
        user.student?.prodi,
        user.lecturer?.nama,
        user.lecturer?.identifierType,
        user.lecturer?.identifierNumber,
        user.parent?.nama,
        user.parent?.noHp,
        ...(user.student?.parents.map((parent) => parent.nama) ?? []),
        ...(user.parent?.children.map(
          (child) => `${child.nama} ${child.nim}`,
        ) ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(needle);
    });
  }, [users, query, roleFilter]);

  const activeCount = users.filter((user) => user.isActive).length;
  const roleChanged =
    mode === "edit" && editing !== null && form.role !== editing.role;
  const isSelf = editing?.id === currentUserId;
  const showProfileFields = form.role !== "ADMIN";
  const listRoleLabel = lockedRole ? ROLE_PLURAL[lockedRole] : "pengguna";

  const parentPickerOptions: RelationOption[] = useMemo(
    () =>
      parentOptions.map((parent) => ({
        id: parent.id,
        label: parent.nama,
        description: `${parent.email} · ${formatPhoneDisplay(parent.noHp)}${
          parent.children.length > 0
            ? ` · ${parent.children.length} anak`
            : ""
        }`,
      })),
    [parentOptions],
  );

  const studentPickerOptions: RelationOption[] = useMemo(
    () =>
      studentOptions.map((student) => ({
        id: student.id,
        label: student.nama,
        description: `${student.nim} · ${student.prodi} · Smt ${student.semester}`,
      })),
    [studentOptions],
  );

  useEffect(() => {
    if (!mode) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById("form-pengguna")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      (
        document.getElementById("user-email") as HTMLInputElement | null
      )?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [mode, editing?.id]);

  function update<K extends keyof UserFormState>(
    key: K,
    value: UserFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateIdentifierType(value: IdentifierChoice) {
    setForm((current) => ({
      ...current,
      identifierType: value,
      identifierNumber: value === "" ? "" : current.identifierNumber,
    }));
  }

  function openCreate() {
    setMode("create");
    setEditing(null);
    setForm(emptyForm(lockedRole ?? "MAHASISWA"));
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

  function validateForm(): string | null {
    if (form.role !== "ADMIN" && !isValidPhone(form.phone)) {
      return "Nomor HP tidak valid. Contoh: 0812-3456-7890 atau 6281234567890.";
    }

    if (form.role === "DOSEN" && form.identifierType !== "") {
      const identifierNumber = form.identifierNumber.trim();

      if (!identifierNumber) {
        return `Nomor ${form.identifierType} wajib diisi atau pilih "Tidak ada".`;
      }
      if (!/^\d{8,20}$/.test(identifierNumber)) {
        return `Nomor ${form.identifierType} harus 8–20 digit angka.`;
      }
    }

    return null;
  }

  function buildCreateBody(): Record<string, unknown> {
    const base = {
      email: form.email.trim(),
      password: form.password,
      role: form.role,
    };

    switch (form.role) {
      case "DOSEN": {
        const identifierNumber = form.identifierNumber.trim();
        const identifierType = form.identifierType || "NIDN";

        return {
          ...base,
          nama: form.nama.trim(),
          phone: form.phone.trim(),
          employmentStatus: form.employmentStatus,
          ...(identifierNumber
            ? { identifierType, identifierNumber }
            : {}),
        };
      }
      case "MAHASISWA":
        return {
          ...base,
          nim: form.nim.trim(),
          nik: form.nik.trim(),
          nama: form.nama.trim(),
          phone: form.phone.trim(),
          prodi: form.prodi.trim(),
          semester: Number(form.semester),
          fundingType: form.fundingType,
          parentIds: form.parentIds,
        };
      case "ORTU":
        return {
          ...base,
          nama: form.nama.trim(),
          phone: form.phone.trim(),
          studentIds: form.studentIds,
        };
      case "ADMIN":
        return base;
    }
  }

  function buildUpdateBody(): Record<string, unknown> {
    if (!editing) {
      return {};
    }

    const body: Record<string, unknown> = {};
    const email = form.email.trim().toLowerCase();

    if (email !== editing.email.toLowerCase()) {
      body.email = email;
    }
    if (form.isActive !== editing.isActive) {
      body.isActive = form.isActive;
    }
    if (form.password.trim()) {
      body.password = form.password;
    }
    if (roleChanged) {
      body.role = form.role;
      body.confirmRoleChange = true;
    }

    switch (form.role) {
      case "DOSEN": {
        body.nama = form.nama.trim();
        body.phone = form.phone.trim();
        body.employmentStatus = form.employmentStatus;
        const identifierNumber = form.identifierNumber.trim();

        if (form.identifierType !== "" && identifierNumber) {
          body.identifierType = form.identifierType;
          body.identifierNumber = identifierNumber;
        } else if (!roleChanged) {
          body.identifierType = null;
          body.identifierNumber = null;
        }
        break;
      }
      case "MAHASISWA":
        body.nama = form.nama.trim();
        body.phone = form.phone.trim();
        body.nim = form.nim.trim();
        body.nik = form.nik.trim();
        body.prodi = form.prodi.trim();
        body.semester = Number(form.semester);
        body.fundingType = form.fundingType;
        body.parentIds = form.parentIds;
        break;
      case "ORTU":
        body.nama = form.nama.trim();
        body.phone = form.phone.trim();
        body.studentIds = form.studentIds;
        break;
      case "ADMIN":
        break;
    }

    return body;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const validationMessage = validateForm();
    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    if (mode === "edit" && editing) {
      if (roleChanged) {
        if (isSelf) {
          setError("Tidak dapat mengubah role akun sendiri.");
          return;
        }

        const confirmed = window.confirm(
          `Ubah role ${displayName(editing)} dari ${ROLE_LABELS[editing.role]} menjadi ${ROLE_LABELS[form.role]}?\n\nProfil ${ROLE_LABELS[editing.role]} lama akan dihapus dan profil ${ROLE_LABELS[form.role]} baru dibuat. Semua sesi aktif pengguna ini akan dicabut. Tindakan ini hanya berhasil jika profil lama belum memiliki data akademik atau relasi.`,
        );

        if (!confirmed) {
          return;
        }
      }

      const updateBody = buildUpdateBody();
      if (Object.keys(updateBody).length === 0) {
        setError("Tidak ada perubahan untuk disimpan.");
        return;
      }

      setIsSubmitting(true);
      const result = await apiFetch<{ id: string }>(
        `/api/admin/users/${editing.id}`,
        {
          method: "PATCH",
          body: JSON.stringify(updateBody),
        },
      );

      setIsSubmitting(false);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setSuccess(
        roleChanged
          ? `Role ${displayName(editing)} diubah menjadi ${ROLE_LABELS[form.role]}. Profil lama diganti dan sesi dicabut.`
          : "Perubahan pengguna disimpan.",
      );
      setMode(null);
      setEditing(null);
      router.refresh();
      return;
    }

    setIsSubmitting(true);
    const result = await apiFetch<{ id: string }>("/api/admin/users", {
      method: "POST",
      body: JSON.stringify(buildCreateBody()),
    });

    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSuccess("Pengguna baru berhasil dibuat.");
    setMode(null);
    setEditing(null);
    router.refresh();
  }

  async function toggleActive(user: AdminUserRow) {
    if (user.id === currentUserId) {
      setError("Tidak dapat menonaktifkan akun sendiri.");
      return;
    }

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
    if (user.id === currentUserId) {
      setError("Tidak dapat menghapus akun sendiri.");
      return;
    }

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

    if (editing?.id === user.id) {
      setMode(null);
      setEditing(null);
    }

    setSuccess(`Akun ${user.email} dihapus.`);
    router.refresh();
  }

  function renderRelation(user: AdminUserRow) {
    if (user.student) {
      if (user.student.parents.length === 0) {
        return (
          <span className="text-[11px] font-medium text-ink/40">
            Belum tertaut
          </span>
        );
      }

      return (
        <div className="flex max-w-56 flex-wrap gap-1">
          {user.student.parents.slice(0, 2).map((parent) => (
            <Badge
              key={parent.id}
              variant="lime"
              className="normal-case tracking-normal"
            >
              {parent.nama}
            </Badge>
          ))}
          {user.student.parents.length > 2 ? (
            <Badge variant="outline">
              +{user.student.parents.length - 2}
            </Badge>
          ) : null}
        </div>
      );
    }

    if (user.parent) {
      if (user.parent.children.length === 0) {
        return (
          <span className="text-[11px] font-medium text-ink/40">
            Belum tertaut
          </span>
        );
      }

      return (
        <div className="flex max-w-56 flex-wrap gap-1">
          {user.parent.children.slice(0, 2).map((child) => (
            <Badge
              key={child.id}
              variant="white"
              className="normal-case tracking-normal"
            >
              {child.nama} · {child.nim}
            </Badge>
          ))}
          {user.parent.children.length > 2 ? (
            <Badge variant="outline">
              +{user.parent.children.length - 2}
            </Badge>
          ) : null}
        </div>
      );
    }

    if (user.lecturer) {
      const identifier = identifierLabel(user);

      return identifier ? (
        <Badge variant="white" className="font-mono normal-case">
          {identifier}
        </Badge>
      ) : (
        <span className="text-[11px] font-medium text-ink/40">
          Identitas belum diisi
        </span>
      );
    }

    return <span className="text-xs text-ink/35">—</span>;
  }

  return (
    <div className="space-y-5">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Daftar {listRoleLabel}</CardTitle>
              <CardDescription>
                {users.length} akun · {activeCount} aktif. Password tidak pernah
                ditampilkan.
              </CardDescription>
            </div>
            <Button type="button" onClick={openCreate} className="shrink-0">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah {lockedRole ? listRoleLabel : "pengguna"}
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          <div
            className={cn(
              "mb-4 grid gap-3",
              !lockedRole && "sm:grid-cols-[1fr_180px]",
            )}
          >
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={
                  lockedRole === "MAHASISWA"
                    ? "Cari nama, NIM, NIK, prodi, nomor HP, orang tua…"
                    : lockedRole === "DOSEN"
                      ? "Cari nama, NIDN, NIDK, atau nomor HP…"
                      : lockedRole === "ORTU"
                        ? "Cari nama, nomor HP, atau anak…"
                        : "Cari email, nomor HP, nama, NIM, NIK, NIDN/NIDK…"
                }
                className="pl-9"
                aria-label="Cari pengguna"
              />
            </div>
            {!lockedRole ? (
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
            ) : null}
          </div>

          <Table aria-label={`Daftar ${listRoleLabel} SIAKAD`}>
            <thead>
              <tr>
                <Th>Pengguna</Th>
                <Th>Role</Th>
                <Th>Detail</Th>
                <Th>Relasi</Th>
                <Th>Status</Th>
                <Th className="text-right">Aksi</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <TableEmpty colSpan={6}>
                  Tidak ada {listRoleLabel} yang cocok dengan filter.
                </TableEmpty>
              ) : (
                filtered.map((user) => {
                  const isEditing =
                    mode === "edit" && editing?.id === user.id;
                  const isCurrentUser = user.id === currentUserId;
                  const phone = phoneLabel(user);

                  return (
                    <tr
                      key={user.id}
                      data-active-edit={isEditing || undefined}
                      className={cn(
                        "hover:bg-cream/60",
                        isEditing && "bg-brand/15",
                      )}
                    >
                      <Td>
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-brand font-display text-xs shadow-brutal-sm">
                            {displayName(user).charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 truncate text-sm font-bold">
                              {displayName(user)}
                              {isCurrentUser ? (
                                <span className="font-mono text-[9px] font-bold tracking-wide text-ink/40 uppercase">
                                  Anda
                                </span>
                              ) : null}
                            </p>
                            <p className="truncate font-mono text-[11px] text-ink/50">
                              {user.email}
                            </p>
                            {phone ? (
                              <p className="truncate font-mono text-[11px] text-ink/45">
                                {phone}
                              </p>
                            ) : null}
                            {isEditing ? (
                              <p className="mt-1">
                                <Badge variant="purple">Sedang diedit</Badge>
                              </p>
                            ) : null}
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
                      <Td>{renderRelation(user)}</Td>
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
                            aria-label={
                              isEditing
                                ? `Sedang mengedit ${user.email}`
                                : `Edit ${user.email}`
                            }
                            aria-pressed={isEditing}
                            title={
                              isEditing
                                ? "Sedang diedit"
                                : "Edit pengguna"
                            }
                            className={buttonStyles({
                              variant: isEditing ? "primary" : "outline",
                              size: "icon",
                              className: "h-8 w-8 rounded-lg",
                            })}
                          >
                            <Pencil
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleActive(user)}
                            disabled={busyId === user.id || isCurrentUser}
                            aria-label={
                              user.isActive
                                ? `Nonaktifkan ${user.email}`
                                : `Aktifkan ${user.email}`
                            }
                            title={
                              isCurrentUser
                                ? "Tidak dapat mengubah status akun sendiri"
                                : user.isActive
                                  ? "Nonaktifkan"
                                  : "Aktifkan"
                            }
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
                            disabled={busyId === user.id || isCurrentUser}
                            aria-label={`Hapus ${user.email}`}
                            title={
                              isCurrentUser
                                ? "Tidak dapat menghapus akun sendiri"
                                : "Hapus pengguna"
                            }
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
                  );
                })
              )}
            </tbody>
          </Table>
        </CardContent>
      </Card>

      {mode ? (
        <Card
          id="form-pengguna"
          aria-labelledby="form-pengguna-title"
          className={cn(
            "scroll-mt-24 transition-shadow",
            mode === "edit" && "ring-2 ring-brand ring-offset-2",
          )}
        >
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle id="form-pengguna-title">
                    {mode === "edit"
                      ? `Edit ${editing ? displayName(editing) : "pengguna"}`
                      : `Tambah ${lockedRole ? listRoleLabel : "pengguna"}`}
                  </CardTitle>
                  {mode === "edit" ? (
                    <Badge variant="purple">Mode edit</Badge>
                  ) : null}
                </div>
                <CardDescription>
                  {mode === "edit"
                    ? "Kosongkan password jika tidak ingin mereset. Role dapat diubah selama profil lama belum memiliki data terkait."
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
            <form onSubmit={handleSubmit} className="space-y-4">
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
                      mode === "edit"
                        ? "Kosongkan jika tetap"
                        : "Minimal 8 karakter"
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
                    disabled={
                      mode === "edit"
                        ? isSelf
                        : Boolean(lockedRole)
                    }
                  >
                    {(mode === "create" && lockedRole
                      ? [lockedRole]
                      : ROLES
                    ).map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </option>
                    ))}
                  </Select>
                  {mode === "edit" && isSelf ? (
                    <p className="mt-1.5 text-[11px] leading-4 text-ink/50">
                      Role akun sendiri tidak dapat diubah.
                    </p>
                  ) : null}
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
                        disabled={isSelf}
                        className="h-4 w-4 accent-[#7c3aed]"
                      />
                      Akun aktif
                    </label>
                  </div>
                ) : null}
              </div>

              {roleChanged && editing ? (
                <Alert variant="info">
                  Role akan diubah dari{" "}
                  <strong>{ROLE_LABELS[editing.role]}</strong> menjadi{" "}
                  <strong>{ROLE_LABELS[form.role]}</strong>. Profil lama dihapus
                  dan profil baru dibuat. Perubahan hanya berhasil jika profil
                  lama belum memiliki nilai, catatan perilaku, atau tautan
                  orang tua/anak. Sesi pengguna akan dicabut.
                </Alert>
              ) : null}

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
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="user-hp">Nomor HP</Label>
                      <Input
                        id="user-hp"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="0812-3456-7890 atau 6281234567890"
                        value={form.phone}
                        onChange={(event) =>
                          update("phone", event.target.value)
                        }
                        required
                        aria-describedby="user-hp-hint"
                      />
                      <p
                        id="user-hp-hint"
                        className="mt-1.5 text-[11px] leading-4 text-ink/50"
                      >
                        Dipakai untuk login pakai Nomor HP (Dosen, Mahasiswa,
                        atau Orang Tua). Boleh diawali 08 atau 628.
                      </p>
                    </div>

                    {form.role === "DOSEN" ? (
                      <>
                        <div>
                          <Label htmlFor="user-identifier-type">
                            Tipe identitas
                          </Label>
                          <Select
                            id="user-identifier-type"
                            value={form.identifierType}
                            onChange={(event) =>
                              updateIdentifierType(
                                event.target.value as IdentifierChoice,
                              )
                            }
                          >
                            <option value="">Tidak ada</option>
                            <option value="NIDN">NIDN</option>
                            <option value="NIDK">NIDK</option>
                          </Select>
                        </div>
                        <div className="sm:col-span-2">
                          <Label htmlFor="user-identifier-number">
                            Nomor{" "}
                            {form.identifierType || "identitas dosen"}
                          </Label>
                          <Input
                            id="user-identifier-number"
                            value={form.identifierNumber}
                            onChange={(event) =>
                              update("identifierNumber", event.target.value)
                            }
                            disabled={form.identifierType === ""}
                            required={form.identifierType !== ""}
                            inputMode="numeric"
                            pattern="[0-9]{8,20}"
                            placeholder={
                              form.identifierType === ""
                                ? "Pilih NIDN/NIDK terlebih dahulu"
                                : `Nomor ${form.identifierType} (8–20 digit)`
                            }
                          />
                          <p className="mt-1.5 text-[11px] leading-4 text-ink/50">
                            Identitas bersifat opsional. Pilih “Tidak ada” jika
                            dosen belum memiliki NIDN/NIDK.
                          </p>
                        </div>
                        <div className="sm:col-span-2">
                          <Label htmlFor="user-employment-status">
                            Status kepegawaian
                          </Label>
                          <Select
                            id="user-employment-status"
                            value={form.employmentStatus}
                            onChange={(event) =>
                              update(
                                "employmentStatus",
                                event.target
                                  .value as LecturerEmploymentStatusValue,
                              )
                            }
                          >
                            <option value="TETAP">Dosen tetap</option>
                            <option value="KONTRAK">Dosen kontrak</option>
                          </Select>
                        </div>
                      </>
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
                            pattern="[0-9]{8,20}"
                            required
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
                            pattern="[0-9]{16}"
                            required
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
                            required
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
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="user-funding-type">
                            Jalur pembiayaan
                          </Label>
                          <Select
                            id="user-funding-type"
                            value={form.fundingType}
                            onChange={(event) =>
                              update(
                                "fundingType",
                                event.target.value as StudentFundingTypeValue,
                              )
                            }
                          >
                            <option value="MANDIRI">Mandiri</option>
                            <option value="BEASISWA">Beasiswa</option>
                          </Select>
                        </div>
                        <div className="sm:col-span-2">
                          <RelationPicker
                            id="user-parents"
                            label="Orang tua / wali"
                            hint="Pilih akun orang tua yang dapat melihat data mahasiswa ini."
                            placeholder="Cari nama, email, atau no HP orang tua…"
                            options={parentPickerOptions}
                            selected={form.parentIds}
                            onChange={(next) => update("parentIds", next)}
                            emptyText="Belum ada akun orang tua. Buat akun orang tua terlebih dahulu."
                          />
                        </div>
                      </>
                    ) : null}

                    {form.role === "ORTU" ? (
                      <>
                        <div className="sm:col-span-2">
                          <RelationPicker
                            id="user-children"
                            label="Anak / mahasiswa"
                            hint="Pilih mahasiswa yang dapat dipantau akun orang tua ini."
                            placeholder="Cari nama, NIM, atau prodi mahasiswa…"
                            options={studentPickerOptions}
                            selected={form.studentIds}
                            onChange={(next) => update("studentIds", next)}
                            emptyText="Belum ada profil mahasiswa di database."
                          />
                        </div>
                      </>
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
                  ) : mode === "edit" ? (
                    <Save className="h-4 w-4" aria-hidden="true" />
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
