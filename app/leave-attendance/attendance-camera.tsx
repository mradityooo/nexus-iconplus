"use client";

// Import React Hooks untuk mengelola state, referensi elemen,
// dan siklus hidup komponen kamera
import { useEffect, useRef, useState } from "react";

// Mendefinisikan props yang diterima oleh komponen kamera
type AttendanceCameraProps = {
    // Fungsi untuk menutup modal kamera
    onClose: () => void;

    // Fungsi opsional untuk mengirim hasil foto ke halaman induk
    // Dibuat opsional dulu agar integrasi bisa dilakukan bertahap
    onConfirm?: (photo: string) => void;
};

// Komponen utama kamera untuk mengambil selfie absensi
export default function AttendanceCamera({
    onClose,
    onConfirm,
}: AttendanceCameraProps) {

    // Menyimpan referensi elemen video untuk menampilkan kamera
    const videoRef = useRef<HTMLVideoElement>(null);

    // Menyimpan hasil foto selfie dalam format Base64
    // Nilai null berarti belum ada foto yang diambil
    const [photo, setPhoto] = useState<string | null>(null);

    // Menyimpan pesan kesalahan apabila kamera gagal diakses
    const [error, setError] = useState("");

    // Mengatur proses mengaktifkan dan menghentikan kamera
    useEffect(() => {

        // Kamera tidak perlu diaktifkan jika foto sudah diambil
        if (photo) return;

        // Menyimpan aliran video dari kamera perangkat
        let stream: MediaStream | null = null;

        // Penanda apabila komponen kamera sudah ditutup
        let cancelled = false;

        // Fungsi untuk mengaktifkan kamera perangkat
        async function startCamera() {
            try {

                // Menghapus pesan kesalahan sebelumnya
                setError("");

                // Meminta izin pengguna untuk mengakses kamera
                stream = await navigator.mediaDevices.getUserMedia({
                    video: {

                        // Memprioritaskan penggunaan kamera depan
                        facingMode: "user",

                        // Mengatur resolusi kamera yang diinginkan
                        width: { ideal: 640 },
                        height: { ideal: 480 },
                    },

                    // Mikrofon tidak diperlukan untuk pengambilan selfie
                    audio: false,
                });

                // Menghentikan kamera apabila modal sudah ditutup
                // sebelum proses pengaktifan kamera selesai
                if (cancelled) {
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }

                // Menghubungkan aliran kamera dengan elemen video
                // agar tampilan kamera muncul secara langsung
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }

            } catch {

                // Menampilkan pesan jika kamera gagal diakses
                // atau pengguna tidak memberikan izin kamera
                if (!cancelled) {
                    setError("Kamera tidak dapat diakses. Periksa izin kamera.");
                }
            }
        }

        // Menjalankan fungsi untuk mengaktifkan kamera
        void startCamera();

        // Cleanup: menghentikan kamera ketika modal ditutup
        // atau ketika pengguna sudah mengambil foto
        return () => {
            cancelled = true;

            // Menghentikan seluruh aliran media dari kamera
            stream?.getTracks().forEach((track) => track.stop());
        };

        // Menjalankan kembali useEffect ketika state photo berubah
    }, [photo]);


    // ==========================================
    // FUNGSI PENGAMBILAN FOTO SELFIE
    // ==========================================

    function takePhoto() {

        // Mengambil referensi elemen video kamera
        const video = videoRef.current;

        // Memastikan kamera tersedia dan sudah siap digunakan
        if (!video || !video.videoWidth) return;

        // Membuat elemen canvas sementara untuk menampung foto
        const canvas = document.createElement("canvas");

        // Menyesuaikan ukuran canvas dengan resolusi aktual kamera
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        // Mengambil context 2D untuk menggambar hasil kamera
        const context = canvas.getContext("2d");

        // Menghentikan proses jika context canvas tidak tersedia
        if (!context) return;

        // Mengambil satu frame dari video kamera
        // kemudian menggambarnya ke dalam canvas
        context.drawImage(video, 0, 0);

        // Mengubah gambar canvas menjadi format JPEG
        // dengan kualitas 85% untuk mengurangi ukuran foto
        // kemudian menyimpannya ke dalam state photo
        setPhoto(canvas.toDataURL("image/jpeg", 0.85));
    }

    // Fungsi untuk mengonfirmasi bahwa foto selfie akan digunakan
    function handleConfirmPhoto() {
        // Jika belum ada foto, proses dihentikan
        if (!photo) return;

        // Mengirim hasil foto ke komponen induk jika fungsi tersedia
        onConfirm?.(photo);
    }


    // ==========================================
    // TAMPILAN MODAL KAMERA ABSENSI
    // ==========================================

    return (

        // Overlay untuk menampilkan modal di tengah layar
        // dengan latar belakang hitam transparan
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">

            {/* Kontainer modal responsif untuk mobile, tablet, dan desktop */}
            <div className="w-full max-w-sm sm:max-w-md lg:max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-white p-4 sm:p-6 shadow-xl">

                {/* Judul modal dengan ukuran teks responsif */}
                <h2 className="mb-1 text-lg sm:text-xl font-semibold text-slate-900">
                    Verifikasi Selfie
                </h2>

                {/* Instruksi pengambilan foto untuk karyawan */}
                <p className="mb-4 text-sm text-slate-500">
                    Pastikan wajah terlihat jelas di dalam kamera.
                </p>

                {/* Menampilkan pesan apabila terjadi kesalahan kamera */}
                {error && (
                    <p className="mb-3 text-sm text-red-600">
                        {error}
                    </p>
                )}

                {/* ========================================== */}
                {/* AREA KAMERA RESPONSIF DAN PREVIEW SELFIE   */}
                {/* ========================================== */}

                {/* 
  Mobile menggunakan rasio persegi.
  Layar yang lebih lebar menggunakan rasio 4:3.
  Tinggi kamera dibatasi agar tidak memenuhi seluruh layar.
*/}
                <div className="relative aspect-square sm:aspect-[4/3] max-h-[50dvh] w-full overflow-hidden rounded-2xl bg-black">

                    {photo ? (

                        // Menampilkan preview foto setelah selfie diambil
                        <img
                            src={photo}
                            alt="Preview selfie"
                            className="h-full w-full object-cover"
                        />

                    ) : (

                        <>
                            {/* Menampilkan video kamera secara langsung */}
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                className="h-full w-full object-cover"
                            />

                            {/* Menempatkan bingkai wajah tepat di tengah kamera */}
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">

                                {/* 
          Bingkai oval responsif dengan rasio 3:4.
          Bentuk oval tetap proporsional pada berbagai ukuran layar.
        */}
                                <div
                                    className="h-[78%] aspect-[3/4] max-w-[70%] rounded-[50%] border-[3px] border-dashed border-white"
                                    style={{
                                        // Menggelapkan area di luar bingkai wajah
                                        boxShadow: "0 0 0 999px rgba(0, 0, 0, 0.4)",
                                    }}
                                />

                            </div>
                        </>

                    )}

                </div>

                {/* Instruksi otomatis sesuai kondisi kamera */}
                <p className="mt-3 text-center text-xs sm:text-sm text-slate-500">
                    {photo
                        ? "Pastikan hasil foto wajah terlihat jelas."
                        : "Posisikan wajah Anda di dalam bingkai oval."}
                </p>


                {/* ========================================== */}
                {/* TOMBOL AKSI KAMERA                         */}
                {/* ========================================== */}

                {/* ========================================== */}
                {/* TOMBOL AKSI KAMERA                         */}
                {/* ========================================== */}
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">

                    {/* Tombol untuk membatalkan dan menutup modal kamera */}
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-600"
                    >
                        Batal
                    </button>

                    {/* 
    Jika foto belum ada:
    tombol ini digunakan untuk mengambil foto.

    Jika foto sudah ada:
    tombol ini digunakan untuk mengambil ulang foto.
  */}
                    <button
                        type="button"
                        disabled={Boolean(error) && !photo}
                        onClick={photo ? () => setPhoto(null) : takePhoto}
                        className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
                    >
                        {photo ? "Foto Ulang" : "Ambil Foto"}
                    </button>

                    {/* 
    Tombol Gunakan Foto hanya aktif jika foto sudah tersedia.
    Untuk sementara tombol ini baru mengirim foto ke parent,
    belum menyimpan ke database atau storage.
  */}
                    <button
                        type="button"
                        onClick={handleConfirmPhoto}
                        disabled={!photo}
                        className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                        Gunakan Foto
                    </button>

                </div>
            </div>
        </div>
    );
}