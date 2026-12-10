"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  Clock,
  GraduationCap,
  Layers,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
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
import type {
  ClassCatalogRow,
  CourseCatalogRow,
  LecturerOption,
  StudentOption,
} from "@/lib/dto";
import {
  DAY_LABELS,
  DAY_ORDER,
  TIME_PATTERN,
  dayLabel,
  timeToMinutes,
} from "@/lib/schedule";
import {
  MAX_SEMESTER,
  MIN_SEMESTER,
  SEMESTER_OPTIONS,
} from "@/lib/semester";
import { cn } from "@/lib/utils";

type TabKey = "courses" | "classes";

type CourseFormState = {
  kode: string;
  nama: string;
  sks: string;
  semester: string;
  prodi: string;
};

type ScheduleFormState = {
  hari: string;
  mulai: string;
  selesai: string;
  ruang: string;
};

type ClassFormState = {
  courseId: string;
  nama: string;
  lecturerId: string;
  schedules: ScheduleFormState[];
  studentIds: string[];
};

const SKS_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8];

function emptyCourseForm(prodiOptions: string[]): CourseFormState {
  return {
    kode: "",
    nama: "",
    sks: "3",
    semester: "1",
    prodi: prodiOptions[0] ?? "Teknik Informatika",
  };
}

function courseFormFrom(course: CourseCatalogRow): CourseFormState {
  return {
    kode: course.kode,
    nama: course.nama,
    sks: String(course.sks),
    semester: String(course.semester),
    prodi: course.prodi,
  };
}

function emptySchedule(): ScheduleFormState {
  return { hari: "1", mulai: "08:00", selesai: "10:30", ruang: "" };
}

function emptyClassForm(
  courses: CourseCatalogRow[],
  lecturers: LecturerOption[],
): ClassFormState {
  return {
    courseId: courses[0]?.id ?? "",
    nama: "",
    lecturerId: lecturers[0]?.id ?? "",
    schedules: [emptySchedule()],
    studentIds: [],
  };
}

function classFormFrom(classRow: ClassCatalogRow): ClassFormState {
  return {
    courseId: classRow.courseId,
    nama: classRow.nama,
    lecturerId: classRow.lecturerId,
    schedules:
      classRow.schedules.length > 0
        ? classRow.schedules.map((schedule) => ({
            hari: String(schedule.hari),
            mulai: schedule.mulai,
            selesai: schedule.selesai,
            ruang: schedule.ruang,
          }))
        : [emptySchedule()],
    studentIds: classRow.studentIds,
  };
}

function lecturerIdentifier(lecturer: LecturerOption): string {
  return lecturer.identifierNumber
    ? `${lecturer.identifierType ?? "NIDN"} ${lecturer.identifierNumber}`
    : "NIDN/NIDK belum diisi";
}

function scheduleOverlaps(
  first: ScheduleFormState,
  second: ScheduleFormState,
): boolean {
  if (first.hari !== second.hari) {
    return false;
  }

  return (
    timeToMinutes(first.mulai) < timeToMinutes(second.selesai) &&
    timeToMinutes(first.selesai) > timeToMinutes(second.mulai)
  );
}

