// Memastikan file ini hanya digunakan pada sisi server
import "server-only";

// Import fungsi untuk membuat identitas file yang unik
import { randomUUID } from "node:crypto";

// Menggunakan konfigurasi Supabase yang sudah tersedia
import { getSupabaseAdmin } from "@/lib/supabase-admin";

// ==========================================
// KONFIGURASI PENYIMPANAN SELFIE
// ==========================================

// Nama bucket khusus penyimpanan foto absensi
const BUCKET = "attendance-selfies";

// Batas maksimal ukuran foto sebesar 5 MB
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Jenis absensi yang diperbolehkan
type AttendanceAction = "check-in" | "check-out";

// Error khusus apabila foto tidak memenuhi persyaratan
export class AttendanceSelfieValidationError extends Error { }

// ==========================================
// FUNGSI UPLOAD FOTO SELFIE ABSENSI
// ==========================================

export async function uploadAttendanceSelfie(
    file: File,
    employeeId: string,
    attendanceDate: string,
    action: AttendanceAction
): Promise<string> {

    // 1. Memastikan file foto tersedia
    if (!(file instanceof File)) {
        throw new AttendanceSelfieValidationError(
            "Foto selfie wajib disertakan."
        );
    }

    // 2. Memeriksa format foto
    // Komponen kamera NEXUS menghasilkan gambar JPEG
    if (file.type !== "image/jpeg") {
        throw new AttendanceSelfieValidationError(
            "Foto selfie harus menggunakan format JPEG."
        );
    }

    // 3. Memeriksa ukuran foto agar tidak melebihi 5 MB
    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
        throw new AttendanceSelfieValidationError(
            "Ukuran foto harus lebih dari 0 dan maksimal 5 MB."
        );
    }

    // 4. Mengubah file foto menjadi data biner
    // agar dapat dikirim ke Supabase Storage
    const fileBuffer = new Uint8Array(
        await file.arrayBuffer()
    );

    // Memeriksa penanda awal file JPEG
    // Pemeriksaan ini merupakan validasi format dasar
    if (
        fileBuffer.length < 3 ||
        fileBuffer[0] !== 0xff ||
        fileBuffer[1] !== 0xd8 ||
        fileBuffer[2] !== 0xff
    ) {
        throw new AttendanceSelfieValidationError(
            "Isi file tidak sesuai dengan format JPEG."
        );
    }

    // 5. Membuat nama file yang unik
    // untuk menghindari foto absensi saling menimpa
    const fileName = `${action}-${randomUUID()}.jpg`;

    // 6. Menentukan lokasi penyimpanan berdasarkan
    // identitas karyawan, tanggal, dan jenis absensi
    // Data tersebut nantinya ditentukan oleh API server
    const objectPath =
        `${employeeId}/${attendanceDate}/${fileName}`;

    // 7. Mengakses bucket selfie melalui Supabase Admin
    const storage = getSupabaseAdmin()
        .storage.from(BUCKET);

    // 8. Mengunggah foto selfie ke Supabase Storage
    const { error: uploadError } = await storage.upload(
        objectPath,
        fileBuffer,
        {
            // Menentukan format gambar yang disimpan
            contentType: "image/jpeg",

            // Mencegah foto lama tertimpa oleh foto baru
            upsert: false,

            // Mengatur durasi cache foto
            cacheControl: "0",
        }
    );

    // 9. Menangani apabila proses upload gagal
    if (uploadError) {
        console.error("Gagal upload selfie absensi:", uploadError);

        throw new Error(
            "Foto selfie gagal disimpan ke Supabase Storage."
        );
    }

    // 10. Mengembalikan path foto yang berhasil disimpan
    // Path ini nantinya disimpan ke database melalui Prisma
    return objectPath;
}

// ==========================================
// FUNGSI PEMBERSIHAN FOTO SELFIE ABSENSI
// ==========================================

// Digunakan jika foto berhasil diunggah,
// tetapi dipastikan gagal dicatat ke database
export async function removeAttendanceSelfie(
    objectPath: string
): Promise<boolean> {
    try {
        // Memastikan path foto tersedia
        if (!objectPath) return false;

        // Mengakses bucket khusus foto selfie absensi
        const storage = getSupabaseAdmin()
            .storage.from(BUCKET);

        // Menghapus satu file berdasarkan path yang diberikan
        const { error } = await storage.remove([objectPath]);

        // Menangani apabila proses penghapusan gagal
        if (error) {
            console.error("Gagal membersihkan selfie absensi:", error);
            return false;
        }

        // Menandakan permintaan penghapusan selesai tanpa error
        return true;

    } catch (error) {
        // Menangani kesalahan koneksi atau konfigurasi server
        console.error("Kesalahan pembersihan selfie:", error);
        return false;
    }
}