"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "../context/LanguageContext";
import AttendanceCamera from "./attendance-camera";
// Mengimpor fungsi dan tipe data lokasi absensi
import {
  getAttendanceLocation,
  type AttendanceLocation,
} from "@/lib/attendance-location";
import {
  ArrowLeft,
  Bell,
  LogOut,
  CalendarDays,
  Clock3,
  CheckCircle2,
  XCircle,
  Plus,
  ClipboardList,
  CalendarCheck,
  BriefcaseBusiness,
  ChevronRight,
  FileText,
  UserCheck,
} from "lucide-react";

type LeaveRequest = {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
};


type LeaveRequestApiRecord = {
  id: string;
  type: "ANNUAL" | "SICK" | "PERSONAL" | "EMERGENCY";
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
};

function mapLeaveRequest(
  record: LeaveRequestApiRecord
): LeaveRequest {
  const leaveTypes = {
    ANNUAL: "Annual Leave",
    SICK: "Sick Leave",
    PERSONAL: "Personal Leave",
    EMERGENCY: "Emergency Leave",
  };

  const leaveStatuses = {
    PENDING: "Pending",
    APPROVED: "Approved",
    REJECTED: "Rejected",
  } as const;

  return {
    id: record.id,
    type: leaveTypes[record.type],
    startDate: record.startDate.slice(0, 10),
    endDate: record.endDate.slice(0, 10),
    days: record.days,
    reason: record.reason,
    status: leaveStatuses[record.status],
  };
}


type AttendanceRecord = {
  date: string;
  day: string;
  checkIn: string;
  checkOut: string;
  status: "Present" | "Late" | "Absent";
};


type AttendanceApiRecord = {
  attendanceDate: string;
  checkInAt: string;
  checkOutAt: string | null;
  status: "PRESENT" | "LATE" | "ABSENT";
};


