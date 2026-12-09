-- ==========================================
-- MIGRASI PENAMBAHAN KOLOM SELFIE ABSENSI
-- ==========================================

-- Menambahkan kolom untuk menyimpan referensi
-- foto selfie Check-in dan Check-out.
-- Kedua kolom bersifat opsional agar data
-- absensi sebelumnya tetap dapat digunakan.

ALTER TABLE "public"."attendances"
    ADD COLUMN "checkInSelfiePath" TEXT,
    ADD COLUMN "checkOutSelfiePath" TEXT;