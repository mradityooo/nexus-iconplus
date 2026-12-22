"use client";

import { useLanguage } from "../context/LanguageContext";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  LogOut,
  Plane,
  CalendarDays,
  MapPin,
  BriefcaseBusiness,
  CarFront,
  TrainFront,
  Bus,
  Check,
  ChevronLeft,
  Clock,
  Plus,
  ReceiptText,
  Users,
} from "lucide-react";

type TravelRequest = {
  id: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  purpose: string;
  transport: string;
  estimatedCost: number;
  status: string;
};

const formatRupiah = (amount?: number | null) =>
  "Rp " + (amount ?? 0).toLocaleString("id-ID");

const transportOptions = [
  { name: "Pesawat", icon: Plane },
  { name: "Kereta", icon: TrainFront },
  { name: "Mobil", icon: CarFront },
  { name: "Bus", icon: Bus },
];

export default function TravelPage() {
  const {t} = useLanguage();

  const [view, setView] = useState<"form" | "list">("form");
  const [destination, setDestination] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [purpose, setPurpose] = useState("");
  const [transport, setTransport] = useState("Pesawat");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [travelerCount, setTravelerCount] = useState("1");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [requests, setRequests] = useState<TravelRequest[]>([]);

  const statusLabel: Record<string, string> = {
  DRAFT: t.travelStatusDraft,
  PENDING: t.travelStatusPending,
  APPROVED: t.travelStatusApproved,
  REJECTED: t.travelStatusRejected,
  PROCESSING: t.travelStatusProcessing,
  COMPLETED: t.travelStatusCompleted,
  CANCELLED: t.travelStatusCancelled,
  };

  const totalCost = requests.reduce(
    (sum, item) => sum + item.estimatedCost,
    0
  );

  const inputClass =
  "h-10 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground outline-none transition focus:border-red-400 focus:ring-2 focus:ring-red-100";

  const labelClass =
  "mb-1.5 block text-[11px] font-semibold text-muted-foreground";

  useEffect(() => {
  fetchBusinessTravels().catch((error) => {
    console.error("FETCH BUSINESS TRAVEL ERROR:", error);
  });
}, []);

async function fetchBusinessTravels() {
  const response = await fetch("/api/business-travels", {
    cache: "no-store",
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || "Gagal mengambil data perjalanan."
    );
  }

  const mappedRequests: TravelRequest[] = result.data.map(
    (item: {
      id: string;
      destination: string;
      departureDate: string;
      returnDate: string;
      purpose: string;
      transportation: string | null;
      status: string;
    }) => ({
      id: item.id,
      destination: item.destination,
      departureDate: item.departureDate,
      returnDate: item.returnDate,
      purpose: item.purpose,
      transport: item.transportation ?? "-",
      estimatedCost: 0,
      status: item.status,
    })
  );

  setRequests(mappedRequests);
}


  async function addTravel(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (returnDate < departureDate) {
      setMessage(t.travelInvalidDates);
      return;
    }

    try {
      setMessage(t.travelSaving);

      const response = await fetch("/api/business-travels", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          destination: destination.trim(),
          departureDate,
          returnDate,
          purpose: purpose.trim(),
          transportation: transport,
          notes: "",
          facilities: [],
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Gagal menyimpan pengajuan."
        );
      }

      setMessage(t.travelSaved);

      setView("list");

      // Ambil ulang data dari database
      await fetchBusinessTravels();
    } catch (error) {
      console.error("ADD BUSINESS TRAVEL ERROR:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menyimpan pengajuan."
      );
    }
  }