function mapAttendance(record: AttendanceApiRecord): AttendanceRecord {
  // Ambil tanggal absensi tanpa pergeseran zona waktu
  const dateOnly = record.attendanceDate.slice(0, 10);
  const date = new Date(`${dateOnly}T00:00:00.000Z`);

  // Ubah waktu UTC dari database menjadi WIB
  const formatTime = (value: string) =>
    new Date(value).toLocaleTimeString("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });

  return {
    date: date.toLocaleDateString("en-GB", {
      timeZone: "UTC",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),

    day: date.toLocaleDateString("en-US", {
      timeZone: "UTC",
      weekday: "long",
    }),

    checkIn: formatTime(record.checkInAt),
    checkOut: record.checkOutAt
      ? formatTime(record.checkOutAt)
      : "--:--",

    status:
      record.status === "PRESENT"
        ? "Present"
        : record.status === "LATE"
          ? "Late"
          : "Absent",
  };
}


const initialAttendance: AttendanceRecord[] = [];

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-slate-700";

const formatDate = (date: string, language: "id" | "en") => {
  if (!date) return "-";

  return new Date(`${date}T00:00:00`).toLocaleDateString(
    language === "id" ? "id-ID" : "en-GB",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
};

function formatAttendanceDate(date: string, language: "id" | "en") {
  if (language === "en") return date;

  const months: Record<string, string> = {
    May: "Mei",
    Aug: "Agu",
    Sep: "Sep",
    Sept: "Sep",
    Oct: "Okt",
    Dec: "Des",
  };

  return date.replace(
    /\b(May|Aug|Sept|Sep|Oct|Dec)\b/g,
    (month) => months[month] ?? month
  );
}

export default function LeaveAttendancePage() {
  const { t, language } = useLanguage();
  const [view, setView] = useState<"attendance" | "request" | "history">(
    "attendance"
  );

  const [leaveType, setLeaveType] = useState("Annual Leave");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] =
    useState<"success" | "error">("error");
  const [messageDays, setMessageDays] = useState(0);

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [attendance, setAttendance] =
    useState<AttendanceRecord[]>(initialAttendance);


  useEffect(() => {
    let active = true;

    async function loadLeaveRequests() {
      try {
        // 1. Ambil riwayat cuti dari API
        const response = await fetch("/api/leave-requests");

        if (!response.ok) {
          throw new Error("Gagal mengambil pengajuan cuti");
        }

        // 2. Baca data dari Supabase
        const data: {
          leaveRequests: LeaveRequestApiRecord[];
        } = await response.json();

        // 3. Sesuaikan data dengan tampilan NEXUS
        if (active) {
          setLeaveRequests(
            data.leaveRequests.map(mapLeaveRequest)
          );
        }
      } catch (error) {
        console.error("Gagal memuat pengajuan cuti:", error);
      }
    }

    void loadLeaveRequests();

    return () => {
      active = false;
    };
  }, []);



  useEffect(() => {
    let active = true;

    async function loadAttendance() {
      try {
        const response = await fetch("/api/attendance");

        if (!response.ok) {
          throw new Error("Gagal mengambil data absensi");
        }

        const data: {
          attendances: AttendanceApiRecord[];
        } = await response.json();

        if (active) {
          setAttendance(data.attendances.map(mapAttendance));
        }
      } catch (error) {
        console.error("Gagal memuat absensi:", error);
      }
    }

    void loadAttendance();

    return () => {
      active = false;
    };
  }, []);


  // Mengatur tampilan check-in
  const [showCheckIn, setShowCheckIn] = useState(false);

  // Menyimpan jenis absensi yang sedang dilakukan karyawan
  // "check-in" untuk absen masuk
  // "check-out" untuk absen keluar
  // null berarti modal kamera sedang ditutup
  const [cameraAction, setCameraAction] = useState<
    "check-in" | "check-out" | null
  >(null);

  // Menyimpan sementara hasil selfie yang sudah dikonfirmasi karyawan
  // Foto dan jenis absensi disimpan sebelum dikirim ke server
  const [confirmedSelfie, setConfirmedSelfie] = useState<{
    photo: string;
    action: "check-in" | "check-out";
  } | null>(null);

  // Menyimpan status ketika proses Check-out sedang berjalan
  // Digunakan untuk mencegah pengguna menekan tombol berulang kali
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // Menyimpan status proses Check-in yang sedang berlangsung
  // Digunakan untuk menonaktifkan tombol selama pengiriman selfie
  const [isCheckingIn, setIsCheckingIn] = useState(false);

  // Menyimpan hasil pengambilan lokasi perangkat karyawan
  const [attendanceLocation, setAttendanceLocation] =
    useState<AttendanceLocation | null>(null);

  // Menyimpan status proses pengambilan lokasi
  const [isGettingLocation, setIsGettingLocation] =
    useState(false);

  // Menyimpan pesan kesalahan pengambilan lokasi
  const [locationError, setLocationError] =
    useState<string | null>(null);

  function showMessage(text: string, type: "success" | "error") {
    setMessage(text);
    setMessageType(type);
  }

  const pendingCount = leaveRequests.filter(
    (item) => item.status === "Pending"
  ).length;

  const approvedCount = leaveRequests.filter(
    (item) => item.status === "Approved"
  ).length;

  const presentCount = attendance.filter(
    (item) => item.status === "Present"
  ).length;

  const lateCount = attendance.filter(
    (item) => item.status === "Late"
  ).length;

  const leaveBalance = Math.max(
    0,
    12 -
    leaveRequests
      .filter(
        (item) =>
          item.type === "Annual Leave" &&
          (item.status === "Pending" || item.status === "Approved")
      )
      .reduce((total, item) => total + item.days, 0)
  );

  async function submitLeave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!reason.trim()) {
      showMessage("invalidReason", "error");
      return;
    }

    if (endDate < startDate) {
      showMessage("invalidDate", "error");
      return;
    }

    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);

    const days =
      Math.round((end.getTime() - start.getTime()) / 86400000) + 1;

    if (leaveType === "Annual Leave" && days > leaveBalance) {
      setMessageDays(leaveBalance);
      showMessage("insufficientLeaveBalance", "error");
      return;
    }


    try {
      // Kirim data formulir ke API
      const response = await fetch("/api/leave-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: leaveType,
          startDate,
          endDate,
          reason: reason.trim(),
        }),
      });

      const data: {
        leaveRequest?: LeaveRequestApiRecord;
        error?: string;
      } = await response.json();

      const savedRequest = data.leaveRequest;

      if (!response.ok || !savedRequest) {
        showMessage(
          data.error ?? "Gagal mengajukan cuti",
          "error"
        );
        return;
      }

      // Tampilkan data yang berhasil disimpan di Supabase
      setLeaveRequests((current) => [
        mapLeaveRequest(savedRequest),
        ...current,
      ]);

      showMessage("leaveSubmitSuccess", "success");

      // Kosongkan formulir
      setStartDate("");
      setEndDate("");
      setReason("");
      setView("history");
    } catch (error) {
      console.error("Gagal mengajukan cuti:", error);
      showMessage("Gagal menghubungi server", "error");
    }

  }


  // ==========================================
  // FUNGSI MEMULAI ABSENSI DENGAN LOKASI
  // ==========================================

  async function handleStartAttendance(
    action: "check-in" | "check-out"
  ) {

    // Mencegah proses absensi dijalankan berulang kali
    if (
      isGettingLocation ||
      isCheckingIn ||
      isCheckingOut ||
      cameraAction !== null
    ) return;

    // Membersihkan data lokasi dari percobaan sebelumnya
    setLocationError(null);
    setAttendanceLocation(null);

    // Mengaktifkan status pengambilan lokasi
    setIsGettingLocation(true);

    try {

      // Mengambil koordinat dan akurasi lokasi perangkat
      const location = await getAttendanceLocation();

      // Mengirim data lokasi ke backend untuk validasi Geofencing
      const response = await fetch("/api/attendance/location", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy,
          capturedAt: location.capturedAt,
        }),
      });

      // Membaca hasil validasi lokasi dari backend
      const result = await response.json();

      // Menangani kesalahan ketika API gagal memproses lokasi
      if (!response.ok) {
        throw new Error(
          result.error || "Gagal memvalidasi lokasi absensi."
        );
      }

      // Menghentikan proses jika lokasi tidak memenuhi aturan Geofencing
      if (result.allowed !== true) {
        throw new Error(
          result.message || "Lokasi tidak memenuhi aturan absensi."
        );
      }

      // Menyimpan lokasi setelah berhasil divalidasi oleh backend
      setAttendanceLocation(location);

      // Membuka kamera setelah lokasi dinyatakan valid
      setCameraAction(action);

    } catch (error) {

      // Menampilkan pesan apabila pengambilan lokasi gagal
      setLocationError(
        error instanceof Error
          ? error.message
          : "Gagal mendapatkan lokasi perangkat."
      );

    } finally {

      // Mengakhiri status pengambilan lokasi
      setIsGettingLocation(false);

    }
  }

  // ==========================================
  // FUNGSI KONFIRMASI FOTO SELFIE ABSENSI
  // ==========================================

  function handleConfirmSelfie(photo: string) {

    // Memastikan foto dan jenis absensi tersedia
    // serta tidak ada proses absensi yang sedang berjalan
    if (
      !photo ||
      !cameraAction ||
      isCheckingIn ||
      isCheckingOut
    ) return;

    // Menyimpan jenis absensi sebelum modal ditutup
    const action = cameraAction;

    // Menutup modal kamera setelah foto dikonfirmasi
    setCameraAction(null);

    // Menentukan proses absensi berdasarkan tombol yang dipilih
    if (action === "check-in") {

      // Mengirim foto selfie ke API Check-in
      void checkIn(photo);

    } else {

      // Mengirim foto selfie ke API Check-out
      void checkOut(photo);
    }
  }

  // ==========================================
  // FUNGSI CHECK-IN MENGGUNAKAN FOTO SELFIE
  // ==========================================

  async function checkIn(photo: string) {

    // Mencegah permintaan berulang saat absensi sedang diproses
    if (isCheckingIn || isCheckingOut) return;

    // Mengaktifkan status loading Check-in
    setIsCheckingIn(true);

    try {

      // 1. Mengubah data URL hasil kamera menjadi Blob
      const photoResponse = await fetch(photo);
      const photoBlob = await photoResponse.blob();

      // 2. Membuat FormData untuk mengirimkan file foto
      const formData = new FormData();

      // Menambahkan file selfie dengan nama field
      // yang sesuai dengan parameter pada API Check-in
      formData.append("selfie", photoBlob, "checkin-selfie.jpg");

      // 3. Mengirim foto selfie ke API Check-in
      const response = await fetch("/api/attendance", {
        method: "POST",
        body: formData,
      });

      const data: {
        attendance?: AttendanceApiRecord;
        error?: string;
      } = await response.json();

      // Tangani Check-in gagal
      if (!response.ok || !data.attendance) {
        if (response.status === 409) {
          showMessage("alreadyRecordedError", "error");
        } else {
          showMessage(
            data.error ?? "Gagal melakukan check-in",
            "error"
          );
        }
        return;
      }

      // Ubah hasil API ke format tampilan NEXUS
      const record = mapAttendance(data.attendance);

      // Perbarui riwayat menggunakan data dari Supabase
      setAttendance((current) => [
        record,
        ...current.filter((item) => item.date !== record.date),
      ]);

      setShowCheckIn(false);
      showMessage("checkInSuccess", "success");
    } catch (error) {

      // Menangani kesalahan ketika mengirim data ke server
      console.error("Gagal Check-in:", error);
      showMessage("Gagal menghubungi server", "error");

    } finally {

      // Mengakhiri status loading setelah proses selesai
      // Baik ketika Check-in berhasil maupun gagal
      setIsCheckingIn(false);
    }
  }



  // Fungsi untuk melakukan Check-out dengan menyertakan foto selfie
  async function checkOut(photo: string) {

    // Mencegah proses Check-out berjalan berulang kali
    if (isCheckingOut) return;

    // Menandakan bahwa proses Check-out sedang berlangsung
    setIsCheckingOut(true);

    try {

      // 1. Mengubah data URL hasil kamera menjadi Blob
      const photoResponse = await fetch(photo);
      const photoBlob = await photoResponse.blob();

      // 2. Membuat FormData untuk mengirim file foto ke server
      const formData = new FormData();

      // Menambahkan foto dengan nama field "selfie"
      // Nama field harus sesuai dengan yang dibaca oleh API
      formData.append("selfie", photoBlob, "checkout-selfie.jpg");

      // 3. Mengirim permintaan Check-out beserta foto selfie
      const response = await fetch("/api/attendance/checkout", {
        method: "POST",
        body: formData,
      });

      const data: {
        attendance?: AttendanceApiRecord;
        error?: string;
      } = await response.json();

      // 2. Tangani jika Check-out gagal
      if (!response.ok || !data.attendance) {
        if (response.status === 404) {
          showMessage("checkInFirstError", "error");
        } else if (response.status === 409) {
          showMessage("alreadyCheckedOutError", "error");
        } else {
          showMessage(
            data.error ?? "Gagal melakukan check-out",
            "error"
          );
        }
        return;
      }

      // 3. Ubah hasil database ke format UI NEXUS
      const record = mapAttendance(data.attendance);

      // 4. Perbarui jam Check-out pada riwayat absensi
      setAttendance((current) =>
        current.map((item) =>
          item.date === record.date ? record : item
        )
      );

      // 5. Tampilkan pesan berhasil
      showMessage("checkOutSuccess", "success");
    } catch (error) {

      // Menangani kesalahan ketika mengirim data ke server
      console.error("Gagal Check-out:", error);
      showMessage("Gagal menghubungi server", "error");

    } finally {

      // Mengakhiri status pemrosesan, baik berhasil maupun gagal
      // Agar tombol dapat digunakan kembali jika diperlukan
      setIsCheckingOut(false);
    }
  }



  async function cancelLeave(id: string) {
    try {
      // 1. Kirim permintaan hapus ke API
      const response = await fetch(
        `/api/leave-requests/${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      );

      const data: {
        message?: string;
        error?: string;
      } = await response.json();

      // 2. Tangani jika penghapusan gagal
      if (!response.ok) {
        showMessage(
          data.error ?? "Gagal menghapus pengajuan cuti",
          "error"
        );
        return;
      }

      // 3. Hapus dari tampilan setelah berhasil di Supabase
      setLeaveRequests((current) =>
        current.filter((item) => item.id !== id)
      );

      // 4. Tampilkan pesan berhasil
      showMessage("leaveRemovedSuccess", "success");
    } catch (error) {
      console.error("Gagal menghapus pengajuan:", error);
      showMessage("Gagal menghubungi server", "error");
    }
  }


  const todayRecord = attendance.find(
    (item) =>
      item.date ===
      new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
  );

  return (
    <main className="min-h-screen bg-slate-100">
      <div className="mx-auto min-h-screen w-full max-w-[480px] overflow-hidden bg-white shadow-sm">
        {/* Header */}
        <header className="flex items-center justify-between px-5 pb-4 pt-5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Back to home"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-900 transition hover:bg-slate-50"
            >
              <ArrowLeft size={18} />
            </Link>

            <Image
              src="/nexus.png"
              alt="NEXUS"
              width={120}
              height={40}
              className="h-10 w-auto object-contain"
            />
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label="Notifications"
              className="text-slate-900 hover:text-slate-600"
            >
              <Bell size={21} />
            </button>

            <Link
              href="/"
              aria-label="Logout"
              className="text-slate-900 hover:text-slate-600"
            >
              <LogOut size={21} />
            </Link>
          </div>
        </header>

        <div className="px-5 pb-8 pt-2">
          {/* Title */}
          <section className="mb-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-red-600">
              {t.leaveAttendance.section}
            </p>

            <h1 className="mt-2 text-[27px] font-bold leading-tight tracking-tight text-slate-950">
              {t.leaveAttendance.title}
            </h1>

            <p className="mt-1.5 text-xs leading-5 text-slate-500">
              {t.leaveAttendance.description}
            </p>
          </section>

          {/* Highlight */}
          <section className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 to-slate-700 p-5 text-white">
            <div className="relative z-10 max-w-[260px]">
              <p className="text-xs font-medium text-slate-300">
                {t.leaveAttendance.bannerLabel}
              </p>

              <h2 className="mt-1 text-xl font-bold">
                {t.leaveAttendance.bannerTitle}
              </h2>

              <p className="mt-1 text-[11px] leading-5 text-slate-300">
                {t.leaveAttendance.bannerDescription}
              </p>
            </div>

            <CalendarCheck
              size={110}
              strokeWidth={0.8}
              className="absolute -bottom-5 -right-4 rotate-[-12deg] text-white/10"
            />
          </section>

          {/* Leave balance */}
          <section className="mb-5 rounded-2xl border border-slate-100 bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500">{t.leaveAttendance.annualLeaveBalance}</p>
                <p className="mt-1 text-2xl font-bold text-slate-950">
                  {leaveBalance}{" "}
                  <span className="text-sm font-medium text-slate-500">
                    {t.leaveAttendance.daysLeft}
                  </span>
                </p>
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
                <CalendarDays size={22} />
              </div>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-slate-800 transition-all"
                style={{
                  width: `${Math.min(100, (leaveBalance / 12) * 100)}%`,
                }}
              />
            </div>

            <p className="mt-2 text-[10px] text-slate-500">
              {t.leaveAttendance.leaveAllowanceInfo}
            </p>
          </section>

          {/* Stats */}
          <section className="mb-6 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <p className="text-[10px] text-slate-500">{t.leaveAttendance.present}</p>
              <p className="mt-1 text-xl font-bold text-slate-950">
                {presentCount}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <p className="text-[10px] text-slate-500">{t.leaveAttendance.pending}</p>
              <p className="mt-1 text-xl font-bold text-slate-950">
                {pendingCount}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <p className="text-[10px] text-slate-500">{t.leaveAttendance.approved}</p>
              <p className="mt-1 text-xl font-bold text-slate-950">
                {approvedCount}
              </p>
            </div>
          </section>

          {/* Navigation */}
          <section className="mb-4 rounded-full bg-[#DEDEDE] p-1">
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: "attendance", label: t.leaveAttendance.attendanceTab },
                { id: "request", label: t.leaveAttendance.newLeaveTab },
                { id: "history", label: t.leaveAttendance.myRequestsTab },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setView(
                      item.id as "attendance" | "request" | "history"
                    );
                    setMessage("");
                  }}
                  className={`flex h-9 min-w-0 items-center justify-center rounded-full px-1 text-[10px] font-bold transition-all duration-200 ${view === item.id
                    ? "bg-white text-black shadow-sm"
                    : "text-black hover:bg-white/40"
                    }`}
                >
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </section>

          {message && (
            <div
              className={`mb-4 rounded-xl border px-3 py-2.5 text-xs font-medium ${messageType === "success"
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-red-200 bg-red-50 text-red-700"
                }`}
            >
              {message === "leaveSubmitSuccess"
                ? t.leaveAttendance.leaveSubmitSuccess
                : message === "checkInSuccess"
                  ? t.leaveAttendance.checkInSuccess
                  : message === "checkOutSuccess"
                    ? t.leaveAttendance.checkOutSuccess
                    : message === "leaveRemovedSuccess"
                      ? t.leaveAttendance.leaveRemovedSuccess
                      : message === "alreadyRecordedError"
                        ? t.leaveAttendance.alreadyRecordedError
                        : message === "checkInFirstError"
                          ? t.leaveAttendance.checkInFirstError
                          : message === "alreadyCheckedOutError"
                            ? t.leaveAttendance.alreadyCheckedOutError
                            : message === "invalidReason"
                              ? t.leaveAttendance.invalidReason
                              : message === "invalidDate"
                                ? t.leaveAttendance.invalidDate
                                : message === "insufficientLeaveBalance"
                                  ? t.leaveAttendance.insufficientLeaveBalance.replace(
                                    "{days}",
                                    String(messageDays)
                                  )
                                  : message}
            </div>
          )}

          {/* Attendance */}
          {view === "attendance" && (
            <section className="space-y-4">
              <div className="rounded-2xl border border-slate-100 bg-white p-4">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
                    <Clock3 size={20} />
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-slate-950">
                      {t.leaveAttendance.todaysAttendance}
                    </h2>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      {t.leaveAttendance.recordDailyCheckIn}
                    </p>
                  </div>
                </div>

                <div className="mb-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] text-slate-500">{t.leaveAttendance.checkInLabel}</p>
                    <p className="mt-1 text-lg font-bold text-slate-950">
                      {todayRecord?.checkIn ?? "--:--"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] text-slate-500">{t.leaveAttendance.checkOutLabel}</p>
                    <p className="mt-1 text-lg font-bold text-slate-950">
                      {todayRecord?.checkOut ?? "--:--"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleStartAttendance("check-in")}
                  // Menonaktifkan tombol jika sudah absen
                  // atau sedang melakukan proses absensi
                  disabled={
                    Boolean(todayRecord) ||
                    isCheckingIn ||
                    isCheckingOut ||
                    isGettingLocation
                  }
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  <UserCheck size={17} />
                  {/* Menampilkan teks tombol berdasarkan kondisi absensi */}
                  {isCheckingIn
                    ? "Memproses Check-in..."
                    : todayRecord
                      ? t.leaveAttendance.alreadyCheckedIn
                      : t.leaveAttendance.checkInButton}
                </button>


                <button
                  type="button"
                  onClick={() => void handleStartAttendance("check-out")}
                  // Menonaktifkan tombol jika belum Check-in,
                  // sudah Check-out, atau sedang memproses absensi
                  disabled={
                    !todayRecord ||
                    todayRecord.checkOut !== "--:--" ||
                    isCheckingOut ||
                    isCheckingIn ||
                    isGettingLocation
                  }
                  className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl bg-sky-600 px-4 py-3 text-sm font-bold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  <Clock3 size={17} />
                  {/* Menampilkan teks tombol sesuai status proses absensi */}
                  {isCheckingOut
                    ? "Memproses Check-out..."
                    : todayRecord?.checkOut && todayRecord.checkOut !== "--:--"
                      ? t.leaveAttendance.alreadyCheckedOut
                      : t.leaveAttendance.checkOutButton}
                </button>


                {/* Menampilkan informasi saat lokasi sedang diperoleh */}
                {isGettingLocation && (
                  <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-3">
                    <p className="text-center text-sm font-medium text-blue-700">
                      Sedang mendapatkan dan memvalidasi lokasi...
                    </p>
                  </div>
                )}

                {/* Menampilkan pesan apabila pengambilan lokasi gagal */}
                {locationError && (
                  <div
                    role="alert"
                    className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3"
                  >
                    <p className="text-center text-sm font-medium text-red-700">
                      {locationError}
                    </p>
                  </div>
                )}

                {/* Menampilkan informasi lokasi yang berhasil diperoleh */}
                {attendanceLocation && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                    <p className="text-center text-sm font-medium text-emerald-700">
                      Lokasi memenuhi aturan absensi
                    </p>

                    <p className="mt-1 text-center text-xs text-emerald-600">
                      Akurasi lokasi: {Math.round(attendanceLocation.accuracy)} meter
                    </p>
                  </div>
                )}

                {/* Menampilkan modal kamera sesuai jenis absensi yang dipilih */}
                {cameraAction !== null && (
                  <AttendanceCamera
                    // Menutup modal ketika karyawan menekan tombol Batal
                    onClose={() => setCameraAction(null)}

                    // Menerima hasil selfie ketika tombol Gunakan Foto ditekan
                    onConfirm={handleConfirmSelfie}
                  />
                )}

                {/* Menampilkan informasi bahwa selfie berhasil diterima halaman absensi */}
                {confirmedSelfie && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                    <p className="text-center text-xs font-medium text-emerald-700 sm:text-sm">
                      Foto selfie untuk{" "}
                      {confirmedSelfie.action === "check-in"
                        ? "Check-in"
                        : "Check-out"}{" "}
                      berhasil diterima. Absensi belum dikirim.
                    </p>
                  </div>
                )}

                {showCheckIn && (
                  <p className="mt-2 text-center text-[10px] text-slate-500">
                    {t.leaveAttendance.checkInPrototype}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-4">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-950">
                      {t.leaveAttendance.attendanceHistory}
                    </h2>
                    <p className="mt-1 text-[10px] text-slate-500">
                      {t.leaveAttendance.recentAttendance}
                    </p>
                  </div>

                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-[10px] font-bold text-slate-800">
                    {attendance.length}{" "}
                    {language === "en" && attendance.length === 1
                      ? "record"
                      : t.leaveAttendance.records}
                  </span>
                </div>

                <div className="space-y-3">
                  {attendance.map((item) => (
                    <article
                      key={item.date}
                      className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-700">
                          <CalendarDays size={18} />
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900">
                            {formatAttendanceDate(item.date, language)}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-500">
                            {t.leaveAttendance.weekdays[
                              item.day as keyof typeof t.leaveAttendance.weekdays
                            ] ?? item.day} · {item.checkIn} – {item.checkOut}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${item.status === "Present"
                          ? "bg-slate-100 text-slate-800"
                          : item.status === "Late"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-red-50 text-red-700"
                          }`}
                      >
                        {item.status === "Present"
                          ? t.leaveAttendance.present
                          : item.status === "Late"
                            ? t.leaveAttendance.late
                            : t.leaveAttendance.absent}
                      </span>
                    </article>
                  ))}
                </div>


              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-100 bg-white p-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-slate-800" />
                    <span className="text-xs font-semibold text-slate-700">
                      {t.leaveAttendance.present}
                    </span>
                  </div>
                  <p className="mt-2 text-xl font-bold text-slate-950">
                    {presentCount}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 bg-white p-3">
                  <div className="flex items-center gap-2">
                    <Clock3 size={16} className="text-amber-600" />
                    <span className="text-xs font-semibold text-slate-700">
                      {t.leaveAttendance.late}
                    </span>
                  </div>
                  <p className="mt-2 text-xl font-bold text-slate-950">
                    {lateCount}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* New Leave Request */}
          {view === "request" && (
            <section className="rounded-2xl border border-slate-100 bg-white">
              <div className="flex items-center gap-3 border-b border-slate-100 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
                  <BriefcaseBusiness size={20} />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-slate-950">
                    {t.leaveAttendance.leaveRequestTitle}
                  </h2>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {t.leaveAttendance.leaveRequestSubtitle}
                  </p>
                </div>
              </div>

              <form onSubmit={submitLeave} className="space-y-4 p-4">
                <div>
                  <label className={labelClass} htmlFor="leaveType">
                    {t.leaveAttendance.leaveTypeLabel}
                  </label>

                  <select
                    id="leaveType"
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value)}
                    className={inputClass}
                    required
                  >

                    <option value="Annual Leave">
                      {t.leaveAttendance.annualLeave}
                    </option>
                    <option value="Sick Leave">
                      {t.leaveAttendance.sickLeave}
                    </option>
                    <option value="Personal Leave">
                      {t.leaveAttendance.personalLeave}
                    </option>
                    <option value="Emergency Leave">
                      {t.leaveAttendance.emergencyLeave}
                    </option>

                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass} htmlFor="startDate">
                      {t.leaveAttendance.startDateLabel}
                    </label>

                    <input
                      id="startDate"
                      type="date"
                      value={startDate}
                      min={new Date().toLocaleDateString("en-CA")}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        if (endDate && e.target.value > endDate) {
                          setEndDate("");
                        }
                      }}
                      className={inputClass}
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="endDate">
                      {t.leaveAttendance.endDateLabel}
                    </label>

                    <input
                      id="endDate"
                      type="date"
                      value={endDate}
                      min={startDate || new Date().toLocaleDateString("en-CA")}
                      onChange={(e) => setEndDate(e.target.value)}
                      className={inputClass}
                      required
                    />
                  </div>
                </div>

                {startDate && endDate && endDate >= startDate && (
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">
                      {t.leaveAttendance.totalCalendarDays}
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-950">
                      {Math.round(
                        (new Date(`${endDate}T00:00:00`).getTime() -
                          new Date(`${startDate}T00:00:00`).getTime()) /
                        86400000
                      ) + 1}{" "}
                      {t.leaveAttendance.dayUnit}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      {t.leaveAttendance.calendarDaysInfo}
                    </p>
                  </div>
                )}

                <div>
                  <label className={labelClass} htmlFor="reason">
                    {t.leaveAttendance.reasonLabel}
                  </label>

                  <textarea
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t.leaveAttendance.reasonPlaceholder}
                    rows={4}
                    className="w-full resize-none rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                    required
                  />
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-start gap-2">
                    <FileText
                      size={16}
                      className="mt-0.5 shrink-0 text-slate-600"
                    />
                    <p className="text-[10px] leading-5 text-slate-600">
                      {t.leaveAttendance.leavePendingNotice}
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-700"
                >
                  <Plus size={17} />
                  {t.leaveAttendance.submitLeaveButton}
                </button>
              </form>
            </section>
          )}

          {/* My Requests */}
          {view === "history" && (
            <section>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-950">
                    {t.leaveAttendance.myLeaveRequests}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {t.leaveAttendance.trackApplicationStatus}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setView("request");
                    setMessage("");
                  }}
                  className="flex items-center gap-1 rounded-full bg-slate-900 px-3 py-2 text-[10px] font-bold text-white"
                >
                  <Plus size={14} />
                  {t.leaveAttendance.newRequestButton}
                </button>
              </div>

              {leaveRequests.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 py-12 text-center">
                  <ClipboardList
                    size={34}
                    className="mx-auto mb-3 text-slate-300"
                  />
                  <p className="text-sm font-semibold text-slate-700">
                    {t.leaveAttendance.noLeaveRequests}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {t.leaveAttendance.noLeaveRequestsDescription}
                  </p>

                  <button
                    type="button"
                    onClick={() => setView("request")}
                    className="mt-4 text-xs font-bold text-slate-900 underline"
                  >
                    {t.leaveAttendance.createRequest}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {leaveRequests.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
                            <CalendarDays size={20} />
                          </div>

                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-950">
                              {item.type === "Annual Leave"
                                ? t.leaveAttendance.annualLeave
                                : item.type === "Sick Leave"
                                  ? t.leaveAttendance.sickLeave
                                  : item.type === "Personal Leave"
                                    ? t.leaveAttendance.personalLeave
                                    : item.type === "Emergency Leave"
                                      ? t.leaveAttendance.emergencyLeave
                                      : item.type}
                            </h3>
                            <p className="mt-1 text-xs text-slate-500">
                              {item.days} {t.leaveAttendance.calendarDayUnit}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${item.status === "Approved"
                            ? "bg-emerald-50 text-emerald-700"
                            : item.status === "Rejected"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-700"
                            }`}
                        >
                          {item.status === "Pending"
                            ? t.leaveAttendance.pending
                            : item.status === "Approved"
                              ? t.leaveAttendance.approved
                              : t.leaveAttendance.rejected}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                        <div>
                          <p className="text-[10px] text-slate-500">
                            {t.leaveAttendance.historyStartDate}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-slate-800">
                            {formatDate(item.startDate, language)}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] text-slate-500">
                            {t.leaveAttendance.historyEndDate}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-slate-800">
                            {formatDate(item.endDate, language)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3">
                        <p className="text-[10px] text-slate-500">{t.leaveAttendance.historyReason}</p>
                        <p className="mt-1 break-words text-xs leading-5 text-slate-700">
                          {item.reason}
                        </p>
                      </div>

                      {item.status === "Pending" && (
                        <button
                          type="button"
                          onClick={() => {
                            const confirmed = window.confirm(
                              t.leaveAttendance.confirmRemoveRequest
                            );

                            if (confirmed) {
                              cancelLeave(item.id);
                            }
                          }}
                          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          <XCircle size={15} />
                          {t.leaveAttendance.removeRequest}
                        </button>
                      )}

                      <div className="mt-3 flex items-center justify-end gap-1 text-[10px] text-slate-400">
                        <span>{t.leaveAttendance.requestDetails}</span>
                        <ChevronRight size={13} />
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Footer */}
          <footer className="mt-8 border-t border-slate-100 pt-4 text-center">
            <p className="text-[10px] text-slate-400">
              NEXUS · Employees Operations Portal
            </p>
          </footer>
        </div>
      </div>
    </main>
  );
}