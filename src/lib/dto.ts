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
export type LecturerEmploymentStatusValue = "TETAP" | "KONTRAK";
export type StudentFundingTypeValue = "BEASISWA" | "MANDIRI";

export type AdminStudentProfile = StudentOption & {
  nik: string;
  fundingType: StudentFundingTypeValue;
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
  nidn: string | null;
  employmentStatus: LecturerEmploymentStatusValue;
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
  phone: string | null;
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
  classId: string | null;
  courseId: string | null;
  className: string | null;
  courseKode: string | null;
  mataKuliah: string;
  sks: number;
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
  employmentStatus: LecturerEmploymentStatusValue;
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
  fundingType: StudentFundingTypeValue;
  gradeCount: number;
  behaviorCount: number;
  averageScore: number | null;
  ipk: number | null;
  ips: number | null;
  totalSks: number;
  semesterSks: number;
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
  lecturerId: string | null;
  lecturerNama: string | null;
  judul: string;
  deskripsi: string | null;
  tipe: AcademicEventTypeValue;
  mulai: string;
  selesai: string | null;
  lokasi: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AttendanceStatusValue = "HADIR" | "SAKIT" | "IZIN" | "ALFA";

export type AcademicMetrics = {
  semester: number;
  ips: number | null;
  ipk: number | null;
  semesterSks: number;
  totalSks: number;
  courseCount: number;
  averageScore: number | null;
};

export type ClassScheduleRow = {
  id: string;
  classId: string;
  className: string;
  courseId: string;
  courseKode: string;
  courseNama: string;
  sks: number;
  semester: number;
  prodi: string;
  hari: number;
  mulai: string;
  selesai: string;
  ruang: string;
  lecturerNama: string;
};

export type ClassStudentRow = {
  studentId: string;
  nim: string;
  nama: string;
  prodi: string;
  semester: number;
  attendance: {
    hadir: number;
    sakit: number;
    izin: number;
    alfa: number;
    total: number;
  };
  grade: {
    id: string;
    nilaiAngka: number;
    nilaiHuruf: string;
    sks: number;
  } | null;
  progressPercent: number;
};

export type ClassRow = {
  id: string;
  nama: string;
  courseId: string;
  courseKode: string;
  courseNama: string;
  sks: number;
  semester: number;
  prodi: string;
  ruang: string | null;
  lecturerId: string;
  lecturerNama: string;
  studentCount: number;
  scheduleCount: number;
  assignmentCount: number;
  nextSchedule: ClassScheduleRow | null;
};

export type AssignmentRow = {
  id: string;
  classId: string;
  className: string;
  courseKode: string;
  courseNama: string;
  semester: number;
  judul: string;
  deskripsi: string | null;
  deadline: string;
  isLate: boolean;
  createdAt: string;
  submittedCount: number;
  totalStudents: number;
  submission: {
    submittedAt: string | null;
    nilai: number | null;
    catatan: string | null;
  } | null;
};

export type LecturerClassOption = ClassRow & {
  students: Array<{
    id: string;
    nim: string;
    nama: string;
    prodi: string;
    semester: number;
  }>;
};

export type ClassDetail = {
  classRow: ClassRow;
  students: ClassStudentRow[];
  schedules: ClassScheduleRow[];
  assignments: AssignmentRow[];
};

export type CourseCatalogRow = {
  id: string;
  kode: string;
  nama: string;
  sks: number;
  semester: number;
  prodi: string;
  classCount: number;
  studentCount: number;
  createdAt: string;
};

export type ClassCatalogSchedule = {
  id: string;
  hari: number;
  mulai: string;
  selesai: string;
  ruang: string;
};

export type ClassCatalogRow = {
  id: string;
  nama: string;
  ruang: string | null;
  courseId: string;
  courseKode: string;
  courseNama: string;
  courseSks: number;
  courseSemester: number;
  courseProdi: string;
  lecturerId: string;
  lecturerNama: string;
  lecturerIdentifierType: LecturerIdentifierTypeValue | null;
  lecturerIdentifierNumber: string | null;
  schedules: ClassCatalogSchedule[];
  studentIds: string[];
  studentCount: number;
  createdAt: string;
};

export type StudentAttendanceRow = {
  id: string;
  classId: string;
  className: string;
  courseKode: string;
  courseNama: string;
  semester: number;
  pertemuan: number | null;
  tanggal: string;
  status: AttendanceStatusValue;
  catatan: string | null;
  lecturerNama: string;
};

export type AttendanceMeetingRow = {
  pertemuan: number;
  tanggal: string | null;
};

export type LecturerAttendanceRecord = {
  studentId: string;
  pertemuan: number;
  tanggal: string;
  status: AttendanceStatusValue;
  catatan: string | null;
};

export type LecturerAttendanceData = {
  classRow: ClassRow;
  meetings: AttendanceMeetingRow[];
  students: Array<Pick<StudentOption, "id" | "nim" | "nama">>;
  records: LecturerAttendanceRecord[];
};

export type StudentPaymentRow = {
  id: string;
  jumlah: number;
  metode: PaymentMethodValue;
  referensi: string | null;
  tanggalBayar: string;
};

export type StudentInvoiceRow = FinanceInvoiceRow & {
  payments: StudentPaymentRow[];
};

export type StudentFundingRow = StudentOption & {
  fundingType: StudentFundingTypeValue;
  invoiceCount: number;
  totalTagihan: number;
  totalDibayar: number;
};

export type ImportantNotification = {
  id: string;
  tone: "danger" | "warning" | "info";
  title: string;
  description: string;
  href: string;
  meta: string | null;
};
