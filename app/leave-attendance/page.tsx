"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useLanguage } from "../context/LanguageContext";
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
  "h-11 w-full rounded-xl border border-border bg-input px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-foreground";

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


  const [showCheckIn, setShowCheckIn] = useState(false);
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

  
async function checkIn() {
  try {
    // Kirim permintaan Check-in ke API
    const response = await fetch("/api/attendance", {
      method: "POST",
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
    console.error("Gagal Check-in:", error);
    showMessage("Gagal menghubungi server", "error");
  }
}


  

async function checkOut() {
  try {
    // 1. Kirim permintaan Check-out ke server
    const response = await fetch("/api/attendance/checkout", {
      method: "POST",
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
    console.error("Gagal Check-out:", error);
    showMessage("Gagal menghubungi server", "error");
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
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto min-h-screen w-full max-w-[480px] overflow-hidden bg-background shadow-sm">
        
        {/* Header */}
        <header className="flex items-center justify-between px-5 pb-4 pt-5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Back to home"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-foreground hover:bg-secondary">
              <ArrowLeft size={18} />
            </Link>

            <Image
              src="/nexus.png"
              alt="NEXUS"
              width={120}
              height={40}
            className="home-logo h-10 w-auto object-contain"
            />
          </div>
        </header>

        <div className="px-5 pb-8 pt-2">
          {/* Title */}
          <section className="mb-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-red-600">
               {t.leaveAttendance.section}
            </p>

            <h1 className="mt-2 text-[27px] font-bold leading-tight tracking-tight text-foreground">
              {t.leaveAttendance.title}
            </h1>

            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
              {t.leaveAttendance.description}
            </p>
          </section>

          {/* Leave balance */}
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{t.leaveAttendance.annualLeaveBalance}</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {leaveBalance}{" "}
                  <span className="text-sm font-medium text-muted-foreground">
                    {t.leaveAttendance.daysLeft}
                  </span>
                </p>
              </div>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-slate-800 transition-all"
                style={{
                  width: `${Math.min(100, (leaveBalance / 12) * 100)}%`,
                }}
              />
            </div>

            <p className="mt-2 text-[10px] text-muted-foreground">
              {t.leaveAttendance.leaveAllowanceInfo}
            </p>
         

          {/* Stats */}
          <section className="mt-2 mb-3 grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-border bg-secondary p-3">
              <p className="text-[10px] text-muted-foreground">{t.leaveAttendance.present}</p>
              <p className="mt-1 text-xl font-bold text-foreground">
                {presentCount}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-secondary p-3">
              <p className="text-[10px] text-muted-foreground">{t.leaveAttendance.pending}</p>
              <p className="mt-1 text-xl font-bold text-foreground">
                {pendingCount}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-secondary p-3">
              <p className="text-[10px] text-muted-foreground">{t.leaveAttendance.approved}</p>
              <p className="mt-1 text-xl font-bold text-foreground">
                {approvedCount}
              </p>
            </div>
          </section>

          {/* Navigation */}
          <section className="mb-3 rounded-full border border-border bg-secondary p-1">
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: "attendance", label: t.leaveAttendance.attendanceTab},
                { id: "request", label: t.leaveAttendance.newLeaveTab},
                { id: "history", label: t.leaveAttendance.myRequestsTab},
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
                    className={`flex h-9 min-w-0 items-center justify-center rounded-full px-1 text-[10px] font-bold transition-all duration-200 ${
                      view === item.id
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-card/50"
                    }`}
                >
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </section>

          {message && (
            <div
              className={`mb-3 rounded-lg border px-3 py-2.5 text-xs font-medium ${
                messageType === "success"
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
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-foreground">
                    <Clock3 size={20} />
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-foreground">
                      {t.leaveAttendance.todaysAttendance}
                    </h2>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      {t.leaveAttendance.recordDailyCheckIn}
                    </p>
                  </div>
                </div>

                <div className="mb-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-secondary p-3">
                    <p className="text-[10px] text-muted-foreground">{t.leaveAttendance.checkInLabel}</p>
                    <p className="mt-1 text-lg font-bold text-foreground">
                      {todayRecord?.checkIn ?? "--:--"}
                    </p>
                  </div>

                  <div className="rounded-lg bg-secondary p-3">
                    <p className="text-[10px] text-muted-foreground">{t.leaveAttendance.checkOutLabel}</p>
                    <p className="mt-1 text-lg font-bold text-foreground">
                      {todayRecord?.checkOut ?? "--:--"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={checkIn}
                  disabled={Boolean(todayRecord)}
                  className="flex min-h-7 w-full items-center justify-center gap-1.5 rounded-full bg-[#0095DA] px-3 py-2 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#007AB8] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <UserCheck size={17} />
                  {todayRecord
                    ? t.leaveAttendance.alreadyCheckedIn
                    : t.leaveAttendance.checkInButton}
                </button>
                
                <button
                  type="button"
                  onClick={checkOut}
                  disabled={!todayRecord || todayRecord.checkOut !== "--:--"}
                  className="mt-2 flex min-h-7 w-full items-center justify-center gap-1.5 rounded-full bg-[#0095DA] px-3 py-2 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#007AB8] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Clock3 size={17} />
                  {todayRecord?.checkOut && todayRecord.checkOut !== "--:--"
                  ? t.leaveAttendance.alreadyCheckedOut
                  : t.leaveAttendance.checkOutButton}
                </button>

                {showCheckIn && (
                  <p className="mt-1text-center text-[10px] text-muted-foreground">
                    {t.leaveAttendance.checkInPrototype}
                  </p>
                )}
              </div>

              <div className="rounded-lg mb-3 border border-border bg-card p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-foreground">
                      {t.leaveAttendance.attendanceHistory}
                    </h2>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {t.leaveAttendance.recentAttendance}
                    </p>
                  </div>

                  <span className="rounded-full bg-secondary px-3 py-1.5 text-[10px] font-bold text-foreground">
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
                      className="flex items-center justify-between gap-2 border-b border-border pb-3 last:border-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground">
                          <CalendarDays size={18} />
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs font-bold text-foreground">
                            {formatAttendanceDate(item.date, language)}
                          </p>
                          <p className="mt-1 text-[10px] text-muted-foreground">
                            {t.leaveAttendance.weekdays[
                            item.day as keyof typeof t.leaveAttendance.weekdays
                          ] ?? item.day} · {item.checkIn} – {item.checkOut}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${
                          item.status === "Present"
                            ? "bg-secondary text-foreground"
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
                <div className="rounded-lg border border-border bg-card p-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-foreground" />
                    <span className="text-xs font-semibold text-foreground">
                      {t.leaveAttendance.present}
                    </span>
                  </div>
                  <p className="mt-2 text-xl font-bold text-foreground">
                    {presentCount}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center gap-2">
                    <Clock3 size={16} className="text-amber-600" />
                    <span className="text-xs font-semibold text-foreground">
                      {t.leaveAttendance.late}
                    </span>
                  </div>
                  <p className="mt-2 text-xl font-bold text-foreground">
                    {lateCount}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* New Leave Request */}
          {view === "request" && (
            <section className="rounded-lg border border-border bg-card">
              <div className="flex items-center gap-3 border-b border-border p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-foreground">
                  <BriefcaseBusiness size={20} />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-foreground">
                    {t.leaveAttendance.leaveRequestTitle}
                  </h2>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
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
                    className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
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
                      className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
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
                      className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                      required
                    />
                  </div>
                </div>

                {startDate && endDate && endDate >= startDate && (
                  <div className="rounded-lg bg-secondary p-3">
                    <p className="text-xs text-muted-foreground">
                      {t.leaveAttendance.totalCalendarDays}
                    </p>
                    <p className="mt-1 text-sm font-bold text-foreground">
                      {Math.round(
                        (new Date(`${endDate}T00:00:00`).getTime() -
                          new Date(`${startDate}T00:00:00`).getTime()) /
                          86400000
                      ) + 1}{" "}
                      {t.leaveAttendance.dayUnit}
                    </p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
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
                    className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                    required
                  />
                </div>

                <div className="rounded-lg border border-border bg-secondary p-3">
                  <div className="flex items-start gap-2">
                    <FileText
                      size={16}
                      className="mt-0.5 shrink-0 text-muted-foreground"
                    />
                    <p className="text-[10px] leading-5 text-muted-foreground">
                      {t.leaveAttendance.leavePendingNotice}
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  className="flex min-h-7 w-full items-center justify-center gap-1.5 rounded-full bg-[#0095DA] px-3 py-2 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#007AB8] disabled:cursor-not-allowed disabled:opacity-60"
                                  
                >
                  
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
                  <h2 className="text-base font-bold text-foreground">
                    {t.leaveAttendance.myLeaveRequests}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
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
                <div className="rounded-lg border border-dashed border-border py-12 text-center">
                  <ClipboardList
                    size={34}
                    className="mx-auto mb-3 text-slate-300"
                  />
                  <p className="text-sm font-semibold text-foreground">
                    {t.leaveAttendance.noLeaveRequests}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t.leaveAttendance.noLeaveRequestsDescription}
                  </p>

                  <button
                    type="button"
                    onClick={() => setView("request")}
                    className="mt-4 text-xs font-bold text-foreground underline"
                  >
                    {t.leaveAttendance.createRequest}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {leaveRequests.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-lg border border-border bg-card p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground">
                            <CalendarDays size={20} />
                          </div>

                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-foreground">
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
                            <p className="mt-1 text-xs text-muted-foreground">
                              {item.days} {t.leaveAttendance.calendarDayUnit}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${
                            item.status === "Approved"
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

                      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-secondary p-3">
                        <div>
                          <p className="text-[10px] text-muted-foreground">
                            {t.leaveAttendance.historyStartDate}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-foreground">
                            {formatDate(item.startDate, language)}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] text-muted-foreground">
                            {t.leaveAttendance.historyEndDate}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-foreground">
                            {formatDate(item.endDate, language)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3">
                        <p className="text-[10px] text-muted-foreground">{t.leaveAttendance.historyReason}</p>
                        <p className="mt-1 break-words text-xs leading-5 text-foreground">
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
                          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-border py-2.5 text-xs font-semibold text-foreground transition hover:bg-secondary"
                        >
                          <XCircle size={15} />
                          {t.leaveAttendance.removeRequest}
                        </button>
                      )}

                      <div className="mt-3 flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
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
          <footer className="mt-8 border-t border-border pt-4 text-center">
            <p className="text-[10px] text-muted-foreground">
              NEXUS · Employees Operations Portal
            </p>
          </footer>
        </div>
      </div>
    </main>
  );
}