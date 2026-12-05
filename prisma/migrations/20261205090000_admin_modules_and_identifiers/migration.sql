-- CreateEnum
CREATE TYPE "LecturerIdentifierType" AS ENUM ('NIDN', 'NIDK');

-- CreateEnum
CREATE TYPE "InvoiceStatus" AS ENUM ('UNPAID', 'PARTIAL', 'PAID');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'TRANSFER', 'VIRTUAL_ACCOUNT', 'OTHER');

-- CreateEnum
CREATE TYPE "AcademicEventType" AS ENUM ('KRS', 'UTS', 'UAS', 'LIBUR', 'EVENT');

-- AlterTable: simpan tipe identifier dan nomornya secara terpisah.
ALTER TABLE "Lecturer" ADD COLUMN "identifierType" "LecturerIdentifierType";
ALTER TABLE "Lecturer" ADD COLUMN "identifierNumber" TEXT;
UPDATE "Lecturer"
SET "identifierType" = 'NIDN',
    "identifierNumber" = "nidn";
DROP INDEX "Lecturer_nidn_key";
ALTER TABLE "Lecturer" DROP COLUMN "nidn";

-- CreateIndex
CREATE UNIQUE INDEX "Lecturer_identifierNumber_key" ON "Lecturer"("identifierNumber");

-- CreateIndex
CREATE INDEX "Lecturer_nama_idx" ON "Lecturer"("nama");

-- CreateTable
CREATE TABLE "FinanceInvoice" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "jenis" TEXT NOT NULL,
    "periode" TEXT NOT NULL,
    "jumlah" INTEGER NOT NULL,
    "jatuhTempo" TIMESTAMP(3) NOT NULL,
    "status" "InvoiceStatus" NOT NULL DEFAULT 'UNPAID',
    "jumlahDibayar" INTEGER NOT NULL DEFAULT 0,
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinanceInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancePayment" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "jumlah" INTEGER NOT NULL,
    "metode" "PaymentMethod" NOT NULL DEFAULT 'TRANSFER',
    "referensi" TEXT,
    "tanggalBayar" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FinancePayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicEvent" (
    "id" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "deskripsi" TEXT,
    "tipe" "AcademicEventType" NOT NULL,
    "mulai" TIMESTAMP(3) NOT NULL,
    "selesai" TIMESTAMP(3),
    "lokasi" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FinanceInvoice_studentId_periode_idx" ON "FinanceInvoice"("studentId", "periode");

-- CreateIndex
CREATE INDEX "FinanceInvoice_status_jatuhTempo_idx" ON "FinanceInvoice"("status", "jatuhTempo");

-- CreateIndex
CREATE INDEX "FinancePayment_invoiceId_tanggalBayar_idx" ON "FinancePayment"("invoiceId", "tanggalBayar");

-- CreateIndex
CREATE INDEX "AcademicEvent_mulai_idx" ON "AcademicEvent"("mulai");

-- CreateIndex
CREATE INDEX "AcademicEvent_tipe_mulai_idx" ON "AcademicEvent"("tipe", "mulai");

-- AddForeignKey
ALTER TABLE "FinanceInvoice" ADD CONSTRAINT "FinanceInvoice_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancePayment" ADD CONSTRAINT "FinancePayment_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "FinanceInvoice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
