// ==========================================
// UTILITY PERHITUNGAN JARAK GEOFENCING
// ==========================================

// Radius rata-rata bumi dalam satuan meter
const EARTH_RADIUS = 6371000;

// Mengubah nilai derajat menjadi radian
function toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
}

// ==========================================
// FUNGSI MENGHITUNG JARAK HAVERSINE
// ==========================================

export function calculateDistance(
    latitude1: number,
    longitude1: number,
    latitude2: number,
    longitude2: number
): number {

    // Menghitung selisih latitude dan longitude
    const deltaLatitude = toRadians(latitude2 - latitude1);
    const deltaLongitude = toRadians(longitude2 - longitude1);

    // Mengubah latitude kedua lokasi menjadi radian
    const lat1 = toRadians(latitude1);
    const lat2 = toRadians(latitude2);

    // Menghitung nilai a menggunakan Haversine Formula
    const a =
        Math.sin(deltaLatitude / 2) ** 2 +
        Math.cos(lat1) *
        Math.cos(lat2) *
        Math.sin(deltaLongitude / 2) ** 2;

    // Menjaga nilai a tetap berada pada rentang 0 sampai 1
    const safeA = Math.min(1, Math.max(0, a));

    // Menghitung sudut antara kedua lokasi
    const c =
        2 * Math.atan2(
            Math.sqrt(safeA),
            Math.sqrt(1 - safeA)
        );

    // Mengembalikan jarak dalam satuan meter
    return EARTH_RADIUS * c;
}