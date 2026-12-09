
import "server-only";

import { calculateDistance } from "./attendance-geofence";
import { getAttendanceGeofenceConfig } from "./attendance-geofence-config";
import type { AttendanceWorkMode } from "./attendance-work-mode";

// Batas usia data lokasi adalah 2 menit
const MAX_LOCATION_AGE = 2 * 60 * 1000;

// Toleransi perbedaan waktu perangkat dengan server
const MAX_FUTURE_TOLERANCE = 10 * 1000;

// Tipe data lokasi yang diterima dari perangkat
export type AttendanceLocationInput = {
    latitude: number;
    longitude: number;
    accuracy: number;
    capturedAt: number;
};

// Alasan lokasi diterima atau ditolak
export type AttendanceLocationReason =
    | "INVALID_LOCATION"
    | "EXPIRED_LOCATION"
    | "LOW_ACCURACY"
    | "OUTSIDE_RADIUS"
    | "UNCERTAIN_LOCATION"
    | "VALID_LOCATION";

// Hasil pemeriksaan lokasi absensi
export type AttendanceLocationValidationResult = {
    allowed: boolean;
    reason: AttendanceLocationReason;
    message: string;
    workMode?: AttendanceWorkMode;
    location?: AttendanceLocationInput;
    officeName?: string;
    distance?: number;
    accuracy?: number;
    radius?: number;
    maxAccuracy?: number;
};

// Memvalidasi data lokasi sebelum digunakan untuk absensi
export function validateAttendanceLocation(
    input: unknown,
    workMode: AttendanceWorkMode = "OFFICE"
): AttendanceLocationValidationResult {
    // Memastikan data lokasi tersedia
    if (!input || typeof input !== "object") {
        return {
            allowed: false,
            reason: "INVALID_LOCATION",
            message: "Data lokasi tidak valid.",
        };
    }

    const { latitude, longitude, accuracy, capturedAt } =
        input as Partial<AttendanceLocationInput>;

    // Memastikan seluruh data GPS berupa angka yang valid
    if (
        typeof latitude !== "number" ||
        !Number.isFinite(latitude) ||
        latitude < -90 ||
        latitude > 90 ||
        typeof longitude !== "number" ||
        !Number.isFinite(longitude) ||
        longitude < -180 ||
        longitude > 180 ||
        typeof accuracy !== "number" ||
        !Number.isFinite(accuracy) ||
        accuracy <= 0 ||
        typeof capturedAt !== "number" ||
        !Number.isFinite(capturedAt)
    ) {
        return {
            allowed: false,
            reason: "INVALID_LOCATION",
            message: "Koordinat atau akurasi lokasi tidak valid.",
        };
    }

    // Memastikan data lokasi masih baru
    const locationAge = Date.now() - capturedAt;

    if (
        locationAge > MAX_LOCATION_AGE ||
        locationAge < -MAX_FUTURE_TOLERANCE
    ) {
        return {
            allowed: false,
            reason: "EXPIRED_LOCATION",
            message: "Data lokasi sudah kedaluwarsa. Ambil ulang lokasi.",
        };
    }

    // Mengambil konfigurasi Geofencing dari server
    const config = getAttendanceGeofenceConfig();

    // Menghitung jarak perangkat dari titik pusat kantor
    const distance = calculateDistance(
        latitude,
        longitude,
        config.latitude,
        config.longitude
    );

    // Informasi hasil perhitungan lokasi
    const locationDetails = {
        distance,
        accuracy,
        radius: config.radius,
        maxAccuracy: config.maxAccuracy,
    };

    // Menolak lokasi dengan akurasi yang terlalu rendah
    if (accuracy > config.maxAccuracy) {
        return {
            allowed: false,
            reason: "LOW_ACCURACY",
            message: "Lokasi kurang akurat. Silakan ambil ulang lokasi.",
            ...locationDetails,
        };
    }

    // Memberikan pengecualian radius kantor untuk karyawan
    // yang memiliki izin WFA aktif berdasarkan pemeriksaan backend
    if (workMode === "WFA") {
        return {
            allowed: true,
            reason: "VALID_LOCATION",
            message: "Lokasi memenuhi aturan absensi WFA.",
            workMode: "WFA",
            officeName: config.officeName,
            location: {
                latitude,
                longitude,
                accuracy,
                capturedAt,
            },
            ...locationDetails,
        };
    }

    // Menolak lokasi yang berada di luar radius kantor
    if (distance > config.radius) {
        return {
            allowed: false,
            reason: "OUTSIDE_RADIUS",
            message: "Kamu berada di luar radius absensi kantor.",
            ...locationDetails,
        };
    }

    // Memeriksa kemungkinan lokasi melewati batas radius
    // dengan mempertimbangkan ketidakpastian GPS
    if (distance + accuracy > config.radius) {
        return {
            allowed: false,
            reason: "UNCERTAIN_LOCATION",
            message:
                "Lokasi terlalu dekat dengan batas radius. Silakan mendekat ke kantor.",
            ...locationDetails,
        };
    }

    // Lokasi memenuhi seluruh persyaratan absensi kantor
    return {
        allowed: true,
        reason: "VALID_LOCATION",
        message: "Lokasi memenuhi aturan absensi.",
        workMode: "OFFICE",
        officeName: config.officeName,
        location: {
            latitude,
            longitude,
            accuracy,
            capturedAt,
        },
        ...locationDetails,
    };
}
