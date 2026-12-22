"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CarFront,
  Plane,
  CalendarDays,
  Clock3,
  MapPin,
  ChevronDown,
  ChevronRight,
  CalendarCheck,
  CheckCircle2,
  UserRound,
  Navigation,
} from "lucide-react";

type ScheduleItem = {
  id: string;
  type: "Vehicle" | "Travel";
  title: string;
  date: string;
  day: string;
  month: string;
  year: string;
  time: string;
  location: string;
  description: string;
  vehicle?: string;
  driver?: string;
  destination?: string;
  status: "Approved" | "Completed";
};

const schedules: ScheduleItem[] = [
  {
    id: "SCH-2026-001",
    type: "Vehicle",
    title: "Booking Kendaraan",
    date: "02 November 2026",
    day: "02",
    month: "NOV",
    year: "2026",
    time: "08.00 - 12.00 WIB",
    location: "Bandar Lampung",
    description: "Kunjungan kerja ke kantor cabang.",
    vehicle: "Mitsubishi Xpander",
    driver: "Budi Santoso",
    destination: "Kantor Cabang Lampung",
    status: "Approved",
  },
  {
    id: "SCH-2026-002",
    type: "Travel",
    title: "Perjalanan Dinas",
    date: "05 November 2026",
    day: "05",
    month: "NOV",
    year: "2026",
    time: "06.00 - 18.00 WIB",
    location: "Bandar Lampung - Jakarta",
    description: "Koordinasi dan rapat operasional.",
    destination: "Kantor Pusat Jakarta",
    status: "Approved",
  },
  {
    id: "SCH-2026-003",
    type: "Vehicle",
    title: "Booking Kendaraan",
    date: "26 Oktober 2026",
    day: "26",
    month: "OKT",
    year: "2026",
    time: "09.00 - 15.00 WIB",
    location: "Bandar Lampung",
    description: "Kunjungan operasional.",
    vehicle: "Toyota Avanza",
    driver: "Andi Saputra",
    destination: "Area Operasional Lampung",
    status: "Completed",
  },
];

const filters = [
  { id: "All", label: "Semua" },
  { id: "Vehicle", label: "Kendaraan" },
  { id: "Travel", label: "Perjalanan" },
] as const;

