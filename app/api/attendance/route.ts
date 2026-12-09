
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// Import fungsi upload, pembersihan, dan validasi foto selfie
import {
    uploadAttendanceSelfie,
    removeAttendanceSelfie,
    AttendanceSelfieValidationError,
} from "@/lib/attendance-selfie";

export async function GET() {
    try {
        // 1. Periksa pengguna yang sedang login
        const session = await auth();

        if (!session?.user?.id) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        // ==========================================
        // VALIDASI HAK AKSES RIWAYAT ABSENSI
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

        // Membatasi akses Admin terhadap riwayat absensi pribadi
        if (account.role === "ADMIN") {
            return NextResponse.json(
                { error: "Akun Admin tidak memiliki akses ke riwayat absensi pribadi" },
                { status: 403 }
            );
        }

        // 2. Cari data karyawan berdasarkan akun login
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

        // 3. Ambil riwayat absensi karyawan tersebut
        const attendances = await prisma.attendance.findMany({
            where: {
                employeeId: employee.id,
            },
            orderBy: {
                attendanceDate: "desc",
            },
        });

        // 4. Kirim data absensi ke frontend
        return NextResponse.json({ attendances });
    } catch (error) {
        console.error("Gagal mengambil absensi:", error);

        return NextResponse.json(
            { error: "Terjadi kesalahan server" },
            { status: 500 }
        );
    }
}


// Menerima permintaan Check-in beserta file foto selfie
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
        // VALIDASI HAK AKSES PENGGUNA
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

        // Mencegah akun Admin melakukan absensi karyawan
        if (account.role === "ADMIN") {
            return NextResponse.json(
                { error: "Akun Admin tidak memiliki akses untuk melakukan absensi" },
                { status: 403 }
            );
        }

        // 2. Cari identitas karyawan
        const employee = await prisma.employee.findUnique({
            where: { userId: session.user.id },
            select: { id: true },
        });

        if (!employee) {
            return NextResponse.json(
                { error: "Data karyawan tidak ditemukan" },
                { status: 404 }
            );
        }

        // 3. Ambil waktu server dalam zona WIB
        const now = new Date();

        const parts = new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Jakarta",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
        }).formatToParts(now);

        const time = Object.fromEntries(
            parts.map((part) => [part.type, part.value])
        );

        // 4. Tentukan tanggal absensi berdasarkan WIB
        const attendanceDate = new Date(
            `${time.year}-${time.month}-${time.day}T00:00:00.000Z`
        );

        // 5. Tentukan status berdasarkan jam masuk
        const checkInTime = `${time.hour}:${time.minute}`;
        const status = checkInTime > "08:00" ? "LATE" : "PRESENT";

        // ==========================================
        // VALIDASI CHECK-IN GANDA
        // ==========================================

        // Memeriksa apakah karyawan sudah absen hari ini
        const existing = await prisma.attendance.findUnique({
            where: {
                employeeId_attendanceDate: {
                    employeeId: employee.id,
                    attendanceDate,
                },
            },
        });

        // Menghentikan proses sebelum upload foto
        // apabila karyawan sudah melakukan Check-in
        if (existing) {
            return NextResponse.json(
                { error: "Kamu sudah check-in hari ini" },
                { status: 409 }
            );
        }

        // ==========================================
        // PENERIMAAN DAN UPLOAD FOTO SELFIE
        // ==========================================

        // Menampung data formulir dari frontend
        let formData: FormData;

        try {
            // Membaca data formulir beserta file selfie
            formData = await request.formData();
        } catch {
            // Menolak permintaan jika format data tidak sesuai
            return NextResponse.json(
                { error: "Data selfie wajib disertakan." },
                { status: 400 }
            );
        }

        // Mengambil file selfie dari FormData
        const selfie = formData.get("selfie");

        // Memastikan karyawan menyertakan file selfie
        if (!(selfie instanceof File)) {
            return NextResponse.json(
                { error: "Foto selfie wajib disertakan." },
                { status: 400 }
            );
        }

        // Mengubah tanggal absensi menjadi format YYYY-MM-DD
        // untuk menentukan folder penyimpanan foto
        const dateFolder = attendanceDate
            .toISOString()
            .slice(0, 10);

        // Memvalidasi dan mengunggah foto selfie
        // ke bucket attendance-selfies di Supabase
        const selfiePath = await uploadAttendanceSelfie(
            selfie,
            employee.id,
            dateFolder,
            "check-in"
        );

        // ==========================================
        // PENYIMPANAN DATA CHECK-IN
        // ==========================================

        try {
            // Membuat record absensi baru di database
            const attendance = await prisma.attendance.create({
                data: {
                    // Identitas karyawan yang sedang login
                    employeeId: employee.id,

                    // Tanggal absensi berdasarkan WIB
                    attendanceDate,

                    // Waktu Check-in berdasarkan waktu server
                    checkInAt: now,

                    // Status kehadiran PRESENT atau LATE
                    status,

                    // Menyimpan referensi foto selfie Check-in
                    checkInSelfiePath: selfiePath,
                },
            });

            // Mengirim respons berhasil kepada frontend
            return NextResponse.json(
                {
                    message: "Check-in berhasil",
                    attendance,
                },
                { status: 201 }
            );

        } catch (error) {

            // Menangani kemungkinan dua permintaan Check-in
            // yang dikirim hampir bersamaan
            if (
                typeof error === "object" &&
                error !== null &&
                "code" in error &&
                error.code === "P2002"
            ) {
                // Membersihkan foto baru karena pembuatan
                // record absensi dipastikan gagal
                await removeAttendanceSelfie(selfiePath);

                return NextResponse.json(
                    { error: "Kamu sudah check-in hari ini" },
                    { status: 409 }
                );
            }

            // Meneruskan kesalahan lain ke penanganan error utama
            throw error;
        }

    } catch (error) {

        // Menangani foto yang tidak memenuhi persyaratan
        // seperti format salah atau ukuran melebihi 5 MB
        if (error instanceof AttendanceSelfieValidationError) {
            return NextResponse.json(
                { error: error.message },
                { status: 400 }
            );
        }

        // Mencatat kesalahan pada terminal server
        console.error("Gagal check-in:", error);

        // Mengirim respons apabila terjadi kesalahan server
        return NextResponse.json(
            { error: "Terjadi kesalahan server" },
            { status: 500 }
        );
    }
}
