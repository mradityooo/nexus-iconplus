"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, CarFront, UserRound, RefreshCw } from "lucide-react";

type ReservationStatus = 
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "COMPLETED";

type Reservation = {
  id: string;
  startAt: string;
  endAt: string;
  destination: string;
  purpose: string;
  status: ReservationStatus;
  reviewNote: string | null;
  createdAt: string;
  employee: {
    fullName: string;
    employeeCode: string;
    department: string | null;
    position: string | null;
    };
    vehicle: {
      name: string;
      plateNumber: string;
      vehicleType: string | null;
    };
    driver: {
      fullName: string;
    } | null;
};

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

export default function AdminReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedReservation, setSelectedReservation] =
  useState<Reservation | null>(null);


    const loadReservations = useCallback(async () => {
    try {
        const response = await fetch("/api/admin/reservations", {
        cache: "no-store",
        });
        const result = await response.json();

        if (!response.ok) {
        throw new Error(result.message || "Gagal memuat antrean reservasi.");
        }

        setError("");
        setReservations(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
        setError(
        err instanceof Error ? err.message : "Gagal memuat reservasi."
        );
    } finally {
        setLoading(false);
    }
    }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialReservations() {
      try {
        const response = await fetch("/api/admin/reservations", {
          cache: "no-store",
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Gagal memuat antrean reservasi.");
        }

        if (!cancelled) {
          setError("");
          setReservations(Array.isArray(result.data) ? result.data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat reservasi."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadInitialReservations();

    return () => {
      cancelled = true;
    };
  }, []);

  async function reviewReservation(
    reservation: Reservation,
    decision: "APPROVED" | "REJECTED",
    reviewNote = ""
  ) {
    const confirmText =
      decision === "APPROVED"
        ? `Setujui reservasi ${reservation.employee.fullName} untuk ${reservation.vehicle.name}?`
        : `Tolak reservasi ${reservation.employee.fullName}?`;

    if (!window.confirm(confirmText)) return;

    setBusyId(reservation.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/reservations/${reservation.id}/approval`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision, reviewNote }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal memproses reservasi.");
      }

      setMessage(result.message || "Reservasi berhasil diproses.");
      await loadReservations();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memproses reservasi."
      );
    } finally {
      setBusyId(null);
    }
  }

  function rejectReservation(reservation: Reservation) {
    const note = window.prompt("Masukkan alasan penolakan:");

    if (note === null) return;

    if (!note.trim()) {
      setError("Alasan penolakan wajib diisi.");
      return;
    }

    void reviewReservation(reservation, "REJECTED", note.trim());
  }

  return (
    <main className="space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-blue-700">
            Administration
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Reservasi Kendaraan
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tinjau pengajuan yang menunggu persetujuan GA.
          </p>
        </div>

        <button
          type="button"
            onClick={() => {
            setLoading(true);
            void loadReservations();
            }}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Memuat antrean reservasi...
        </div>
      ) : reservations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <CarFront className="mx-auto mb-3 text-slate-400" size={32} />
          <p className="font-semibold text-slate-800">
            Tidak ada reservasi pending
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Pengajuan baru akan muncul di halaman ini.
          </p>
        </div>
      ) : (
      <section className="space-y-3">
        {reservations.map((reservation) => (
          <article
            key={reservation.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    reservation.status === "PENDING"
                      ? "bg-amber-50 text-amber-800"
                      : reservation.status === "APPROVED"
                        ? "bg-emerald-50 text-emerald-800"
                        : reservation.status === "REJECTED"
                          ? "bg-red-50 text-red-800"
                          : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {reservation.status}
                </span>

                <span className="text-xs text-slate-500">
                  {formatDateTime(reservation.createdAt)}
                </span>
              </div>

              <h2 className="font-semibold text-slate-900">
                {reservation.employee.fullName}
              </h2>

              <p className="mt-1 text-sm text-slate-600">
                {reservation.vehicle.name} · {reservation.vehicle.plateNumber}
                {" · "}
                {reservation.destination}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Jadwal: {formatDateTime(reservation.startAt)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedReservation(reservation)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Detail
            </button>
          </article>
        ))}
      </section>
      )}
      {selectedReservation && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        onClick={() => setSelectedReservation(null)}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="reservation-detail-title"
          className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-slate-500">
                {selectedReservation.status}
              </span>
              <h2
                id="reservation-detail-title"
                className="mt-1 text-xl font-bold text-slate-900"
              >
                Detail Reservasi
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setSelectedReservation(null)}
              className="rounded-lg px-3 py-1 text-slate-500 hover:bg-slate-100"
              aria-label="Tutup detail"
            >
              ✕
            </button>
          </div>

          <div className="mt-5 space-y-4 text-sm">
            <div>
              <p className="text-slate-500">Pemohon</p>
              <p className="font-medium text-slate-900">
                {selectedReservation.employee.fullName} ·{" "}
                {selectedReservation.employee.employeeCode}
              </p>
              {(selectedReservation.employee.position ||
                selectedReservation.employee.department) && (
                <p className="text-slate-600">
                  {[
                    selectedReservation.employee.position,
                    selectedReservation.employee.department,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>

            <div>
              <p className="text-slate-500">Kendaraan</p>
              <p className="font-medium text-slate-900">
                {selectedReservation.vehicle.name} ·{" "}
                {selectedReservation.vehicle.plateNumber}
                {selectedReservation.vehicle.vehicleType
                  ? ` · ${selectedReservation.vehicle.vehicleType}`
                  : ""}
              </p>
            </div>

            <div>
              <p className="text-slate-500">Jadwal</p>
              <p className="text-slate-900">
                {formatDateTime(selectedReservation.startAt)}
                {" sampai "}
                {formatDateTime(selectedReservation.endAt)}
              </p>
            </div>

            <div>
              <p className="text-slate-500">Driver</p>
              <p className="text-slate-900">
                {selectedReservation.driver?.fullName ?? "Tanpa driver"}
              </p>
            </div>

            <div>
              <p className="text-slate-500">Tujuan</p>
              <p className="text-slate-900">{selectedReservation.destination}</p>
            </div>

            <div>
              <p className="text-slate-500">Tujuan penggunaan</p>
              <p className="whitespace-pre-wrap text-slate-900">
                {selectedReservation.purpose}
              </p>
            </div>

            {selectedReservation.reviewNote && (
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="font-semibold text-slate-700">Catatan review</p>
                <p className="mt-1 whitespace-pre-wrap text-slate-700">
                  {selectedReservation.reviewNote}
                </p>
              </div>
            )}

            <p className="text-xs text-slate-500">
              Diajukan {formatDateTime(selectedReservation.createdAt)}
            </p>
          </div>

          {selectedReservation.status === "PENDING" && (
            <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => rejectReservation(selectedReservation)}
                disabled={busyId === selectedReservation.id}
                className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
              >
                Tolak
              </button>

              <button
                type="button"
                onClick={() =>
                  void reviewReservation(selectedReservation, "APPROVED")
                }
                disabled={busyId === selectedReservation.id}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {busyId === selectedReservation.id ? "Memproses..." : "Setujui"}
              </button>
            </div>
          )}
        </section>
      </div>
    )}
    </main>
  );
}
