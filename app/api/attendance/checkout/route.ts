
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
// Import fungsi penyimpanan dan pembersihan foto selfie absensi
import {
    uploadAttendanceSelfie,
    removeAttendanceSelfie,
    AttendanceSelfieValidationError,
} from "@/lib/attendance-selfie";

// Menerima permintaan Check-out beserta file selfie dari frontend
export async function POST(request: Request) {
    try {
        // 1. Pastikan pengguna sudah login
        const session = await auth();

        if (!session?.user?.id) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        // ==========================================
        // VALIDASI HAK AKSES CHECK-OUT
        // ==========================================

        // Mengambil role dan status akun terbaru dari database
        const account = await prisma.user.findUnique({
            where: {
                id: session.user.id,
            },
            select: {
                role: true,
                status: true,
            },
        });

        // Memastikan akun masih tersedia dan berstatus aktif
        if (!account || account.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "Akun tidak aktif atau tidak ditemukan" },
                { status: 403 }
            );
        }

        // Mencegah akun Admin melakukan Check-out karyawan
        if (account.role === "ADMIN") {
            return NextResponse.json(
                { error: "Akun Admin tidak memiliki akses untuk melakukan Check-out" },
                { status: 403 }
            );
        }

        // 2. Cari identitas karyawan yang login
        const employee = await prisma.employee.findUnique({
            where: {
                userId: session.user.id,
            },
            select: {
                id: true,
            },
        });

        if (!employee) {
            return NextResponse.json(
                { error: "Data karyawan tidak ditemukan" },
                { status: 404 }
            );
        }

        // 3. Ambil waktu server dan tanggal berdasarkan WIB
        const now = new Date();

        const parts = new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Jakarta",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).formatToParts(now);

        const date = Object.fromEntries(
            parts.map((part) => [part.type, part.value])
        );

        const attendanceDate = new Date(
            `${date.year}-${date.month}-${date.day}T00:00:00.000Z`
        );

        // 4. Cari absensi karyawan untuk hari ini
        const existing = await prisma.attendance.findUnique({
            where: {
                employeeId_attendanceDate: {
                    employeeId: employee.id,
                    attendanceDate,
                },
            },
        });

        // 5. Pastikan sudah Check-in
        if (!existing) {
            return NextResponse.json(
                { error: "Kamu belum check-in hari ini" },
                { status: 404 }
            );
        }

        // 6. Pastikan belum Check-out
        if (existing.checkOutAt) {
            return NextResponse.json(
                { error: "Kamu sudah check-out hari ini" },
                { status: 409 }
            );
        }

        // ==========================================
        // PENERIMAAN DAN UPLOAD FOTO SELFIE
        // ==========================================

        // Menampung data formulir yang dikirim dari frontend
        let formData: FormData;

        try {
            // Membaca data termasuk file foto selfie
            formData = await request.formData();
        } catch {
            // Menolak permintaan apabila format data tidak sesuai
            return NextResponse.json(
                { error: "Data selfie wajib disertakan." },
                { status: 400 }
            );
        }

        // Mengambil file selfie dari data formulir
        const selfie = formData.get("selfie");

        // Memastikan karyawan mengirimkan file foto
        if (!(selfie instanceof File)) {
            return NextResponse.json(
                { error: "Foto selfie wajib disertakan." },
                { status: 400 }
            );
        }

        // Mengubah tanggal absensi menjadi format YYYY-MM-DD
        // Tanggal digunakan sebagai nama folder penyimpanan foto
        const dateFolder = attendanceDate
            .toISOString()
            .slice(0, 10);

        // Memvalidasi dan mengunggah selfie ke Supabase Storage
        // Identitas karyawan diambil dari server, bukan frontend
        const selfiePath = await uploadAttendanceSelfie(
            selfie,
            employee.id,
            dateFolder,
            "check-out"
        );

        // 7. Simpan waktu Check-out dan referensi foto selfie
        // tanpa membuat record absensi baru
        const result = await prisma.attendance.updateMany({
            where: {
                // Memperbarui absensi milik karyawan yang login
                id: existing.id,

                // Mencegah Check-out dilakukan lebih dari sekali
                checkOutAt: null,
            },
            data: {
                // Menyimpan waktu Check-out dari server
                checkOutAt: now,

                // Menyimpan path foto dari Supabase Storage
                checkOutSelfiePath: selfiePath,
            },
        });

        // Memastikan data absensi berhasil diperbarui
        if (result.count === 0) {

            // Membersihkan foto baru karena dipastikan
            // tidak digunakan oleh pembaruan absensi ini
            await removeAttendanceSelfie(selfiePath);

            // Mengirim pesan bahwa Check-out sudah dilakukan
            return NextResponse.json(
                { error: "Kamu sudah check-out hari ini" },
                { status: 409 }
            );
        }

        const attendance = await prisma.attendance.findUnique({
            where: {
                id: existing.id,
            },
        });

        return NextResponse.json({
            message: "Check-out berhasil",
            attendance,
        });
    } catch (error) {

        // Menangani foto yang tidak memenuhi persyaratan
        // seperti format salah atau ukuran melebihi batas
        if (error instanceof AttendanceSelfieValidationError) {
            return NextResponse.json(
                { error: error.message },
                { status: 400 }
            );
        }

        // Mencatat kesalahan lainnya pada terminal server
        console.error("Gagal check-out:", error);

        return NextResponse.json(
            { error: "Terjadi kesalahan server" },
            { status: 500 }
        );
    }
}
