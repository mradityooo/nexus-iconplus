"use client";

import { useLanguage } from "../context/LanguageContext";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  CarFront,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardList,
  LogOut,
  MapPin,
  Search,
  UserRound,
  Users,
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

type Driver = {
  id: string;
  fullName: string;
  phone: string | null;
  licenseNumber: string | null;
  status: "ACTIVE" | "INACTIVE";
};

function getTodayLocal() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function VehicleReservationPage() {
  const {t} = useLanguage();

  const [driverType, setDriverType] = useState<"with" | "without">("with");
  const [usageDate, setUsageDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [destination, setDestination] = useState("");
  const [selectedDriver, setSelectedDriver] = useState("");
  const [searched, setSearched] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Data kendaraan dan driver dari database
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [searchResults, setSearchResults] = useState<Vehicle[]>([]);
  const [searching, setSearching] = useState(false);


  // Status loading dan error
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [loadingDrivers, setLoadingDrivers] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [usageTime, setUsageTime] = useState("08:00");
  const [returnTime, setReturnTime] = useState("17:00");
  const [purpose, setPurpose] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const displayedVehicles = searched ? searchResults : [];

  const selectedVehicleData = displayedVehicles.find(
    (vehicle) => vehicle.id === selectedVehicle
  );

  async function handleSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFetchError("");
    setSubmitError("");
    setSelectedVehicle(null);
    setSelectedDriver("");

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
      const [vehicleResponse, driverResponse] = await Promise.all([
        fetch(`/api/vehicles/availability?${params.toString()}`, { 
          cache: "no-store",
         }),
        fetch(`/api/drivers?${params.toString()}`, { cache: "no-store" }),
      ]);

      const [vehicleResult, driverResult] = await Promise.all([
        vehicleResponse.json(),
        driverResponse.json(),
      ]);

      if (!vehicleResponse.ok) {
        throw new Error(vehicleResult.message || "Gagal mencari kendaraan.");
      }

      if (!driverResponse.ok) {
        throw new Error(driverResult.message || "Gagal mencari driver.");
      }

      setSearchResults(vehicleResult.data ?? []);
      setDrivers(driverResult.data ?? []);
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

    if (driverType === "with" && !selectedDriver) {
      setSubmitError("Silakan pilih driver terlebih dahulu.");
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
        driverId: driverType === "with" ? selectedDriver : null,
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        destination: destination.trim(),
        purpose: purpose.trim(),
      }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal mengajukan reservasi kendaraan."
        );
      }

      setShowConfirmation(true);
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
    async function fetchReservationData() {
      try {
        setFetchError("");

        const [vehicleResponse, driverResponse] = await Promise.all([
          fetch("/api/vehicles"),
          fetch("/api/drivers"),
        ]);

        const vehicleResult = await vehicleResponse.json();
        const driverResult = await driverResponse.json();

        if (!vehicleResponse.ok) {
          throw new Error(
            vehicleResult.message || "Gagal mengambil data kendaraan."
          );
        }

        if (!driverResponse.ok) {
          throw new Error(
            driverResult.message || "Gagal mengambil data driver."
          );
        }

        setVehicles(vehicleResult.data ?? []);
        setDrivers(driverResult.data ?? []);
      } catch (error) {
        setFetchError(
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat mengambil data."
        );
      } finally {
        setLoadingVehicles(false);
        setLoadingDrivers(false);
      }
    }

    fetchReservationData();
  }, []);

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

          {/* Driver toggle */}
          <section className="mb-3 rounded-full bg-secondary p-1">
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => {
                  setDriverType("with");
                  setSelectedDriver("");
                }}
                   className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-all duration-200 ${
                    driverType === "with"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-card/40"
                  }`}
              >
                <Users size={14} />
                {t.withDriver}
              </button>

              <button
                type="button"
                onClick={() => {
                  setDriverType("without");
                  setSelectedDriver("");
                }}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-all duration-200 ${
                  driverType === "without"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-card/40"
                }`}
              >
                <UserRound size={14} />
                {t.withoutDriver}
              </button>
            </div>
          </section>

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

            {/* Date and Time */}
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

            {/* Destination and Driver */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-5">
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

              {driverType === "with" && (
                <div>
                  <label className={labelClass} htmlFor="driver">
                    {t.selectDriver} <span className="text-red-600">*</span>
                  </label>

                  <div className="relative">
                    <select
                      id="driver"
                      value={selectedDriver}
                      onChange={(e) => setSelectedDriver(e.target.value)}
                      required
                      className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400 appearance-none pr-7"
                    >
                      <option value="">Choose driver</option>

                      {drivers
                        .filter((driver) => driver.status === "ACTIVE")
                        .map((driver) => (
                          <option key={driver.id} value={driver.id}>
                            {driver.fullName}
                          </option>
                        ))}
                    </select>

                    <ChevronDown
                      size={14}
                      className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className={labelClass} htmlFor="purpose">
                {t.purpose} <span className="text-red-600">*</span>
              </label>

              <textarea
                id="purpose"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                // placeholder={t.enterpurpose}
                className="w-full min-w-0 rounded-md border border-border bg-card py-2 pl-7 pr-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                maxLength={1000}
                required
              />
            </div>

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

          {/* Vehicle List */}
          <section className="mt-6">
            <div className="mb-3 flex items-end justify-between border-b border-border pb-3">
              <div>
                <h2 className="text-xs font-bold text-foreground">{t.vehiclelist}</h2>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {searched
                  ? `${displayedVehicles.filter((vehicle) => vehicle.availabilityStatus === "AVAILABLE").length} tersedia dari ${displayedVehicles.length} kendaraan`
                  : "Cari tanggal untuk melihat status kendaraan"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedVehicle(null)}
                className="rounded-lg px-2 py-1 text-[11px] font-semibold text-red-600 transition hover:bg-red-50"
              >
                Reset
              </button>
            </div>

            <div className="space-y-2">
            {displayedVehicles.map((vehicle) => {
              const isSelected = selectedVehicle === vehicle.id;
              const isAvailable = vehicle.availabilityStatus === "AVAILABLE";

              const statusLabel =
                vehicle.availabilityStatus === "BOOKED"
                  ? `Booked · ${vehicle.bookedBy ?? "Pemesan"}`
                  : vehicle.availabilityStatus === "PENDING"
                    ? `Pending · ${vehicle.bookedBy ?? "Pemesan"}`
                    : "Available";

              const statusClass =
                vehicle.availabilityStatus === "BOOKED"
                  ? "bg-red-50 text-red-700"
                  : vehicle.availabilityStatus === "PENDING"
                    ? "bg-amber-50 text-amber-700"
                    : "bg-emerald-50 text-emerald-700";

              return (
                <button
                  key={vehicle.id}
                  type="button"
                  disabled={!isAvailable}
                  aria-pressed={isSelected}
                  onClick={() => {
                    if (isAvailable) setSelectedVehicle(vehicle.id);
                  }}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? "border-red-400 bg-red-950/20 shadow-sm"
                        : "border-border bg-card hover:border-sky-400 hover:bg-secondary"
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      isSelected
                        ? "bg-red-950/30 text-red-400"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    <CarFront size={22} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold text-muted-foreground">
                      {vehicle.name}
                    </span>
                    <span className="mt-1 block truncate text-[10px] text-muted-foreground">
                      {vehicle.plateNumber} · {vehicle.vehicleType || "Kendaraan"}
                    </span>
                  </span>

                  <span
                    className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold ${statusClass}`}
                  >
                    {statusLabel}
                  </span>
                </button>
              );
            })}
            </div>
          </section>

          {/* Selected Vehicle */}
          {selectedVehicleData && (
            <section className="mt-5 rounded-2xl border border-red-400/30 bg-card p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary text-red-500">
                  <CarFront size={23} />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-red-600">
                    Selected Vehicle
                  </p>
                  <h3 className="mt-1 truncate text-sm font-bold text-foreground">
                    {selectedVehicleData.name}
                  </h3>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    {selectedVehicleData.plateNumber} ·{" "}
                    {selectedVehicleData.vehicleType || "Kendaraan"}
                  </p>
                </div>

              <span className="rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-semibold text-emerald-700">
                {selectedVehicleData.availabilityStatus === "AVAILABLE"
                  ? "Available"
                  : selectedVehicleData.availabilityStatus === "PENDING"
                    ? "Pending"
                    : `Booked · ${selectedVehicleData.bookedBy ?? "Pemesan"}`}
              </span>
              </div>

              <div className="mt-4 space-y-2 border-t border-border pt-3 text-[10px] text-muted-foreground">
                <p className="flex items-center gap-2">
                  <MapPin size={13} className="shrink-0 text-red-500" />
                  <span className="truncate">{destination || "Tujuan belum diisi"}</span>
                </p>
                <p className="flex items-center gap-2">
                  <CalendarDays size={13} className="shrink-0 text-red-500" />
                  <span>Tanggal pemakaian: {usageDate || "Belum dipilih"}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={handleReservation}
                className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-red-600 text-xs font-bold text-white shadow-sm transition hover:bg-red-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-200 active:scale-[0.99]"
              >
                Confirm Reservation
                <Check size={15} strokeWidth={2.5} />
              </button>
            </section>
          )}

          <footer className="mt-8 border-t border-border pt-4 text-center">
            <p className="text-[9px] text-muted-foreground">
              NEXUS · Employees Operations Portal
            </p>
          </footer>
        </div>
      </div>

      {/* Confirmation dialog */}
      {showConfirmation && selectedVehicleData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 px-5 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reservation-confirmation-title"
            className="w-full max-w-[360px] rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-2xl"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <ClipboardList size={24} />
            </div>

            <h2
              id="reservation-confirmation-title"
              className="mt-4 text-center text-lg font-bold text-slate-900"
            >
              Reservation Submitted
            </h2>

            <p className="mt-2 text-center text-xs leading-5 text-muted-foreground">
             Reservasi kendaraan berhasil diajukan dan tersimpan.
             Pengajuan kamu sedang menunggu persetujuan.
            </p>

            <div className="mt-4 space-y-3 rounded-xl bg-secondary p-3.5 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Vehicle</span>
                <span className="text-right font-semibold text-slate-800">
                  {selectedVehicleData.name}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">License Plate</span>
                <span className="font-semibold text-foreground">
                  {selectedVehicleData.plateNumber}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Destination</span>
                <span className="max-w-[60%] text-right font-semibold text-slate-800">
                  {destination}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Usage Date</span>
                <span className="font-semibold text-foreground">
                  {usageDate}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Return Date</span>
                <span className="font-semibold text-foreground">
                  {returnDate}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Driver</span>
                <span className="font-semibold text-foreground">
                  {driverType === "with"
                    ? selectedDriver.replace("driver-", "Driver ")
                    : "Without Driver"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowConfirmation(false)}
              className="mt-4 w-full rounded-xl bg-red-600 py-3 text-xs font-bold text-white transition hover:bg-red-700"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </main>
  );
}