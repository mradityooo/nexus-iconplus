import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { validateAttendanceLocation } from "@/lib/attendance-location-validator";
import { getAttendanceWorkMode } from "@/lib/attendance-work-mode";

// ==========================================
// API VALIDASI LOKASI ABSENSI KARYAWAN
// ==========================================

export async function POST(request: Request) {

    try {

        // ==========================================
        // 1. VALIDASI SESSION PENGGUNA
        // ==========================================

        const session = await auth();

        if (!session?.user?.id) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        // ==========================================
        // 2. VALIDASI ROLE DAN STATUS AKUN
        // ==========================================

        const account = await prisma.user.findUnique({
            where: {
                id: session.user.id,
            },
            select: {
                role: true,
                status: true,
            },
        });

        // Memastikan akun masih aktif
        if (!account || account.status !== "ACTIVE") {
            return NextResponse.json(
                { error: "Akun tidak aktif atau tidak ditemukan." },
                { status: 403 }
            );
        }

        // Mencegah Admin menggunakan fitur absensi karyawan
        if (account.role === "ADMIN") {
            return NextResponse.json(
                { error: "Akun Admin tidak memiliki akses absensi." },
                { status: 403 }
            );
        }

        // Memastikan pengguna memiliki identitas karyawan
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
                { error: "Data karyawan tidak ditemukan." },
                { status: 404 }
            );
        }


        // ==========================================
        // 3. MENERIMA DAN MEMVALIDASI DATA LOKASI
        // ==========================================

        // Mengambil data lokasi dari perangkat karyawan
        const body = await request.json().catch(() => null);

        // Memeriksa apakah karyawan memiliki izin WFA aktif
        const workModeResult = await getAttendanceWorkMode(employee.id);

        // Memvalidasi lokasi berdasarkan mode kerja dari database
        const result = validateAttendanceLocation(
            body,
            workModeResult.workMode
        );

        // Menolak data lokasi tidak valid atau kedaluwarsa
        if (
            result.reason === "INVALID_LOCATION" ||
            result.reason === "EXPIRED_LOCATION"
        ) {
            return NextResponse.json(
                { error: result.message },
                { status: 400 }
            );
        }

        // ==========================================
        // 4. MENGEMBALIKAN HASIL VALIDASI LOKASI
        // ==========================================

        // Mengambil informasi yang diperlukan frontend
        const response = {
            allowed: result.allowed,
            reason: result.reason,
            message: result.message,

            // Informasi mode kerja berdasarkan database
            workMode: workModeResult.workMode,
            wfaRequestId: workModeResult.wfaRequestId,

            // Informasi validasi GPS
            officeName: result.officeName,
            distance: result.distance,
            accuracy: result.accuracy,
            radius: result.radius,
            maxAccuracy: result.maxAccuracy,
        };

        // Mengirim hasil pemeriksaan Geofencing
        return NextResponse.json(response, {
            status: 200,
        });


    } catch (error) {

        // Menangani kesalahan yang terjadi pada server
        console.error("[ATTENDANCE LOCATION ERROR]", error);

        return NextResponse.json(
            { error: "Terjadi kesalahan saat memvalidasi lokasi." },
            { status: 500 }
        );

    }

}