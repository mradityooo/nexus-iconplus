"use client";
import SubmitSpinner from "@/components/SubmitSpinner";
import { useLanguage } from "../context/LanguageContext";
import { useEffect, useState } from "react";
import Link from "next/link";
import VehiclePicker from "@/components/vehicle-picker";
import {
  ArrowLeft,
  RotateCw,
  CarFront,
  MapPin,
  Search,
} from "lucide-react";

type Vehicle = {
  id: string;
  name: string;
  plateNumber: string;
  vehicleCode: string;
  vehicleType: string | null;
  availabilityStatus: "AVAILABLE" | "PENDING" | "BOOKED";
  bookedBy: string | null;
};

type Reservation = {
  id: string;
  startAt: string;
  endAt: string;
  destination: string;
  purpose: string;
  status: string;
  needsDriver: boolean;
  driver: {
    fullName: string;
  } | null;
  vehicle: {
    name: string;
    plateNumber: string;
  };
  createdAt: string;
};

function getTodayLocal() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function VehicleReservationPage() {
  const {t} = useLanguage();
  
  const [usageDate, setUsageDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [destination, setDestination] = useState("");
  const [searched, setSearched] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [activeTab, setActiveTab] = useState<"book" | "history">("book");
  const [needsDriver, setNeedsDriver] = useState(false);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState("");

  // Data kendaraan dan driver dari database
  const [searchResults, setSearchResults] = useState<Vehicle[]>([]);
  const [searching, setSearching] = useState(false);

  // Status loading dan error
  const [fetchError, setFetchError] = useState("");

  const [usageTime, setUsageTime] = useState("08:00");
  const [returnTime, setReturnTime] = useState("17:00");
  const [purpose, setPurpose] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const displayedVehicles = searched ? searchResults : [];
  const totalReservations = reservations.length;

  const pendingReservations = reservations.filter(
    (item) => item.status === "PENDING"
  ).length;

  const approvedReservations = reservations.filter(
    (item) => item.status === "APPROVED"
  ).length;

  const selectedVehicleData = displayedVehicles.find(
    (vehicle) => vehicle.id === selectedVehicle
  );

  async function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFetchError("");
    setSubmitError("");
    setSelectedVehicle(null);

    if (!usageDate || !returnDate || !usageTime || !returnTime) {
      setFetchError("Tanggal dan waktu penggunaan/pengembalian wajib diisi.");
      return;
    }

    // Aplikasi menggunakan waktu lokal WIB (UTC+7).
    const startAt = new Date(`${usageDate}T${usageTime}:00+07:00`);
    const endAt = new Date(`${returnDate}T${returnTime}:00+07:00`);

    if (
      Number.isNaN(startAt.getTime()) ||
      Number.isNaN(endAt.getTime()) ||
      endAt <= startAt
    ) {
      setFetchError("Waktu pengembalian harus setelah waktu penggunaan.");
      return;
    }

    if (startAt <= new Date()) {
      setFetchError("Waktu penggunaan harus berada di masa depan.");
      return;
    }

    const params = new URLSearchParams({
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
    });

    setSearching(true);

    try {
      const vehicleResponse = await fetch(
        `/api/vehicles/availability?${params.toString()}`,
        { cache: "no-store" }
      );

      const vehicleResult = await vehicleResponse.json();

      if (!vehicleResponse.ok) {
        throw new Error(
          vehicleResult.message || "Gagal mencari kendaraan."
        );
      }

      setSearchResults(vehicleResult.data ?? []);
      setSearched(true);
    } catch (error) {
      setSearchResults([]);
      setFetchError(
        error instanceof Error
          ? error.message
          : "Gagal mencari ketersediaan kendaraan."
      );
    } finally {
      setSearching(false);
    }
  }

  async function handleReservation() {
    if (!selectedVehicleData) {
      setSubmitError("Silakan pilih kendaraan terlebih dahulu.");
      return;
    }

    if (!usageDate || !returnDate || !usageTime || !returnTime) {
      setSubmitError("Tanggal dan waktu reservasi wajib diisi.");
      return;
    }

    if (!destination.trim() || !purpose.trim()) {
      setSubmitError("Destination dan Purpose wajib diisi.");
      return;
    }

    // Menggunakan zona waktu Indonesia (UTC+7)
    const startAt = new Date(`${usageDate}T${usageTime}:00+07:00`);
    const endAt = new Date(`${returnDate}T${returnTime}:00+07:00`);

    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      setSubmitError("Tanggal atau waktu tidak valid.");
      return;
    }

    if (startAt <= new Date()) {
      setSubmitError("Waktu penggunaan harus berada di masa depan.");
      return;
    }

    if (endAt <= startAt) {
      setSubmitError("Waktu pengembalian harus setelah waktu penggunaan.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");

    try {
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vehicleId: selectedVehicleData.id,
          needsDriver,
          startAt: startAt.toISOString(),
          endAt: endAt.toISOString(),
          destination: destination.trim(),
          purpose: purpose.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengajukan reservasi.");
      }

      await new Promise((resolve) => setTimeout(resolve, 700));

      setShowConfirmation(true);
      setSelectedVehicle(null);
      setSearched(false);
      fetchReservationHistory();

    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengajukan reservasi."
      );
    } finally {
      setSubmitting(false);
    }  
  }

  const inputClass =
    "h-10 w-full rounded-md border border-border bg-input px-2.5 text-xs text-foreground outline-none transition focus:border-red-400 focus:ring-2 focus:ring-red-100";

  const labelClass =
    "mb-1.5 block text-[11px] font-semibold text-muted-foreground";

  useEffect(() => {
  if (!showConfirmation) return;

  const timer = window.setTimeout(() => {
    setShowConfirmation(false);
  }, 1400);

  return () => window.clearTimeout(timer);
  }, [showConfirmation]);

  async function fetchReservationHistory() {
    setLoadingHistory(true);
    setHistoryError("");

    try {
      const response = await fetch("/api/reservations", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal mengambil riwayat reservasi."
        );
      }

      setReservations(result.data ?? []);
    } catch (error) {
      setHistoryError(
        error instanceof Error
          ? error.message
          : "Gagal mengambil riwayat reservasi."
      );
    } finally {
      setLoadingHistory(false);
    }
  }

  return (
  <main className="vehicle-reservation-page min-h-screen bg-background text-foreground">
    <div className="mx-auto min-h-screen w-full max-w-[480px] overflow-hidden bg-background">

        {/* Header */}
         <header className="flex items-center justify-between bg-background px-5 pb-4 pt-5">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Back to Home"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-foreground transition hover:bg-secondary"
            >
              <ArrowLeft size={18} />
            </Link>
          <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/nexus.png"
            alt="NEXUS"
            className="home-logo h-10 w-auto object-contain"
          />
          </div>
            </div>
        </header>

        <div className="px-5 pb-8 pt-2">
          {/* Page title */}
          <section className="mb-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0px] text-red-600">
                {t.operationalServices}
            </p>

            <h1 className="mt-2 text-[27px] font-bold leading-[1.2] tracking-[-1px]">
                {t.vehicleReservationTitle}
            </h1>

            <p className="mt-1.5 max-w-[310px] text-[12px] leading-[1] text-muted-foreground">
               {t.vehicleReservationDescription}
            </p>
         </section>

        {/* Reservation Tabs */}
        <div className="mb-3 rounded-full bg-secondary p-1">
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("book")}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-all duration-200 ${
                activeTab === "book"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-card/40"
              }`}
            >
              Book
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("history");
                fetchReservationHistory();
              }}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-all duration-200 ${
                activeTab === "history"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-card/40"
              }`}
            >
              Summary History
            </button>
          </div>
        </div>

        {activeTab === "book" && (
          <>
            {/* Search form */}
            <section className="rounded-lg border border-border/60 bg-card px-4 py-3.5">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-xs font-bold text-foreground">
                  {t.findavailablevehicle}
                </h2>
                <Search size={15} className="text-muted-foreground" />
              </div>

              <div className="mb-3 h-px bg-slate-400" />

              <form onSubmit={handleSearch} className="space-y-3">
                {/* Date */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-4">
                  <div>
                    <label className={labelClass} htmlFor="usageDate">
                      {t.usageDate} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="usageDate"
                      type="date"
                      value={usageDate}
                      onChange={(e) => setUsageDate(e.target.value)}
                      className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="returnDate">
                      {t.returnDate} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="returnDate"
                      type="date"
                      value={returnDate}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                      required
                    />
                  </div>
                </div>

                {/* Destination */}
                <div>
                  <label className={labelClass} htmlFor="destination">
                    {t.destination} <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <MapPin
                      size={13}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      id="destination"
                      type="text"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder={t.enterlocation}
                      className="w-full min-w-0 rounded-md border border-border bg-card py-2 pl-7 pr-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                      required
                    />
                  </div>
                </div>

                {/* Driver Requirement */}
                <div>
                  <label className={labelClass}>
                    Driver Requirement <span className="text-red-600">*</span>
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setNeedsDriver(true)}
                      className={`rounded-md border px-3 py-2 text-[10px] font-semibold transition ${
                        needsDriver
                          ? "border-[#0095DA] bg-[#0095DA]/10 text-[#0095DA]"
                          : "border-border bg-card text-muted-foreground"
                      }`}
                    >
                      Need Driver
                    </button>

                    <button
                      type="button"
                      onClick={() => setNeedsDriver(false)}
                      className={`rounded-md border px-3 py-2 text-[10px] font-semibold transition ${
                        !needsDriver
                          ? "border-[#0095DA] bg-[#0095DA]/10 text-[#0095DA]"
                          : "border-border bg-card text-muted-foreground"
                      }`}
                    >
                      Without Driver
                    </button>
                  </div>
                </div>

                {/* Purpose */}
                <div>
                  <label className={labelClass} htmlFor="purpose">
                    {t.purpose} <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="purpose"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                    maxLength={1000}
                    required
                  />
                </div>

                {fetchError && (
                  <p className="text-[10px] text-red-500">{fetchError}</p>
                )}

                <button
                  type="submit"
                  disabled={searching}
                  className="flex min-h-7 w-full items-center justify-center gap-1.5 rounded-full bg-[#0095DA] px-3 py-2 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#007AB8] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Search size={14} />
                  {searching ? "Searching..." : t.findavailablevehicle}
                </button>
              </form>
            </section>
          </>
        )}

        {activeTab === "history" && (
          <section>
            {/* Header */}
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Reservation History
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Your previous vehicle reservations
                </p>
              </div>

              <button
                type="button"
                onClick={fetchReservationHistory}
                disabled={loadingHistory}
                aria-label="Refresh"
                className="-m-2 p-2 text-[#0095DA] disabled:opacity-50"
              >
                <RotateCw
                  size={18}
                  className={loadingHistory ? "animate-spin" : ""}
                />
              </button>
            </div>

            {/* Loading */}
            {loadingHistory ? (
              <div role="status" aria-label="Loading" className="space-y-3">
                {[0, 1].map((key) => (
                  <div
                    key={key}
                    className="h-44 animate-pulse rounded-2xl bg-card"
                  />
                ))}
              </div>

            ) : historyError ? (
              /* Error */
              <div className="py-10 text-center">
                <p role="alert" className="text-xs text-red-500">
                  {historyError}
                </p>

                <button
                  type="button"
                  onClick={fetchReservationHistory}
                  className="mt-3 text-xs font-bold text-[#0095DA]"
                >
                  Try again
                </button>
              </div>

            ) : reservations.length === 0 ? (
              /* Empty State */
              <div className="py-12 text-center">
                <CarFront
                  size={32}
                  className="mx-auto mb-3 text-muted-foreground"
                />

                <p className="text-sm font-semibold text-foreground">
                  No Reservations Yet
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  Your reservation history will appear here.
                </p>
              </div>

            ) : (
              /* Reservation List */
              <div className="space-y-3">
                {reservations.map((item) => {
                  const statusStyles: Record<
                    string,
                    { label: string; color: string }
                  > = {
                    PENDING: {
                      label: "Pending",
                      color: "text-amber-500",
                    },
                    APPROVED: {
                      label: "Approved",
                      color: "text-emerald-500",
                    },
                    REJECTED: {
                      label: "Rejected",
                      color: "text-red-500",
                    },
                    CANCELLED: {
                      label: "Cancelled",
                      color: "text-muted-foreground",
                    },
                    COMPLETED: {
                      label: "Completed",
                      color: "text-sky-500",
                    },
                  };

                  const status = statusStyles[item.status] ?? {
                    label: item.status,
                    color: "text-muted-foreground",
                  };

                  const driver =
                    item.driver?.fullName ??
                    (item.needsDriver
                      ? "Waiting for admin assignment"
                      : "Without Driver");

                  const date = (value: string) =>
                    new Date(value).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    });

                  const time = (value: string) =>
                    new Date(value).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    });

                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl bg-card p-4 shadow-[0_2px_16px_rgba(0,0,0,0.08)]"
                    >
                      {/* Vehicle & Status */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-foreground">
                            {item.destination}
                          </h3>

                          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                            {item.vehicle.name} · {item.vehicle.plateNumber}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 text-[11px] font-bold ${status.color}`}
                        >
                          {status.label}
                        </span>
                      </div>

                      {/* Schedule */}
                      <div className="my-3 grid grid-cols-2 gap-4 border-y border-border py-3">
                        <div>
                          <p className="text-[10px] text-muted-foreground">
                            Start
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-foreground">
                            {date(item.startAt)}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {time(item.startAt)}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] text-muted-foreground">
                            Return
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-foreground">
                            {date(item.endAt)}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {time(item.endAt)}
                          </p>
                        </div>
                      </div>

                      {/* Additional Information */}
                      <dl className="space-y-1.5 text-[11px]">
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">
                            Driver
                          </dt>
                          <dd className="text-right font-medium text-foreground">
                            {driver}
                          </dd>
                        </div>

                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">
                            Purpose
                          </dt>
                          <dd className="text-right text-foreground">
                            {item.purpose}
                          </dd>
                        </div>
                      </dl>

                      {/* Submitted */}
                      <p className="mt-3 text-[10px] text-muted-foreground">
                        Submitted {date(item.createdAt)}, {time(item.createdAt)}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

          <footer className="mt-8 border-t border-border pt-4 text-center">
            <p className="text-[9px] text-muted-foreground">
              NEXUS · Employees Operations Portal
            </p>
          </footer>
        </div>
      </div>
      <SubmitSpinner
        show={submitting || showConfirmation}
        success={showConfirmation}
        label={showConfirmation ? "Reservasi terkirim" : "Mengajukan reservasi..."}
      />
    </main>
  );
}