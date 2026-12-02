"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ClipboardCheck, Search, X } from "lucide-react";

type InspectionItem = {
  id: string;
  condition: "GOOD" | "NEEDS_ATTENTION" | "NOT_APPLICABLE" | null;
  notes: string | null;
  template: {
    name: string;
    description: string | null;
    sortOrder: number;
  };
};

type Inspection = {
  id: string;
  photoPath: string | null;
  status: string;
  notes: string | null;
  inspectedAt: string | null;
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
    vehicleCode: string;
  };
  reservation: {
    startAt: string;
    endAt: string;
    destination: string;
    purpose: string;
  };
  items: InspectionItem[];
};

type ApiResponse = {
  message?: string;
  data?: Inspection[];
};

function formatDateTime(value: string | null) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function getInspectionResult(inspection: Inspection) {
  return inspection.items.some(
    (item) => item.condition === "NEEDS_ATTENTION"
  )
    ? "NOT_FIT"
    : "FIT";
}

function conditionLabel(condition: InspectionItem["condition"]) {
  switch (condition) {
    case "GOOD":
      return "Baik";
    case "NEEDS_ATTENTION":
      return "Perlu perhatian";
    case "NOT_APPLICABLE":
      return "Tidak berlaku";
    default:
      return "Belum diisi";
  }
}

export default function AdminInspectionsPage() {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [selectedInspection, setSelectedInspection] =
    useState<Inspection | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadInspections() {
      try {
        const response = await fetch("/api/admin/inspections", {
          cache: "no-store",
        });
        const result = (await response.json()) as ApiResponse;

        if (!response.ok) {
          throw new Error(result.message || "Gagal memuat data inspeksi.");
        }

        if (!cancelled) {
          setInspections(Array.isArray(result.data) ? result.data : []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat data inspeksi."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadInspections();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredInspections = inspections.filter((inspection) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;

    return [
      inspection.employee.fullName,
      inspection.employee.employeeCode,
      inspection.vehicle.name,
      inspection.vehicle.plateNumber,
      inspection.reservation.destination,
    ].some((value) => value.toLowerCase().includes(query));
  });

  return (
    <main className="space-y-6 p-4 sm:p-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Administration</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Pre-Use Inspections
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Daftar inspeksi kendaraan yang telah dikirim pengguna.
        </p>
      </header>

      <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
        <Search size={18} className="text-slate-400" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari karyawan, kendaraan, plat, atau tujuan..."
          className="w-full bg-transparent text-sm outline-none"
        />
      </label>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Memuat data inspeksi...
        </div>
      ) : filteredInspections.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <ClipboardCheck className="mx-auto mb-3 text-slate-400" size={32} />
          <p className="font-semibold text-slate-800">
            {search ? "Inspeksi tidak ditemukan" : "Belum ada inspeksi"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Inspeksi yang dikirim pengguna akan muncul di sini.
          </p>
        </div>
      ) : (
        <section className="space-y-3">
          {filteredInspections.map((inspection) => {
            const result = getInspectionResult(inspection);
            const needsAttention = result === "NOT_FIT";

            return (
              <article
                key={inspection.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="min-w-0">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        needsAttention
                          ? "bg-red-50 text-red-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {needsAttention ? "Tidak Layak" : "Layak"}
                    </span>
                    <span className="text-xs text-slate-500">
                      Diperiksa {formatDateTime(inspection.inspectedAt)}
                    </span>
                  </div>

                  <h2 className="font-semibold text-slate-900">
                    {inspection.vehicle.name} · {inspection.vehicle.plateNumber}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {inspection.employee.fullName} (
                    {inspection.employee.employeeCode}) ·{" "}
                    {inspection.reservation.destination}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedInspection(inspection)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Detail
                </button>
              </article>
            );
          })}
        </section>
      )}

      {selectedInspection && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setSelectedInspection(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="inspection-detail-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    getInspectionResult(selectedInspection) === "NOT_FIT"
                      ? "bg-red-50 text-red-700"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {getInspectionResult(selectedInspection) === "NOT_FIT" ? (
                    <AlertTriangle size={14} />
                  ) : (
                    <ClipboardCheck size={14} />
                  )}
                  {getInspectionResult(selectedInspection) === "NOT_FIT"
                    ? "Tidak Layak"
                    : "Layak"}
                </span>
                <h2
                  id="inspection-detail-title"
                  className="mt-2 text-xl font-bold text-slate-900"
                >
                  Detail Inspeksi
                </h2>
              </div>

              <button
                type="button"
                aria-label="Tutup detail"
                onClick={() => setSelectedInspection(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-slate-500">Karyawan</p>
                <p className="font-medium text-slate-900">
                  {selectedInspection.employee.fullName}
                </p>
                <p className="text-slate-600">
                  {selectedInspection.employee.employeeCode}
                  {selectedInspection.employee.department
                    ? ` · ${selectedInspection.employee.department}`
                    : ""}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Kendaraan</p>
                <p className="font-medium text-slate-900">
                  {selectedInspection.vehicle.name}
                </p>
                <p className="text-slate-600">
                  {selectedInspection.vehicle.plateNumber} ·{" "}
                  {selectedInspection.vehicle.vehicleCode}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Waktu inspeksi</p>
                <p className="text-slate-900">
                  {formatDateTime(selectedInspection.inspectedAt)}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Jadwal reservasi</p>
                <p className="text-slate-900">
                  {formatDateTime(selectedInspection.reservation.startAt)}
                  {" – "}
                  {formatDateTime(selectedInspection.reservation.endAt)}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Tujuan</p>
                <p className="text-slate-900">
                  {selectedInspection.reservation.destination}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Status inspeksi</p>
                <p className="text-slate-900">{selectedInspection.status}</p>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="font-semibold text-slate-900">
                Checklist kendaraan
              </h3>
              <div className="mt-2 divide-y rounded-lg border border-slate-200">
                {selectedInspection.items
                  .slice()
                  .sort(
                    (a, b) =>
                      a.template.sortOrder - b.template.sortOrder
                  )
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-start justify-between gap-3 p-3"
                    >
                      <div>
                        <p className="font-medium text-slate-900">
                          {item.template.name}
                        </p>
                        {item.template.description && (
                          <p className="mt-1 text-xs text-slate-500">
                            {item.template.description}
                          </p>
                        )}
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          item.condition === "NEEDS_ATTENTION"
                            ? "bg-red-50 text-red-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {conditionLabel(item.condition)}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            {selectedInspection.notes && (
              <div className="mt-4 rounded-lg bg-slate-50 p-3">
                <p className="text-xs font-semibold text-slate-600">
                  Catatan / odometer
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">
                  {selectedInspection.notes}
                </p>
              </div>
            )}

            <div className="mt-4 rounded-lg border border-slate-200 p-3 text-sm">
              <p className="font-semibold text-slate-800">Foto inspeksi</p>
              <p className="mt-1 text-slate-500">
                {selectedInspection.photoPath
                  ? "Foto tersimpan. Untuk menampilkannya, API perlu menyediakan URL atau signed URL yang aman."
                  : "Tidak ada foto dilampirkan."}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedInspection(null)}
              className="mt-5 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
            >
              Tutup
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