async function removeTravel(id: string) {
  try {
    const response = await fetch(
      `/api/business-travels?id=${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Gagal menghapus pengajuan.");
    }

    await fetchBusinessTravels();

    setMessage(t.travelDeleted);
  } catch (error) {
    console.error("REMOVE TRAVEL ERROR:", error);

    setMessage(
      error instanceof Error
        ? error.message
        : "Terjadi kesalahan saat menghapus pengajuan."
    );
  }
}


  function resetForm() {
    setDestination("");
    setDepartureDate("");
    setReturnDate("");
    setPurpose("");
    setTransport("Pesawat");
    setEstimatedCost("");
    setTravelerCount("1");
    setNotes("");
    setMessage("");
    setView("form");
  }

  return (
    <main
        className="min-h-screen bg-background text-foreground"
      style={{
        backgroundImage:
          "radial-gradient(circle at top right, rgba(0,149,218,0.12), transparent 35%)",
      }}
    >
      <div className="mx-auto min-h-screen w-full max-w-[480px] overflow-hidden bg-background shadow-sm">
        {/* Header */}
         <header className="flex items-center justify-between bg-background px-5 pb-4 pt-5">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Back to Home"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border0 text-slate-1000 transition hover:bg-slate-50"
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
          {/* Title */}
         <section className="mb-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0px] text-red-600">
                {t.travelOperationalServices}
            </p>

            <h1 className="mt-2 text-[27px] font-bold leading-[1.2] tracking-[-1px]">
                {t.travelTitle}
            </h1>

            <p className="mt-1.5 max-w-[310px] text-[12px] leading-[1] text-foreground">
                {t.travelDescription}
            </p>
         </section>

          {/* Travel highlight */}
          <section className="relative mb-6 overflow-hidden rounded-xl bg-gradient-to-br from-sky-600 to-blue-800 p-5 text-white">
            <div className="relative z-10 max-w-[260px]">
              
              <p className="text-xs font-medium text-sky-100">
                {t.travelBusinessTravel}
              </p>
              <h2 className="mt-1 text-xl font-bold">
                {t.travelNextTrip}
              </h2>
              <p className="mt-2 max-w-[270px] text-[11px] leading-4 text-blue-50">
                {t.travelIntro}
              </p>
            </div>
            <Plane
              size={110}
              strokeWidth={0.8}
              className="absolute -bottom-5 -right-4 rotate-[-20deg] text-white/15"
            />
          </section>

          {/* Stats */}
          {/* <section className="mb-6 grid grid-cols-3 gap-2">
            <div className="rounded-sm border border-border bg-slate-50 p-3">
              <p className="text-[10px] text-muted-foreground">{t.travelTotalRequests}</p>
              <p className="mt-1 text-xl font-bold text-foreground">
                {requests.length}
              </p>
            </div>
            <div className="rounded-sm border border-border bg-slate-50 p-3">
              <p className="text-[10px] text-muted-foreground">{t.travelDraft}</p>
              <p className="mt-1 text-xl font-bold text-foreground">
                {requests.filter((item) => item.status === "DRAFT").length}
              </p>
            </div>
            <div className="rounded-sm border border-border bg-slate-50 p-3">
              <p className="text-[10px] text-muted-foreground">{t.travelEstimatedCost}</p>
              <p className="mt-1 truncate text-sm font-bold text-foreground">
                {formatRupiah(totalCost)}
              </p>
            </div>
          </section> */}

          {/* Navigation */}
          <section className="mb-3 rounded-full bg-secondary p-1">
            <div className="grid grid-cols-2 gap-1">
              {[
              { id: "form", label: t.travelNew },
              { id: "list", label: t.travelMine },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setView(item.id as "form" | "list");
                    setMessage("");
                  }}
                  className={`flex h-9 items-center justify-center rounded-full px-2 text-[10px] font-bold transition ${
                    view === item.id
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-card/40"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </section>

          {message && (
            <div className="mb-4 rounded-xl border border-sky-100 bg-sky-50 px-3 py-2.5 text-xs text-sky-800">
              {message}
            </div>
          )}

          {/* New Travel */}
          {view === "form" && (
            <section className="rounded-2xl border border-border bg-card">
              <div className="flex items-center gap-3 border-b border-border p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-950/40 text-sky-300">
                  <BriefcaseBusiness size={20} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-foreground">
                    {t.travelRequest}
                  </h2>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {t.travelCompleteDetails}
                  </p>
                </div>
              </div>

              <form onSubmit={addTravel} className="space-y-4 p-4">
                <div>
                  <label className={labelClass} htmlFor="destination">
                    {t.travelDestination} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      id="destination"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder={t.travelDestinationPlaceholder}
                      className={`${inputClass} pl-9`}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass} htmlFor="departureDate">
                      {t.travelDepartureDate} *
                    </label>
                    <input
                      id="departureDate"
                      type="date"
                      value={departureDate}
                      min={new Date().toLocaleDateString("en-CA")}
                      onChange={(e) => setDepartureDate(e.target.value)}
                      className={inputClass}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="returnDate">
                      {t.travelReturnDate} *
                    </label>
                    <input
                      id="returnDate"
                      type="date"
                      value={returnDate}
                      min={departureDate || new Date().toLocaleDateString("en-CA")}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className={inputClass}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass} htmlFor="purpose">
                    {t.travelPurpose} *
                  </label>
                  <textarea
                    id="purpose"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder={t.travelPurposePlaceholder}
                    rows={3}
                    className="w-full resize-none rounded-xl border border-border bg-card p-3 text-xs outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>{t.travelTransportation}</label>
                  <div className="grid grid-cols-4 gap-2">
                    {transportOptions.map((item) => {
                      const Icon = item.icon;
                      const active = transport === item.name;

                      return (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() => setTransport(item.name)}
                          className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition ${
                            active
                              ? "border-sky-600 bg-sky-950/40 text-sky-300"
                              : "border-border bg-card text-muted-foreground hover:bg-secondary"
                          }`}
                        >
                          <Icon size={20} />
                        <span className="text-[10px] font-semibold">
                          {item.name === "Pesawat"
                            ? t.travelPlane
                            : item.name === "Kereta"
                              ? t.travelTrain
                              : item.name === "Mobil"
                                ? t.travelCar
                                : t.travelBus}
                        </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className={labelClass} htmlFor="travelerCount">
                    {t.travelTravelerCount}
                  </label>
                  <div className="relative">
                    <Users
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      id="travelerCount"
                      type="number"
                      min="1"
                      value={travelerCount}
                      onChange={(e) => setTravelerCount(e.target.value)}
                      className={`${inputClass} pl-9`}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass} htmlFor="estimatedCost">
                    {t.travelEstimatedCostIdr}
                  </label>
                  <input
                    id="estimatedCost"
                    type="number"
                    min="0"
                    value={estimatedCost}
                    onChange={(e) => setEstimatedCost(e.target.value)}
                    // placeholder="Enter estimated travel cost"
                    className={inputClass}
                    required
                  />
                  {/* {estimatedCost !== "" && (
                    <p className="mt-1.5 text-xs font-semibold text-sky-700">
                      {formatRupiah(Number(estimatedCost) || 0)}
                    </p>
                  )} */}
                </div>

                <div>
                  <label className={labelClass} htmlFor="notes">
                    {t.travelAdditionalNotes}
                  </label>
                  <textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    className="w-full resize-none rounded-xl border border-border bg-card p-3 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                  />
                </div>

                <button
                  type="submit"
                  className="flex min-h-8 w-full items-center justify-center gap-2 rounded-md bg-[#0095DA] px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#007AB8] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus size={17} />
                  {t.travelAddRequest}
                </button>
              </form>
            </section>
          )}

          {/* My Travel */}
          {view === "list" && (
            <section>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    {t.travelMine}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t.travelTrackRequests}
                  </p>
                </div>
                <span className="rounded-full bg-sky-950/40 px-3 py-1.5 text-xs font-bold text-sky-300">
                  {requests.length} request(s)
                </span>
              </div>

              {requests.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border py-12 text-center">
                  <Plane
                    size={34}
                    className="mx-auto mb-3 text-slate-300"
                  />
                  <p className="text-sm font-semibold text-muted-foreground">
                    {t.travelEmptyTitle}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t.travelEmptyDescription}
                  </p>
                  <button
                    type="button"
                    onClick={() => setView("form")}
                    className="mt-4 text-xs font-bold text-sky-700"
                  >
                    {t.travelCreateRequest}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {requests.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-border bg-card p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-950/40 text-sky-300">
                            <Plane size={21} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold text-foreground">
                              {item.destination}
                            </h3>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {item.transport} · {item.purpose}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700">
                          {statusLabel[item.status] ?? item.status}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-secondary p-3">
                        <div>
                          <p className="text-[10px] text-muted-foreground">
                            {t.travelDeparture}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-foreground">
                            {item.departureDate}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground">
                            {t.travelReturn}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-foreground">
                            {item.returnDate}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div>
                          <p className="text-[10px] text-muted-foreground">
                            Estimated Cost
                          </p>
                          <p className="mt-1 text-sm font-bold text-foreground">
                            {formatRupiah(item.estimatedCost)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeTravel(item.id)}
                          className="rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          {t.travelRemove}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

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
