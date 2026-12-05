import type { AppRole } from "@/lib/auth/roles";

export type BehaviorCategoryValue = "POSITIF" | "PELANGGARAN" | "CATATAN";

export type StudentOption = {
  id: string;
  nim: string;
  nama: string;
  prodi: string;
  semester: number;
};

export type LecturerIdentifierTypeValue = "NIDN" | "NIDK";

export type AdminStudentProfile = StudentOption & {
  nik: string;
  gradeCount: number;
  behaviorCount: number;
  parents: {
    id: string;
    nama: string;
    noHp: string;
  }[];
};

export type AdminLecturerProfile = {
  id: string;
  identifierType: LecturerIdentifierTypeValue | null;
  identifierNumber: string | null;
  /** Alias kompatibilitas untuk konsumen lama yang masih membaca `nidn`. */
  nidn: string | null;
  nama: string;
  gradeCount: number;
  behaviorCount: number;
};

export type AdminParentProfile = {
  id: string;
  nama: string;
  noHp: string;
  childCount: number;
  children: {
    id: string;
    nim: string;
    nama: string;
  }[];
};

export type AdminUserRow = {
  id: string;
  email: string;
  role: AppRole;
  isActive: boolean;
  createdAt: string;
  student: AdminStudentProfile | null;
  lecturer: AdminLecturerProfile | null;
  parent: AdminParentProfile | null;
};

export type ParentOption = {
  id: string;
  nama: string;
  email: string;
  noHp: string;
  children: {
    studentId: string;
    nim: string;
    nama: string;
  }[];
};

export type ParentLinkData = {
  parents: ParentOption[];
  students: StudentOption[];
};

export type GradeRow = {
  id: string;
  studentId: string;
  studentNim: string;
  studentNama: string;
  lecturerId: string;
  mataKuliah: string;
  nilaiAngka: number;
  nilaiHuruf: string;
  semester: number;
  lecturerNama: string;
  updatedAt: string;
};

export type LecturerOption = {
  id: string;
  nama: string;
  identifierType: LecturerIdentifierTypeValue | null;
  identifierNumber: string | null;
};

export type BehaviorRow = {
  id: string;
  studentId: string;
  studentNim: string;
  studentNama: string;
  tanggal: string;
  kategori: BehaviorCategoryValue;
  deskripsi: string;
  lecturerNama: string;
  createdAt: string;
};

export type DosenStudentRow = StudentOption & {
  gradeCount: number;
  behaviorCount: number;
  averageScore: number | null;
};

export type AdminStudentRow = StudentOption & {
  nik: string;
  gradeCount: number;
  behaviorCount: number;
  averageScore: number | null;
  parents: {
    id: string;
    nama: string;
  }[];
};

export type ChildOption = StudentOption;

export type AuditLogRow = {
  id: string;
  actorEmail: string | null;
  actorRole: AppRole | null;
  action: string;
  actionLabel: string;
  entityType: string;
  entityId: string | null;
  metadataText: string | null;
  ipHash: string | null;
  createdAt: string;
};

export type AuditOverview = {
  totalEvents: number;
  failedLogins24h: number;
  mutations24h: number;
  activeSessions: number;
};

export type InvoiceStatusValue = "UNPAID" | "PARTIAL" | "PAID";

export type PaymentMethodValue =
  | "CASH"
  | "TRANSFER"
  | "VIRTUAL_ACCOUNT"
  | "OTHER";

export type FinanceInvoiceRow = {
  id: string;
  studentId: string;
  studentNim: string;
  studentNama: string;
  jenis: string;
  periode: string;
  jumlah: number;
  jatuhTempo: string;
  status: InvoiceStatusValue;
  jumlahDibayar: number;
  catatan: string | null;
  paymentCount: number;
  createdAt: string;
  updatedAt: string;
};

export type AcademicEventTypeValue = "KRS" | "UTS" | "UAS" | "LIBUR" | "EVENT";

export type AcademicEventRow = {
  id: string;
  judul: string;
  deskripsi: string | null;
  tipe: AcademicEventTypeValue;
  mulai: string;
  selesai: string | null;
  lokasi: string | null;
  createdAt: string;
  updatedAt: string;
};
