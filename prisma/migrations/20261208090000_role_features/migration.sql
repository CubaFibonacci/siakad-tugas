-- CreateEnum
CREATE TYPE "LecturerEmploymentStatus" AS ENUM ('TETAP', 'KONTRAK');

-- CreateEnum
CREATE TYPE "StudentFundingType" AS ENUM ('BEASISWA', 'MANDIRI');

-- AlterTable
ALTER TABLE "Student" ADD COLUMN "fundingType" "StudentFundingType" NOT NULL DEFAULT 'MANDIRI';

-- AlterTable
ALTER TABLE "Lecturer" ADD COLUMN "employmentStatus" "LecturerEmploymentStatus" NOT NULL DEFAULT 'TETAP';

-- AlterTable
ALTER TABLE "Attendance" ADD COLUMN "pertemuan" INTEGER;

-- AlterTable
ALTER TABLE "AcademicEvent" ADD COLUMN "lecturerId" TEXT;

-- CreateIndex
CREATE INDEX "Student_fundingType_idx" ON "Student"("fundingType");

-- CreateIndex
CREATE INDEX "Lecturer_employmentStatus_idx" ON "Lecturer"("employmentStatus");

-- CreateIndex
CREATE UNIQUE INDEX "Attendance_classId_studentId_pertemuan_key" ON "Attendance"("classId", "studentId", "pertemuan");

-- CreateIndex
CREATE INDEX "Attendance_classId_pertemuan_idx" ON "Attendance"("classId", "pertemuan");

-- CreateIndex
CREATE INDEX "AcademicEvent_lecturerId_mulai_idx" ON "AcademicEvent"("lecturerId", "mulai");

-- AddForeignKey
ALTER TABLE "AcademicEvent" ADD CONSTRAINT "AcademicEvent_lecturerId_fkey" FOREIGN KEY ("lecturerId") REFERENCES "Lecturer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
