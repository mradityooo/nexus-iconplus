"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "../context/LanguageContext";
import {
  ArrowLeft,
  Bell,
  LogOut,
  Laptop,
  CalendarDays,
  MapPin,
  BriefcaseBusiness,
  Check,
  ChevronLeft,
  Clock,
  Plus,
  Home,
  MapPinned,
  ReceiptText,
  X,
} from "lucide-react";

type WFARequest = {
  id: string;
  workLocation: string;
  locationDetails: string;
  startDate: string;
  endDate: string;
  reason: string;
  notes: string;
  status: "Pending" | "Approved" | "Rejected";
};

const locationOptions = [
  { name: "Home", icon: Home },
  { name: "Other", icon: MapPinned },
];

const formatDate = (
  date: string,
  language: "id" | "en" = "id"
) => {
  if (!date) return "-";

  return new Date(`${date}T00:00:00`).toLocaleDateString(
    language === "id" ? "id-ID" : "en-US",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
};

export default function WorkFromAnywherePage() {
  const { t, language } = useLanguage();
  const messageLabels: Record<string, string> = {
    submitSuccess: t.wfa.submitSuccess,
    invalidStartDate: t.wfa.invalidStartDate,
    invalidEndDate: t.wfa.invalidEndDate,
    removeSuccess: t.wfa.removeSuccess,
  };
  const statusLabels: Record<WFARequest["status"], string> = {
    Pending: t.wfa.pending,
    Approved: t.wfa.approved,
    Rejected: t.wfa.rejected,
  };

  const [view, setView] = useState<"form" | "list" | "summary">("form");

  const [workLocation, setWorkLocation] = useState("Home");
  const [locationDetails, setLocationDetails] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [requests, setRequests] = useState<WFARequest[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadRequests() {
      try {
        const response = await fetch("/api/wfa", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Gagal mengambil riwayat WFA");
        }

        const data = await response.json();

        const savedRequests: WFARequest[] = data.requests.map(
          (item: {
            id: string;
            workLocation: string;
            locationDetails: string;
            startDate: string;
            endDate: string;
            reason: string;
            notes: string | null;
            status: "PENDING" | "APPROVED" | "REJECTED";
          }) => ({
            id: item.id,
            workLocation: item.workLocation,
            locationDetails: item.locationDetails,
            startDate: item.startDate.slice(0, 10),
            endDate: item.endDate.slice(0, 10),
            reason: item.reason,
            notes: item.notes ?? "",
            status:
              item.status === "APPROVED"
                ? "Approved"
                : item.status === "REJECTED"
                  ? "Rejected"
                  : "Pending",
          })
        );

        if (!cancelled) {
          setRequests(savedRequests);
        }
      } catch (error) {
        console.error("GET WFA error:", error);
      }
    }

    void loadRequests();

    return () => {
      cancelled = true;
    };
  }, []);

  const today = new Date().toLocaleDateString("en-CA");

  const pendingCount = requests.filter(
    (item) => item.status === "Pending"
  ).length;

  const approvedCount = requests.filter(
    (item) => item.status === "Approved"
  ).length;

  const inputClass =
    "h-10 w-full rounded-md border border-border bg-input px-2.5 text-xs text-foreground outline-none transition placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20";

  const labelClass =
    "mb-1.5 block text-[11px] font-semibold text-foreground";

  async function addRequest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (startDate < today) {
      setMessage("invalidStartDate");
      return;
    }

    if (endDate < startDate) {
      setMessage("invalidEndDate");
      return;
    }

    try {
      const response = await fetch("/api/wfa", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          workLocation,
          locationDetails: locationDetails.trim(),
          startDate,
          endDate,
          reason: reason.trim(),
          notes: notes.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        alert(result.error || "Gagal menyimpan pengajuan WFA");
        return;
      }

      const newRequest: WFARequest = {
        id: result.request.id,
        workLocation,
        locationDetails: locationDetails.trim(),
        startDate,
        endDate,
        reason: reason.trim(),
        notes: notes.trim(),
        status: "Pending",
      };

      setRequests((current) => [...current, newRequest]);
      setMessage("submitSuccess");
      setSubmitted(false);
      setView("list");
    } catch (error) {
      console.error("POST WFA error:", error);
      alert("Gagal menghubungi server WFA");
    }
  }

  async function removeRequest(id: string) {
    const confirmed = window.confirm(
      language === "id"
        ? "Yakin ingin menghapus pengajuan WFA ini?"
        : "Are you sure you want to delete this WFA request?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`/api/wfa/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        alert(
          result.error ||
            (language === "id"
              ? "Gagal menghapus pengajuan WFA"
              : "Failed to delete WFA request")
        );
        return;
      }

      setRequests((current) =>
        current.filter((item) => item.id !== id)
      );

      setMessage("removeSuccess");
    } catch (error) {
      console.error("DELETE WFA error:", error);

      alert(
        language === "id"
          ? "Gagal menghubungi server WFA"
          : "Failed to connect to WFA server"
      );
    }
  }

  function resetForm() {
    setWorkLocation("Home");
    setLocationDetails("");
    setStartDate("");
    setEndDate("");
    setReason("");
    setNotes("");
    setMessage("");
    setSubmitted(false);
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
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-foreground transition hover:bg-secondary"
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
            <p className="text-[11px] font-semibold uppercase tracking-[0px] text-red-600">
              {t.wfa.section}
            </p>

            <h1 className="mt-2 text-[27px] font-bold leading-[1.2] tracking-[-1px] text-foreground">
              {t.wfa.title}
            </h1>

            <p className="mt-1.5 max-w-[310px] text-[12px] leading-[1] text-muted-foreground">
              {t.wfa.description}
            </p>
          </section>

          {/* Navigation */}
          <section className="mb-3 rounded-full border border-border bg-secondary p-1">
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => {
                  setView("form");
                  setMessage("");
                }}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-all duration-200 ${
                  view === "form"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-card/50"
                }`}
              >
                {t.wfa.newWfaTab}
              </button>

              <button
                type="button"
                onClick={() => {
                  setView("list");
                  setMessage("");
                }}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-all duration-200 ${
                  view === "list"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-card/50"
                }`}
              >
                {t.wfa.myRequestsTab}
              </button>
            </div>
          </section>

          {message && (
            <div className="mb-4 flex items-start justify-between gap-2 rounded-xl border border-sky-900/60 bg-sky-950/40 px-3 py-2.5 text-xs text-sky-200">
              <span>{messageLabels[message] ?? message}</span>
              <button
                type="button"
                onClick={() => setMessage("")}
                aria-label="Tutup pesan"
                className="text-sky-200 transition hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* New WFA Form */}
          {view === "form" && (
            <section className="rounded-lg border border-border bg-card">
              <div className="flex items-center gap-3 border-b border-border p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-950/40 text-sky-300">
                  <BriefcaseBusiness size={20} />
                </div>

                <div>
                  <h2 className="text-sm font-bold text-foreground">
                    {t.wfa.formTitle}
                  </h2>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {t.wfa.formDescription}
                  </p>
                </div>
              </div>

              <form onSubmit={addRequest} className="space-y-4 p-4">
                {/* Work Location */}
                <div>
                  <label className={labelClass}>
                    {t.wfa.workLocationLabel} <span className="text-red-500">*</span>
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    {locationOptions.map((item) => {
                      const Icon = item.icon;
                      const active = workLocation === item.name;

                      return (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() => setWorkLocation(item.name)}
                          className={`flex flex-col items-center gap-2 rounded-md border p-3 transition text-muted-foreground outline-none focus:border-red-400" ${
                            active
                              ? "border-sky-600 bg-sky-950/40 text-sky-300"
                              : "border-border bg-input text-muted-foreground hover:bg-secondary"
                          }`}
                        >
                          <Icon size={20} />
                          <span className="text-[10px] font-semibold">
                            {item.name === "Home"
                              ? t.wfa.homeLocation
                              : t.wfa.otherLocation}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Location Details */}
                <div>
                  <label className={labelClass} htmlFor="locationDetails">
                    {t.wfa.locationDetailsLabel} <span className="text-red-500">*</span>
                  </label>

                  <div className="relative">
                    <input
                      id="locationDetails"
                      value={locationDetails}
                      onChange={(e) => setLocationDetails(e.target.value)}
                      placeholder={t.wfa.locationDetailsPlaceholder}
                      className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                      required
                    />
                  </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass} htmlFor="startDate">
                      {t.wfa.startDateLabel} *
                    </label>
                    <input
                      id="startDate"
                      type="date"
                      value={startDate}
                      min={today}
                      onChange={(e) => {
                        const newStartDate = e.target.value;

                        setStartDate(newStartDate);

                        if (endDate && newStartDate && endDate < newStartDate) {
                          setEndDate("");
                        }
                      }}
                      className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="endDate">
                      {t.wfa.endDateLabel} *
                    </label>
                    <input
                      id="endDate"
                      type="date"
                      value={endDate}
                      min={startDate || today}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                      required
                    />
                  </div>
                </div>

                {/* Reason */}
                <div>
                  <label className={labelClass} htmlFor="reason">
                    {t.wfa.reasonLabel} *
                  </label>
                  <textarea
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t.wfa.reasonPlaceholder}
                    rows={3}
                    className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="flex min-h-7 w-full items-center justify-center gap-1.5 rounded-full bg-[#0095DA] px-3 py-2 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#007AB8] disabled:cursor-not-allowed disabled:opacity-60"
                >
                
                  {t.wfa.submitButton}
                </button>
              </form>
            </section>
          )}

          {/* My Requests */}
          {view === "list" && (
            <section>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    {t.wfa.myWfaRequests}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t.wfa.myWfaDescription}
                  </p>
                </div>

                <span className="rounded-lg bg-sky-950/40 px-3 py-1.5 text-xs font-bold text-sky-300">
                  {requests.length}{" "}
                  {requests.length === 1
                    ? t.wfa.requestCountOne
                    : t.wfa.requestCountMany}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setView("summary")}
                className="mb-4 w-full rounded-full bg-[#0095DA] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#007AB8]"
              >
                {t.wfa.summaryTitle}
              </button>

              {requests.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border py-12 text-center">
                  <Laptop
                    size={34}
                    className="mx-auto mb-3 text-muted-foreground"
                  />
                  <p className="text-sm font-semibold text-foreground">
                    {t.wfa.emptyTitle}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t.wfa.emptyDescription}
                  </p>
                  <button
                    type="button"
                    onClick={() => setView("form")}
                    className="mt-4 text-xs font-bold text-sky-400 transition hover:text-sky-300"
                  >
                    {t.wfa.createRequestButton}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {requests.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-lg border border-border bg-card p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-950/40 text-sky-300">
                            <Laptop size={21} />
                          </div>

                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold text-foreground">
                              {item.workLocation === "Home"
                                ? t.wfa.homeLocation
                                : t.wfa.otherLocation}
                            </h3>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {item.locationDetails}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${
                            item.status === "Approved"
                              ? "bg-emerald-950/40 text-emerald-300"
                              : item.status === "Rejected"
                                ? "bg-red-950/40 text-red-300"
                                : "bg-amber-950/40 text-amber-300"
                          }`}
                        >
                          {statusLabels[item.status]}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-secondary p-3">
                        <div>
                          <p className="text-[10px] text-muted-foreground">
                            {t.wfa.startDateLabel}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-foreground">
                            {formatDate(item.startDate, language)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground">
                            {t.wfa.endDateLabel}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-foreground">
                            {formatDate(item.endDate, language)}
                          </p>
                        </div>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-foreground">
                        {item.reason}
                      </p>

                      {item.notes && (
                        <p className="mt-2 text-[11px] text-muted-foreground">
                          {t.wfa.notesDisplayLabel}: {item.notes}
                        </p>
                      )}

                      <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                        <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                          <Clock size={13} />
                          Request #{String(item.id).slice(-6)}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeRequest(item.id)}
                          className="rounded-lg border border-red-900/60 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-950/40"
                        >
                          {t.wfa.removeButton}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Summary */}
          {view === "summary" && (
            <section className="space-y-4">
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-950/40 text-sky-300">
                    <ReceiptText size={20} />
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-foreground">
                      {t.wfa.summaryTitle}
                    </h2>
                    <p className="text-[10px] text-muted-foreground">
                      {t.wfa.summaryDescription}
                    </p>
                  </div>
                </div>

                <div className="mb-4 grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-secondary p-3">
                    <p className="text-[10px] text-muted-foreground">
                      {t.wfa.totalLabel}
                    </p>
                    <p className="mt-1 text-xl font-bold text-foreground">
                      {requests.length}
                    </p>
                  </div>
                  <div className="rounded-xl bg-amber-950/40 p-3">
                    <p className="text-[10px] text-amber-300">
                      {t.wfa.pending}
                    </p>
                    <p className="mt-1 text-xl font-bold text-amber-300">
                      {pendingCount}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-950/40 p-3">
                    <p className="text-[10px] text-emerald-300">
                      {t.wfa.approved}
                    </p>
                    <p className="mt-1 text-xl font-bold text-emerald-300">
                      {approvedCount}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {requests.map((item, index) => (
                    <div
                      key={item.id}
                      className="border-t border-border pt-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-foreground">
                          {index + 1}.{" "}
                          {item.workLocation === "Home"
                            ? t.wfa.homeLocation
                            : t.wfa.otherLocation}
                        </p>
                        <span className="text-[10px] font-semibold text-muted-foreground">
                          {statusLabels[item.status]}
                        </span>
                      </div>

                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {formatDate(item.startDate, language)} –{" "}
                        {formatDate(item.endDate, language)}
                      </p>
                      <p className="mt-1 text-xs text-foreground">
                        {item.locationDetails}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-amber-900/60 bg-amber-950/40 p-3 text-xs leading-5 text-amber-200">
                {t.wfa.prototypeNotice}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setView("list")}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border text-xs font-bold text-foreground transition hover:bg-secondary"
                >
                  <ChevronLeft size={16} />
                  {t.wfa.backButton}
                </button>

                <button
                  type="button"
                  disabled={requests.length === 0}
                  onClick={() => {
                    setSubmitted(true);
                    setMessage("");
                  }}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0095DA] text-xs font-bold text-white transition hover:bg-[#007AB8] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Check size={16} />
                  {t.wfa.confirmButton}
                </button>
              </div>

              {submitted && requests.length > 0 && (
                <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/40 p-4">
                  <p className="text-sm font-bold text-emerald-300">
                    {t.wfa.summaryConfirmedTitle}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-emerald-200">
                    {t.wfa.summaryConfirmedDescription}
                  </p>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="mt-3 text-xs font-bold text-emerald-300 underline transition hover:text-emerald-200"
                  >
                    {t.wfa.createNewWfaButton}
                  </button>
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
