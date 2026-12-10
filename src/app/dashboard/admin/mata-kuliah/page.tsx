import type { Metadata } from "next";
import { BookOpen, Layers } from "lucide-react";

import { AdminCourseClassManager } from "@/components/admin/admin-course-class-manager";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth/session";
import { getLecturerOptions } from "@/lib/data/academic";
import { getStudentOptions } from "@/lib/data/admin";
import {
  getCatalogProdiOptions,
  getClassCatalogForAdmin,
  getCourseCatalogForAdmin,
} from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "Mata Kuliah & Kelas",
};

export const instant = false;

export default async function AdminCourseClassPage() {
  await requireRole("ADMIN");

  const [courses, classes, lecturers, students, prodiOptions] =
    await Promise.all([
      getCourseCatalogForAdmin(),
      getClassCatalogForAdmin(),
      getLecturerOptions(),
      getStudentOptions(),
      getCatalogProdiOptions(),
    ]);

  return (
    <div>
      <PageHeader
        eyebrow="Admin · Akademik"
        title="Mata kuliah & kelas."
        description="Kelola master mata kuliah, bagi kelas, plotting dosen pengampu, susun jadwal dan ruangan, serta daftarkan mahasiswa dalam satu tempat."
        action={
          <div className="flex flex-wrap gap-2">
            <Badge variant="purple">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              {courses.length} mata kuliah
            </Badge>
            <Badge variant="lime">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              {classes.length} kelas
            </Badge>
          </div>
        }
      />
      <AdminCourseClassManager
        courses={courses}
        classes={classes}
        lecturers={lecturers}
        students={students}
        prodiOptions={prodiOptions}
      />
    </div>
  );
}