export default function MySchedulePage() {
  const [filter, setFilter] = useState<
    "All" | "Vehicle" | "Travel"
  >("All");

  const [activeTab, setActiveTab] = useState<
    "Upcoming" | "Completed"
  >("Upcoming");

  const [expandedId, setExpandedId] = useState<string | null>(
    null
  );

  const upcoming = schedules.filter(
    (item) => item.status === "Approved"
  );

  const completed = schedules.filter(
    (item) => item.status === "Completed"
  );

  const visibleSchedules = (
    activeTab === "Upcoming" ? upcoming : completed
  ).filter(
    (item) => filter === "All" || item.type === filter
  );

  const IconForType = ({ type }: { type: ScheduleItem["type"] }) => {
    return type === "Vehicle" ? (
      <CarFront size={21} />
    ) : (
      <Plane size={21} />
    );
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto min-h-screen w-full max-w-[480px] overflow-hidden bg-background shadow-sm">

        {/* Header */}
        <header className="flex items-center justify-between px-5 pb-4 pt-5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Kembali ke Home"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-foreground transition hover:bg-secondary"
            >
              <ArrowLeft size={18} />
            </Link>

            <img
              src="/nexus.png"
              alt="NEXUS"
             className="home-logo h-10 w-auto object-contain"
            />
          </div>
        </header>

        <div className="px-5 pb-8 pt-2">

          {/* Title */}
          <section className="mb-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-red-600">
              Employee Services
            </p>

            <h1 className="mt-2 text-[27px] font-bold leading-tight tracking-tight text-foreground">
              My Schedule
            </h1>

            <p className="mt-1.5 max-w-[310px] text-[12px] leading-[1.3] text-foreground">
              Kelola dan pantau jadwal kendaraan serta perjalanan dinas Anda.
            </p>
          </section>

          {/* Tabs */}
          <section className="mb-5 rounded-full bg-secondary p-1">
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("Upcoming");
                  setExpandedId(null);
                }}
                className={`h-9 rounded-full text-xs font-bold transition ${
                  activeTab === "Upcoming"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground"
                }`}
              >
                Mendatang
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("Completed");
                  setExpandedId(null);
                }}
                className={`h-9 rounded-full text-xs font-bold transition ${
                  activeTab === "Completed"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground"
                }`}
              >
                Selesai 
              </button>
            </div>
          </section>

          {/* Category Filter */}
          <section className="mb-5">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              Kategori Jadwal
            </p>

            <div className="flex gap-2">
              {filters.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setFilter(item.id);
                    setExpandedId(null);
                  }}
                  className={`rounded-full border px-4 py-2 text-[10px] font-semibold transition ${
                    filter === item.id
                      ? "border-sky-700 bg-sky-700 text-white"
                      : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>

          {/* Schedule List */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  {activeTab === "Upcoming"
                    ? "Jadwal Mendatang"
                    : "Riwayat Jadwal"}
                </h2>

                <p className="mt-1 text-xs text-muted-foreground">
                  {activeTab === "Upcoming"
                    ? "Jadwal yang telah disetujui."
                    : "Daftar kegiatan yang telah selesai."}
                </p>
              </div>

              <span className="rounded-full bg-sky-50 px-3 py-1.5 text-[10px] font-bold text-sky-700">
                {visibleSchedules.length} Jadwal
              </span>
            </div>

            {visibleSchedules.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border py-12 text-center">
                <CalendarDays
                  size={35}
                  className="mx-auto mb-3 text-muted-foreground"
                />

                <p className="text-sm font-semibold text-muted-foreground">
                  Belum ada jadwal
                </p>

                <p className="mt-1 px-5 text-xs leading-5 text-muted-foreground">
                  Jadwal yang sudah disetujui akan ditampilkan di sini.
                </p>

                <Link
                  href="/my-request"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-sky-700"
                >
                  Lihat My Request
                  <ChevronRight size={14} />
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleSchedules.map((item) => {
                  const expanded = expandedId === item.id;

                  return (
                    <article
                      key={item.id}
                      className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(
                            expanded ? null : item.id
                          )
                        }
                        aria-expanded={expanded}
                        className="w-full p-3.5 text-left transition hover:bg-secondary/70"
                      >
                        <div className="flex gap-3">

                          {/* Date */}
                          <div className="flex h-[70px] w-[58px] shrink-0 flex-col items-center justify-center rounded-xl border border-border bg-secondary">
                            <span className="text-[10px] font-bold tracking-wider text-sky-700">
                              {item.month}
                            </span>

                            <span className="mt-0.5 text-2xl font-bold leading-none text-foreground">
                              {item.day}
                            </span>

                            <span className="mt-1 text-[9px] text-muted-foreground">
                              {item.year}
                            </span>
                          </div>

                          {/* Information */}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="text-sm font-bold text-foreground">
                                  {item.title}
                                </h3>

                                <p className="mt-1 text-[10px] text-muted-foreground">
                                  {item.id}
                                </p>
                              </div>

                              <span className="shrink-0 rounded-full bg-emerald-950/40 px-2 py-1 text-[9px] font-bold text-emerald-300">
                                {item.status === "Approved"
                                  ? "Approved"
                                  : "Selesai"}
                              </span>
                            </div>

                            <div className="mt-3 space-y-1.5">
                              <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                <Clock3 size={12} className="shrink-0" />
                                {item.time}
                              </p>

                              <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                <MapPin size={12} className="shrink-0" />
                                <span className="truncate">
                                  {item.location}
                                </span>
                              </p>
                            </div>
                          </div>

                          <ChevronDown
                            size={16}
                            className={`mt-1 shrink-0 text-muted-foreground transition-transform ${
                              expanded ? "rotate-180" : ""
                            }`}
                          />
                        </div>
                      </button>

                      {/* Details */}
                      {expanded && (
                        <div className="border-t border-border bg-secondary/60 p-4">
                          <div className="mb-4 flex items-center gap-2">
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-950/40 text-sky-300">
                              <IconForType type={item.type} />
                            </span>

                            <div>
                              <p className="text-xs font-bold text-foreground">
                                Detail Jadwal
                              </p>

                              <p className="text-[10px] text-muted-foreground">
                                {item.date}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <div>
                              <p className="text-[10px] text-muted-foreground">
                                Keperluan
                              </p>
                              <p className="mt-1 text-xs font-medium text-muted-foreground">
                                {item.description}
                              </p>
                            </div>

                            <div>
                              <p className="text-[10px] text-muted-foreground">
                                Tujuan
                              </p>
                              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-foreground">
                                <Navigation size={13} className="text-sky-700" />
                                {item.destination}
                              </p>
                            </div>

                            {item.vehicle && (
                              <div>
                                <p className="text-[10px] text-muted-foreground">
                                  Kendaraan
                                </p>
                                <p className="mt-1 text-xs font-medium text-foreground">
                                  {item.vehicle}
                                </p>
                              </div>
                            )}

                            {item.driver && (
                              <div>
                                <p className="text-[10px] text-muted-foreground">
                                  Pengemudi
                                </p>
                                <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-foreground">
                                  <UserRound size={13} />
                                  {item.driver}
                                </p>
                              </div>
                            )}

                            <div>
                              <p className="text-[10px] text-muted-foreground">
                                Status
                              </p>
                              <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                                <CheckCircle2 size={14} />
                                {item.status === "Approved"
                                  ? "Pengajuan telah disetujui"
                                  : "Kegiatan telah selesai"}
                              </p>
                            </div>
                          </div>

                          <Link
                            href="/my-request"
                            className="mt-5 flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card text-xs font-bold text-muted-foreground transition hover:bg-secondary"
                          >
                            Lihat Pengajuan
                            <ChevronRight size={14} />
                          </Link>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Footer */}
          <footer className="mt-8 border-t border-border pt-4 text-center">
            <p className="text-[10px] text-muted-foreground">
              NEXUS · Employees Operations Portal · PLN Icon Plus
            </p>
          </footer>

        </div>
      </div>
    </main>
  );
}
