
import "server-only";

import { prisma } from "@/lib/prisma";

// Jenis mode kerja yang digunakan dalam absensi
export type AttendanceWorkMode = "OFFICE" | "WFA";

// Hasil pemeriksaan mode kerja karyawan
export type AttendanceWorkModeResult = {
    workMode: AttendanceWorkMode;
    wfaRequestId: string | null;
};

// Mengambil tanggal absensi berdasarkan zona waktu WIB
export function getAttendanceDateWIB(
    now: Date = new Date()
): Date {
    const formatter = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    });

    const parts = formatter.formatToParts(now);

    const year = parts.find(
        (part) => part.type === "year"
    )?.value;

    const month = parts.find(
        (part) => part.type === "month"
    )?.value;

    const day = parts.find(
        (part) => part.type === "day"
    )?.value;

    // Memastikan komponen tanggal berhasil diperoleh
    if (!year || !month || !day) {
        throw new Error("Gagal menentukan tanggal absensi WIB.");
    }

    // Menyesuaikan format tanggal dengan kolom Date
    // yang digunakan pada database PostgreSQL
    return new Date(
        `${year}-${month}-${day}T00:00:00.000Z`
    );
}

// Memeriksa apakah karyawan memiliki izin WFA aktif
export async function getAttendanceWorkMode(
    employeeId: string,
    now: Date = new Date()
): Promise<AttendanceWorkModeResult> {

    // Menentukan tanggal absensi berdasarkan WIB
    const attendanceDate = getAttendanceDateWIB(now);

    // Mencari pengajuan WFA yang sudah disetujui
    // dan masih berlaku pada tanggal absensi
    const activeWfa = await prisma.wfaRequest.findFirst({
        where: {
            employeeId: employeeId,
            status: "APPROVED",
            startDate: {
                lte: attendanceDate,
            },
            endDate: {
                gte: attendanceDate,
            },
        },
        select: {
            id: true,
        },
        orderBy: [
            { createdAt: "desc" },
            { id: "desc" },
        ],
    });

    // Jika terdapat izin WFA aktif, gunakan mode WFA
    if (activeWfa) {
        return {
            workMode: "WFA",
            wfaRequestId: activeWfa.id,
        };
    }

    // Jika tidak ada izin WFA aktif, gunakan mode kantor
    return {
        workMode: "OFFICE",
        wfaRequestId: null,
    };
}
