// ==========================================
// KONFIGURASI GEOFENCING ABSENSI NEXUS
// ==========================================

import "server-only";

// Struktur konfigurasi lokasi absensi
export type AttendanceGeofenceConfig = {
    officeName: string;
    latitude: number;
    longitude: number;
    radius: number;
    maxAccuracy: number;
};

// ==========================================
// FUNGSI MEMBACA KONFIGURASI ANGKA
// ==========================================

function readConfigNumber(
    name: string,
    value: string | undefined
): number {

    // Memastikan konfigurasi sudah diisi
    if (!value || value.trim() === "") {
        throw new Error(`Konfigurasi ${name} belum diatur.`);
    }

    const number = Number(value);

    // Memastikan konfigurasi berupa angka yang valid
    if (!Number.isFinite(number)) {
        throw new Error(`Konfigurasi ${name} tidak valid.`);
    }

    return number;
}

// ==========================================
// FUNGSI MENGAMBIL KONFIGURASI GEOFENCING
// ==========================================

export function getAttendanceGeofenceConfig():
    AttendanceGeofenceConfig {

    // Mengambil koordinat kantor dari environment variable
    const latitude = readConfigNumber(
        "ATTENDANCE_OFFICE_LATITUDE",
        process.env.ATTENDANCE_OFFICE_LATITUDE
    );

    const longitude = readConfigNumber(
        "ATTENDANCE_OFFICE_LONGITUDE",
        process.env.ATTENDANCE_OFFICE_LONGITUDE
    );

    // Mengambil batas radius absensi dalam meter
    const radius = readConfigNumber(
        "ATTENDANCE_OFFICE_RADIUS",
        process.env.ATTENDANCE_OFFICE_RADIUS
    );

    // Mengambil batas akurasi lokasi dalam meter
    const maxAccuracy = readConfigNumber(
        "ATTENDANCE_MAX_ACCURACY",
        process.env.ATTENDANCE_MAX_ACCURACY
    );

    // Memastikan latitude berada dalam rentang yang valid
    if (latitude < -90 || latitude > 90) {
        throw new Error("Latitude kantor tidak valid.");
    }

    // Memastikan longitude berada dalam rentang yang valid
    if (longitude < -180 || longitude > 180) {
        throw new Error("Longitude kantor tidak valid.");
    }

    // Memastikan radius absensi lebih besar dari nol
    if (radius <= 0) {
        throw new Error("Radius absensi tidak valid.");
    }

    // Memastikan batas akurasi lokasi sesuai dengan radius
    if (maxAccuracy <= 0 || maxAccuracy > radius) {
        throw new Error("Batas akurasi lokasi tidak valid.");
    }

    // Mengembalikan konfigurasi lokasi absensi
    return {
        officeName: "PLN Icon Plus",
        latitude,
        longitude,
        radius,
        maxAccuracy,
    };
}