export function AdminCourseClassManager({
  courses,
  classes,
  lecturers,
  students,
  prodiOptions,
}: {
  courses: CourseCatalogRow[];
  classes: ClassCatalogRow[];
  lecturers: LecturerOption[];
  students: StudentOption[];
  prodiOptions: string[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("courses");

  const [courseForm, setCourseForm] = useState<CourseFormState>(() =>
    emptyCourseForm(prodiOptions),
  );
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseQuery, setCourseQuery] = useState("");
  const [courseSubmitting, setCourseSubmitting] = useState(false);
  const [courseBusyId, setCourseBusyId] = useState<string | null>(null);
  const [courseError, setCourseError] = useState<string | null>(null);
  const [courseSuccess, setCourseSuccess] = useState<string | null>(null);

  const [classForm, setClassForm] = useState<ClassFormState>(() =>
    emptyClassForm(courses, lecturers),
  );
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [classQuery, setClassQuery] = useState("");
  const [classSubmitting, setClassSubmitting] = useState(false);
  const [classBusyId, setClassBusyId] = useState<string | null>(null);
  const [classError, setClassError] = useState<string | null>(null);
  const [classSuccess, setClassSuccess] = useState<string | null>(null);

  const editingCourse = editingCourseId
    ? (courses.find((course) => course.id === editingCourseId) ?? null)
    : null;
  const editingClass = editingClassId
    ? (classes.find((classRow) => classRow.id === editingClassId) ?? null)
    : null;

  const studentOptions: RelationOption[] = useMemo(
    () =>
      students.map((student) => ({
        id: student.id,
        label: `${student.nama} — ${student.nim}`,
        description: `${student.prodi} · Semester ${student.semester}`,
      })),
    [students],
  );

  const filteredCourses = useMemo(() => {
    const needle = courseQuery.trim().toLowerCase();

    if (!needle) {
      return courses;
    }

    return courses.filter((course) =>
      `${course.kode} ${course.nama} ${course.prodi}`
        .toLowerCase()
        .includes(needle),
    );
  }, [courseQuery, courses]);

  const filteredClasses = useMemo(() => {
    const needle = classQuery.trim().toLowerCase();

    if (!needle) {
      return classes;
    }

    return classes.filter((classRow) =>
      [
        classRow.courseKode,
        classRow.courseNama,
        classRow.nama,
        classRow.lecturerNama,
        classRow.lecturerIdentifierNumber ?? "",
        ...classRow.schedules.map(
          (schedule) => `${dayLabel(schedule.hari)} ${schedule.ruang}`,
        ),
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [classQuery, classes]);

  const studentTotal = useMemo(
    () => new Set(classes.flatMap((classRow) => classRow.studentIds)).size,
    [classes],
  );

  const lecturerTotal = useMemo(
    () => new Set(classes.map((classRow) => classRow.lecturerId)).size,
    [classes],
  );

  const prodiTotal = useMemo(
    () => new Set(courses.map((course) => course.prodi)).size,
    [courses],
  );

  function updateCourse<K extends keyof CourseFormState>(
    key: K,
    value: CourseFormState[K],
  ) {
    setCourseForm((current) => ({ ...current, [key]: value }));
  }

  function resetCourseForm() {
    setEditingCourseId(null);
    setCourseForm(emptyCourseForm(prodiOptions));
    setCourseError(null);
  }

  function startEditCourse(course: CourseCatalogRow) {
    setActiveTab("courses");
    setEditingCourseId(course.id);
    setCourseForm(courseFormFrom(course));
    setCourseError(null);
    setCourseSuccess(null);

    window.requestAnimationFrame(() => {
      document
        .getElementById("form-mata-kuliah")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      (
        document.getElementById("course-kode") as HTMLInputElement | null
      )?.focus({ preventScroll: true });
    });
  }

  async function handleCourseSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCourseError(null);
    setCourseSuccess(null);

    const kode = courseForm.kode.trim();
    const nama = courseForm.nama.trim();
    const prodi = courseForm.prodi.trim();
    const sks = Number(courseForm.sks);
    const semester = Number(courseForm.semester);

    if (!/^[A-Za-z0-9-]{3,20}$/.test(kode)) {
      setCourseError(
        "Kode mata kuliah 3–20 karakter, hanya huruf, angka, dan tanda hubung.",
      );
      return;
    }
    if (nama.length < 2) {
      setCourseError("Nama mata kuliah minimal 2 karakter.");
      return;
    }
    if (!Number.isInteger(sks) || sks < 1 || sks > 8) {
      setCourseError("SKS harus bilangan bulat 1–8.");
      return;
    }
    if (
      !Number.isInteger(semester) ||
      semester < MIN_SEMESTER ||
      semester > MAX_SEMESTER
    ) {
      setCourseError(
        `Semester harus bilangan bulat ${MIN_SEMESTER}–${MAX_SEMESTER}.`,
      );
      return;
    }
    if (prodi.length < 2) {
      setCourseError("Program studi minimal 2 karakter.");
      return;
    }

    setCourseSubmitting(true);

    const result = await apiFetch<{ id: string }>(
      editingCourseId
        ? `/api/admin/courses/${editingCourseId}`
        : "/api/admin/courses",
      {
        method: editingCourseId ? "PATCH" : "POST",
        body: JSON.stringify({ kode, nama, sks, semester, prodi }),
      },
    );

    setCourseSubmitting(false);

    if (!result.ok) {
      setCourseError(result.error);
      return;
    }

    setCourseSuccess(
      editingCourseId
        ? `Mata kuliah ${kode} diperbarui.`
        : `Mata kuliah ${kode} ditambahkan.`,
    );
    setEditingCourseId(null);
    setCourseForm(emptyCourseForm(prodiOptions));
    router.refresh();
  }

  async function removeCourse(course: CourseCatalogRow) {
    if (
      !window.confirm(
        `Hapus mata kuliah ${course.kode} — ${course.nama}? Tindakan ini tidak dapat dibatalkan.`,
      )
    ) {
      return;
    }

    setCourseError(null);
    setCourseSuccess(null);
    setCourseBusyId(course.id);

    const result = await apiFetch<{ id: string; deleted: boolean }>(
      `/api/admin/courses/${course.id}`,
      { method: "DELETE" },
    );

    setCourseBusyId(null);

    if (!result.ok) {
      setCourseError(result.error);
      return;
    }

    if (editingCourseId === course.id) {
      setEditingCourseId(null);
      setCourseForm(emptyCourseForm(prodiOptions));
    }

    setCourseSuccess(`Mata kuliah ${course.kode} dihapus.`);
    router.refresh();
  }

  function updateClassForm<K extends keyof ClassFormState>(
    key: K,
    value: ClassFormState[K],
  ) {
    setClassForm((current) => ({ ...current, [key]: value }));
  }

  function updateSchedule(
    index: number,
    patch: Partial<ScheduleFormState>,
  ) {
    setClassForm((current) => ({
      ...current,
      schedules: current.schedules.map((schedule, scheduleIndex) =>
        scheduleIndex === index ? { ...schedule, ...patch } : schedule,
      ),
    }));
  }

  function addSchedule() {
    setClassForm((current) => ({
      ...current,
      schedules: [...current.schedules, emptySchedule()],
    }));
  }

  function removeSchedule(index: number) {
    setClassForm((current) => ({
      ...current,
      schedules:
        current.schedules.length <= 1
          ? current.schedules
          : current.schedules.filter(
              (_schedule, scheduleIndex) => scheduleIndex !== index,
            ),
    }));
  }

  function resetClassForm() {
    setEditingClassId(null);
    setClassForm(emptyClassForm(courses, lecturers));
    setClassError(null);
  }

  function startEditClass(classRow: ClassCatalogRow) {
    setActiveTab("classes");
    setEditingClassId(classRow.id);
    setClassForm(classFormFrom(classRow));
    setClassError(null);
    setClassSuccess(null);

    window.requestAnimationFrame(() => {
      document
        .getElementById("form-kelas")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      (
        document.getElementById("class-name") as HTMLInputElement | null
      )?.focus({ preventScroll: true });
    });
  }

  async function handleClassSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setClassError(null);
    setClassSuccess(null);

    if (!classForm.courseId) {
      setClassError("Pilih mata kuliah terlebih dahulu.");
      return;
    }
    if (!classForm.nama.trim()) {
      setClassError("Nama kelas wajib diisi.");
      return;
    }
    if (!classForm.lecturerId) {
      setClassError("Pilih dosen pengampu terlebih dahulu.");
      return;
    }
    if (classForm.schedules.length === 0) {
      setClassError("Minimal satu jadwal kelas wajib diisi.");
      return;
    }

    for (const schedule of classForm.schedules) {
      if (!TIME_PATTERN.test(schedule.mulai)) {
        setClassError("Jam mulai harus menggunakan format HH:mm.");
        return;
      }
      if (!TIME_PATTERN.test(schedule.selesai)) {
        setClassError("Jam selesai harus menggunakan format HH:mm.");
        return;
      }
      if (schedule.mulai >= schedule.selesai) {
        setClassError("Jam selesai harus setelah jam mulai.");
        return;
      }
      if (!schedule.ruang.trim()) {
        setClassError("Ruang kelas wajib diisi pada setiap jadwal.");
        return;
      }
    }

    for (let index = 0; index < classForm.schedules.length; index += 1) {
      for (
        let next = index + 1;
        next < classForm.schedules.length;
        next += 1
      ) {
        if (
          scheduleOverlaps(classForm.schedules[index], classForm.schedules[next])
        ) {
          setClassError(
            `Jadwal ${index + 1} dan ${next + 1} bertabrakan pada hari yang sama. Pisahkan jam mulai dan selesai.`,
          );
          return;
        }
      }
    }

    setClassSubmitting(true);

    const payload = {
      courseId: classForm.courseId,
      nama: classForm.nama.trim(),
      lecturerId: classForm.lecturerId,
      schedules: classForm.schedules.map((schedule) => ({
        hari: Number(schedule.hari),
        mulai: schedule.mulai,
        selesai: schedule.selesai,
        ruang: schedule.ruang.trim(),
      })),
      studentIds: classForm.studentIds,
    };

    const result = await apiFetch<{ id: string }>(
      editingClassId
        ? `/api/admin/classes/${editingClassId}`
        : "/api/admin/classes",
      {
        method: editingClassId ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      },
    );

    setClassSubmitting(false);

    if (!result.ok) {
      setClassError(result.error);
      return;
    }

    setClassSuccess(
      editingClassId
        ? `Kelas ${payload.nama} diperbarui.`
        : `Kelas ${payload.nama} ditambahkan.`,
    );
    setEditingClassId(null);
    setClassForm(emptyClassForm(courses, lecturers));
    router.refresh();
  }

  async function removeClass(classRow: ClassCatalogRow) {
    if (
      !window.confirm(
        `Hapus kelas ${classRow.nama} (${classRow.courseKode})? ${classRow.studentCount} mahasiswa akan dilepas dari kelas ini.`,
      )
    ) {
      return;
    }

    setClassError(null);
    setClassSuccess(null);
    setClassBusyId(classRow.id);

    const result = await apiFetch<{ id: string; deleted: boolean }>(
      `/api/admin/classes/${classRow.id}`,
      { method: "DELETE" },
    );

    setClassBusyId(null);

    if (!result.ok) {
      setClassError(result.error);
      return;
    }

    if (editingClassId === classRow.id) {
      setEditingClassId(null);
      setClassForm(emptyClassForm(courses, lecturers));
    }

    setClassSuccess(`Kelas ${classRow.nama} dihapus.`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <section
        aria-label="Ringkasan katalog akademik"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Mata kuliah"
          value={courses.length}
          icon={BookOpen}
          accent="purple"
          hint={`${prodiTotal} program studi`}
        />
        <StatCard
          label="Kelas aktif"
          value={classes.length}
          icon={Layers}
          accent="lime"
          hint={`${classes.reduce((total, classRow) => total + classRow.schedules.length, 0)} jadwal terdaftar`}
        />
        <StatCard
          label="Dosen pengampu"
          value={lecturerTotal}
          icon={GraduationCap}
          accent="white"
          hint="Terhubung ke kelas"
        />
        <StatCard
          label="Mahasiswa terdaftar"
          value={studentTotal}
          icon={Users}
          accent="cream"
          hint="Unik lintas kelas"
        />
      </section>

      <div
        role="tablist"
        aria-label="Bagian mata kuliah dan kelas"
        className="inline-flex flex-wrap gap-1.5 rounded-2xl border-2 border-ink bg-white p-1.5 shadow-brutal-sm"
      >
        <button
          type="button"
          role="tab"
          id="tab-mata-kuliah"
          aria-selected={activeTab === "courses"}
          aria-controls="panel-mata-kuliah"
          onClick={() => setActiveTab("courses")}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2 text-sm font-bold transition-all",
            activeTab === "courses"
              ? "border-ink bg-brand shadow-brutal-sm"
              : "border-transparent text-ink/60 hover:bg-cream hover:text-ink",
          )}
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          Master Mata Kuliah
          <span className="rounded-full border border-ink/20 bg-white/70 px-1.5 text-[10px] font-black">
            {courses.length}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          id="tab-kelas"
          aria-selected={activeTab === "classes"}
          aria-controls="panel-kelas"
          onClick={() => setActiveTab("classes")}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2 text-sm font-bold transition-all",
            activeTab === "classes"
              ? "border-ink bg-lime shadow-brutal-sm"
              : "border-transparent text-ink/60 hover:bg-cream hover:text-ink",
          )}
        >
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          Pembagian Kelas &amp; Plotting Dosen
          <span className="rounded-full border border-ink/20 bg-white/70 px-1.5 text-[10px] font-black">
            {classes.length}
          </span>
        </button>
      </div>

      <section
        id="panel-mata-kuliah"
        role="tabpanel"
        aria-labelledby="tab-mata-kuliah"
        hidden={activeTab !== "courses"}
        className="space-y-5"
      >
        {courseError ? <Alert variant="error">{courseError}</Alert> : null}
        {courseSuccess ? <Alert variant="success">{courseSuccess}</Alert> : null}

        <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
          <Card id="form-mata-kuliah" className="h-fit scroll-mt-24">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle>
                      {editingCourse ? "Edit mata kuliah" : "Tambah mata kuliah"}
                    </CardTitle>
                    {editingCourse ? (
                      <Badge variant="purple">Mode edit</Badge>
                    ) : null}
                  </div>
                  <CardDescription>
                    Kode mata kuliah harus unik. Data ini menjadi sumber
                    dropdown mata kuliah pada pembagian kelas.
                  </CardDescription>
                </div>
                {editingCourse ? (
                  <button
                    type="button"
                    onClick={resetCourseForm}
                    aria-label="Batal edit mata kuliah"
                    className={buttonStyles({
                      variant: "outline",
                      size: "icon",
                      className: "h-8 w-8 shrink-0 rounded-lg",
                    })}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleCourseSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="course-kode">Kode mata kuliah</Label>
                  <Input
                    id="course-kode"
                    value={courseForm.kode}
                    onChange={(event) =>
                      updateCourse("kode", event.target.value.toUpperCase())
                    }
                    placeholder="IF301"
                    maxLength={20}
                    autoComplete="off"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="course-nama">Nama mata kuliah</Label>
                  <Input
                    id="course-nama"
                    value={courseForm.nama}
                    onChange={(event) =>
                      updateCourse("nama", event.target.value)
                    }
                    placeholder="Pemrograman Web"
                    maxLength={120}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="course-sks">Jumlah SKS</Label>
                    <Select
                      id="course-sks"
                      value={courseForm.sks}
                      onChange={(event) =>
                        updateCourse("sks", event.target.value)
                      }
                      required
                    >
                      {SKS_OPTIONS.map((sks) => (
                        <option key={sks} value={sks}>
                          {sks} SKS
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="course-semester">Semester</Label>
                    <Select
                      id="course-semester"
                      value={courseForm.semester}
                      onChange={(event) =>
                        updateCourse("semester", event.target.value)
                      }
                      required
                    >
                      {SEMESTER_OPTIONS.map((semester) => (
                        <option key={semester} value={semester}>
                          Semester {semester}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="course-prodi">Program studi</Label>
                  <Input
                    id="course-prodi"
                    list="course-prodi-options"
                    value={courseForm.prodi}
                    onChange={(event) =>
                      updateCourse("prodi", event.target.value)
                    }
                    placeholder="Teknik Informatika"
                    maxLength={80}
                    required
                  />
                  <datalist id="course-prodi-options">
                    {prodiOptions.map((prodi) => (
                      <option key={prodi} value={prodi} />
                    ))}
                  </datalist>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button type="submit" disabled={courseSubmitting}>
                    {courseSubmitting ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    )}
                    {editingCourse ? "Simpan perubahan" : "Tambah mata kuliah"}
                  </Button>
                  {editingCourse ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetCourseForm}
                    >
                      Batal
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle>Daftar mata kuliah</CardTitle>
                  <CardDescription>
                    {filteredCourses.length} dari {courses.length} mata kuliah
                    ditampilkan.
                  </CardDescription>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={courseQuery}
                    onChange={(event) => setCourseQuery(event.target.value)}
                    placeholder="Cari kode, nama, prodi…"
                    aria-label="Cari mata kuliah"
                    className="pl-9"
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-0">
              <Table aria-label="Daftar mata kuliah">
                <thead>
                  <tr>
                    <Th>Kode</Th>
                    <Th>Mata kuliah</Th>
                    <Th>SKS</Th>
                    <Th>Semester</Th>
                    <Th>Kelas</Th>
                    <Th>Mahasiswa</Th>
                    <Th className="text-right">Aksi</Th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCourses.length === 0 ? (
                    <TableEmpty colSpan={7}>
                      {courses.length === 0
                        ? "Belum ada mata kuliah. Tambahkan mata kuliah pertama melalui form."
                        : "Tidak ada mata kuliah yang cocok dengan pencarian."}
                    </TableEmpty>
                  ) : (
                    filteredCourses.map((course) => (
                      <tr key={course.id} className="hover:bg-cream/50">
                        <Td>
                          <Badge variant="dark">{course.kode}</Badge>
                        </Td>
                        <Td>
                          <p className="font-bold">{course.nama}</p>
                          <p className="mt-0.5 text-xs text-ink/50">
                            {course.prodi}
                          </p>
                        </Td>
                        <Td>{course.sks} SKS</Td>
                        <Td>Semester {course.semester}</Td>
                        <Td>
                          <Badge
                            variant={course.classCount > 0 ? "purple" : "white"}
                          >
                            {course.classCount} kelas
                          </Badge>
                        </Td>
                        <Td>{course.studentCount} mahasiswa</Td>
                        <Td>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => startEditCourse(course)}
                              aria-label={`Edit mata kuliah ${course.kode}`}
                              className={buttonStyles({
                                variant: "outline",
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
                              onClick={() => removeCourse(course)}
                              disabled={courseBusyId === course.id}
                              aria-label={`Hapus mata kuliah ${course.kode}`}
                              className={buttonStyles({
                                variant: "danger",
                                size: "icon",
                                className: "h-8 w-8 rounded-lg",
                              })}
                            >
                              {courseBusyId === course.id ? (
                                <Loader2
                                  className="h-3.5 w-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              )}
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
        </div>
      </section>

      <section
        id="panel-kelas"
        role="tabpanel"
        aria-labelledby="tab-kelas"
        hidden={activeTab !== "classes"}
        className="space-y-5"
      >
        {classError ? <Alert variant="error">{classError}</Alert> : null}
        {classSuccess ? <Alert variant="success">{classSuccess}</Alert> : null}

        <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
          <Card id="form-kelas" className="h-fit scroll-mt-24">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle>
                      {editingClass ? "Edit kelas" : "Tambah kelas"}
                    </CardTitle>
                    {editingClass ? (
                      <Badge variant="lime">Mode edit</Badge>
                    ) : null}
                  </div>
                  <CardDescription>
                    Plotting dosen dan mahasiswa langsung tersinkron ke
                    dashboard Dosen serta jadwal Mahasiswa.
                  </CardDescription>
                </div>
                {editingClass ? (
                  <button
                    type="button"
                    onClick={resetClassForm}
                    aria-label="Batal edit kelas"
                    className={buttonStyles({
                      variant: "outline",
                      size: "icon",
                      className: "h-8 w-8 shrink-0 rounded-lg",
                    })}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </CardHeader>

            <CardContent>
              {courses.length === 0 || lecturers.length === 0 ? (
                <Alert variant="info">
                  Tambahkan minimal satu mata kuliah dan satu dosen sebelum
                  membuat kelas.
                </Alert>
              ) : (
                <form onSubmit={handleClassSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="class-course">Mata kuliah</Label>
                    <Select
                      id="class-course"
                      value={classForm.courseId}
                      onChange={(event) =>
                        updateClassForm("courseId", event.target.value)
                      }
                      required
                    >
                      <option value="">Pilih mata kuliah</option>
                      {courses.map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.kode} — {course.nama} ({course.sks} SKS,
                          Semester {course.semester})
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="class-name">Nama / kode kelas</Label>
                      <Input
                        id="class-name"
                        value={classForm.nama}
                        onChange={(event) =>
                          updateClassForm("nama", event.target.value)
                        }
                        placeholder="TI-5A"
                        maxLength={60}
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="class-lecturer">Dosen pengampu</Label>
                      <Select
                        id="class-lecturer"
                        value={classForm.lecturerId}
                        onChange={(event) =>
                          updateClassForm("lecturerId", event.target.value)
                        }
                        required
                      >
                        <option value="">Pilih dosen</option>
                        {lecturers.map((lecturer) => (
                          <option key={lecturer.id} value={lecturer.id}>
                            {lecturer.nama} — {lecturerIdentifier(lecturer)}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-ink">
                        Jadwal &amp; ruangan
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addSchedule}
                        disabled={classForm.schedules.length >= 7}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Tambah jadwal
                      </Button>
                    </div>

                    <div className="space-y-2.5">
                      {classForm.schedules.map((schedule, index) => (
                        <div
                          key={index}
                          className="rounded-xl border-2 border-ink/20 bg-cream/70 p-3"
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <p className="font-mono text-[10px] font-bold tracking-[0.14em] text-ink/45 uppercase">
                              Jadwal {index + 1}
                            </p>
                            <button
                              type="button"
                              onClick={() => removeSchedule(index)}
                              disabled={classForm.schedules.length <= 1}
                              aria-label={`Hapus jadwal ${index + 1}`}
                              className={buttonStyles({
                                variant: "ghost",
                                size: "icon",
                                className: "h-7 w-7 rounded-lg",
                              })}
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="grid gap-2 sm:grid-cols-3">
                            <Select
                              aria-label={`Hari jadwal ${index + 1}`}
                              value={schedule.hari}
                              onChange={(event) =>
                                updateSchedule(index, {
                                  hari: event.target.value,
                                })
                              }
                              required
                            >
                              {DAY_ORDER.map((day) => (
                                <option key={day} value={day}>
                                  {DAY_LABELS[day]}
                                </option>
                              ))}
                            </Select>
                            <Input
                              type="time"
                              aria-label={`Jam mulai jadwal ${index + 1}`}
                              value={schedule.mulai}
                              onChange={(event) =>
                                updateSchedule(index, {
                                  mulai: event.target.value,
                                })
                              }
                              required
                            />
                            <Input
                              type="time"
                              aria-label={`Jam selesai jadwal ${index + 1}`}
                              value={schedule.selesai}
                              onChange={(event) =>
                                updateSchedule(index, {
                                  selesai: event.target.value,
                                })
                              }
                              required
                            />
                          </div>

                          <div className="mt-2">
                            <Input
                              value={schedule.ruang}
                              onChange={(event) =>
                                updateSchedule(index, {
                                  ruang: event.target.value,
                                })
                              }
                              placeholder="Ruang kelas, contoh Lab Komputer 1"
                              aria-label={`Ruang jadwal ${index + 1}`}
                              maxLength={80}
                              required
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <p className="text-[11px] leading-4 text-ink/50">
                      Jadwal tersimpan otomatis tampil di menu Jadwal Mengajar
                      Dosen dan Jadwal Kuliah Mahasiswa. Sistem menolak bentrok
                      dosen atau ruang pada hari dan jam yang sama.
                    </p>
                  </div>

                  <RelationPicker
                    id="class-students"
                    label="Daftar mahasiswa"
                    hint="Pilih mahasiswa yang masuk ke kelas ini. Gunakan pencarian nama atau NIM."
                    placeholder="Cari nama atau NIM…"
                    options={studentOptions}
                    selected={classForm.studentIds}
                    onChange={(next) =>
                      updateClassForm("studentIds", next)
                    }
                    emptyText="Belum ada mahasiswa terdaftar di sistem."
                  />

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button type="submit" disabled={classSubmitting}>
                      {classSubmitting ? (
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      )}
                      {editingClass
                        ? "Simpan perubahan"
                        : "Tambah kelas & plotting"}
                    </Button>
                    {editingClass ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={resetClassForm}
                      >
                        Batal
                      </Button>
                    ) : null}
                  </div>
                </form>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle>Daftar kelas aktif</CardTitle>
                  <CardDescription>
                    {filteredClasses.length} dari {classes.length} kelas
                    ditampilkan.
                  </CardDescription>
                </div>
                <div className="relative w-full sm:w-60">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={classQuery}
                    onChange={(event) => setClassQuery(event.target.value)}
                    placeholder="Cari kelas, dosen, ruang…"
                    aria-label="Cari kelas"
                    className="pl-9"
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-0">
              <Table aria-label="Daftar kelas aktif">
                <thead>
                  <tr>
                    <Th>Mata kuliah / kelas</Th>
                    <Th>Dosen pengampu</Th>
                    <Th>Jadwal</Th>
                    <Th>Mahasiswa</Th>
                    <Th className="text-right">Aksi</Th>
                  </tr>
                </thead>
                <tbody>
                  {filteredClasses.length === 0 ? (
                    <TableEmpty colSpan={5}>
                      {classes.length === 0
                        ? "Belum ada kelas. Plotting dosen dan mahasiswa melalui form."
                        : "Tidak ada kelas yang cocok dengan pencarian."}
                    </TableEmpty>
                  ) : (
                    filteredClasses.map((classRow) => (
                      <tr key={classRow.id} className="hover:bg-cream/50">
                        <Td>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="purple">{classRow.courseKode}</Badge>
                            <span className="font-bold">
                              {classRow.courseNama}
                            </span>
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink/55">
                            <Layers
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span className="font-bold text-ink">
                              {classRow.nama}
                            </span>
                            <span>· {classRow.courseSks} SKS</span>
                            <span>· Semester {classRow.courseSemester}</span>
                          </p>
                        </Td>

                        <Td>
                          <p className="font-bold">{classRow.lecturerNama}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-ink/50">
                            {classRow.lecturerIdentifierNumber
                              ? `${classRow.lecturerIdentifierType ?? "NIDN"} ${classRow.lecturerIdentifierNumber}`
                              : "NIDN/NIDK belum diisi"}
                          </p>
                        </Td>

                        <Td>
                          {classRow.schedules.length === 0 ? (
                            <span className="text-xs text-ink/45">
                              Belum ada jadwal
                            </span>
                          ) : (
                            <ul className="space-y-1.5">
                              {classRow.schedules.map((schedule) => (
                                <li
                                  key={schedule.id}
                                  className="flex flex-wrap items-center gap-1.5 text-xs"
                                >
                                  <Badge variant="white">
                                    <Clock
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    {dayLabel(schedule.hari)}
                                  </Badge>
                                  <span className="font-mono font-bold">
                                    {schedule.mulai}–{schedule.selesai}
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-ink/55">
                                    <MapPin
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    {schedule.ruang}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </Td>

                        <Td>
                          <Badge
                            variant={
                              classRow.studentCount > 0 ? "lime" : "white"
                            }
                          >
                            <Users
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            {classRow.studentCount} mahasiswa
                          </Badge>
                        </Td>

                        <Td>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => startEditClass(classRow)}
                              aria-label={`Edit kelas ${classRow.nama}`}
                              className={buttonStyles({
                                variant: "outline",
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
                              onClick={() => removeClass(classRow)}
                              disabled={classBusyId === classRow.id}
                              aria-label={`Hapus kelas ${classRow.nama}`}
                              className={buttonStyles({
                                variant: "danger",
                                size: "icon",
                                className: "h-8 w-8 rounded-lg",
                              })}
                            >
                              {classBusyId === classRow.id ? (
                                <Loader2
                                  className="h-3.5 w-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              )}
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
        </div>
      </section>
    </div>
  );
}
