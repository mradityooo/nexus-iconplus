-- ==========================================
-- MIGRASI PENAMBAHAN DATA GPS ABSENSI NEXUS
-- ==========================================

-- Menambahkan kolom lokasi Check-in dan Check-out
-- Seluruh kolom bersifat nullable agar data absensi
-- sebelumnya tetap dapat digunakan

ALTER TABLE "public"."attendances"

    -- ==========================================
    -- DATA GPS CHECK-IN
    -- ==========================================

    -- Menyimpan koordinat lokasi masuk
    ADD COLUMN "checkInLatitude" DOUBLE PRECISION,
    ADD COLUMN "checkInLongitude" DOUBLE PRECISION,

    -- Menyimpan estimasi akurasi lokasi masuk
    ADD COLUMN "checkInAccuracy" DOUBLE PRECISION,

    -- Menyimpan jarak lokasi masuk dari kantor
    ADD COLUMN "checkInDistance" DOUBLE PRECISION,

    -- Menyimpan waktu pengambilan lokasi masuk
    ADD COLUMN "checkInLocationCapturedAt" TIMESTAMPTZ(3),

    -- ==========================================
    -- DATA GPS CHECK-OUT
    -- ==========================================

    -- Menyimpan koordinat lokasi pulang
    ADD COLUMN "checkOutLatitude" DOUBLE PRECISION,
    ADD COLUMN "checkOutLongitude" DOUBLE PRECISION,

    -- Menyimpan estimasi akurasi lokasi pulang
    ADD COLUMN "checkOutAccuracy" DOUBLE PRECISION,

    -- Menyimpan jarak lokasi pulang dari kantor
    ADD COLUMN "checkOutDistance" DOUBLE PRECISION,

    -- Menyimpan waktu pengambilan lokasi pulang
    ADD COLUMN "checkOutLocationCapturedAt" TIMESTAMPTZ(3);