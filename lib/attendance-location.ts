// ==========================================
// UTILITY PENGAMBILAN LOKASI ABSENSI
// ==========================================

// Struktur data lokasi perangkat karyawan
export type AttendanceLocation = {
    latitude: number;
    longitude: number;
    accuracy: number;
    capturedAt: number;
};

// ==========================================
// FUNGSI MENGAMBIL LOKASI PERANGKAT
// ==========================================

export function getAttendanceLocation(): Promise<AttendanceLocation> {

    return new Promise((resolve, reject) => {

        // Memastikan fungsi dijalankan melalui browser
        if (typeof window === "undefined") {
            reject(new Error("Lokasi hanya dapat diakses melalui browser."));
            return;
        }

        // Memastikan browser mendukung akses lokasi
        if (!navigator.geolocation) {
            reject(new Error("Browser tidak mendukung akses lokasi."));
            return;
        }

        // Meminta lokasi terbaru dari perangkat karyawan
        navigator.geolocation.getCurrentPosition(

            // Dijalankan ketika lokasi berhasil diperoleh
            (position) => {

                resolve({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                    capturedAt: position.timestamp,
                });

            },

            // Dijalankan ketika pengambilan lokasi gagal
            (error) => {

                switch (error.code) {

                    // Pengguna menolak izin akses lokasi
                    case 1:
                        reject(
                            new Error(
                                "Izin lokasi ditolak. Aktifkan izin lokasi untuk melakukan absensi."
                            )
                        );
                        break;

                    // Perangkat gagal mendapatkan informasi lokasi
                    case 2:
                        reject(
                            new Error(
                                "Lokasi tidak tersedia. Pastikan layanan lokasi perangkat aktif."
                            )
                        );
                        break;

                    // Pengambilan lokasi melebihi batas waktu
                    case 3:
                        reject(
                            new Error(
                                "Pengambilan lokasi terlalu lama. Silakan coba kembali."
                            )
                        );
                        break;

                    // Menangani kesalahan lainnya
                    default:
                        reject(
                            new Error("Terjadi kesalahan saat mengambil lokasi.")
                        );

                }

            },

            // Konfigurasi pengambilan lokasi perangkat
            {
                enableHighAccuracy: true,
                timeout: 20000,
                maximumAge: 0,
            }

        );

    });

}