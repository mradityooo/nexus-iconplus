"use client";

import { CarFront, X } from "lucide-react";

type Vehicle = {
  id: string;
  name: string;
  plateNumber: string;
  vehicleType: string | null;
  availabilityStatus: "AVAILABLE" | "PENDING" | "BOOKED";
  bookedBy: string | null;
};

type Props = {
  vehicles: Vehicle[];
  selectedId: string | null;
  searched: boolean;
  destination: string;
  usageDate: string;
  usageTime: string;
  returnDate: string;
  returnTime: string;
  submitting: boolean;
  error: string;
  onSelect: (id: string | null) => void;
  onConfirm: () => void;
};

const shortDate = (date: string) =>
  date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
      })
    : "-";

export default function VehiclePicker(props: Props) {
  const { vehicles, selectedId, onSelect } = props;
  const selected = vehicles.find((v) => v.id === selectedId);
  const available = vehicles.filter((v) => v.availabilityStatus === "AVAILABLE").length;

  return (
    <section className="mt-6">
      <div className="mb-3 flex items-end justify-between border-b border-border pb-3">
        <div>
          <h2 className="text-xs font-bold text-foreground">Vehicle List</h2>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {props.searched
              ? `${available} tersedia dari ${vehicles.length} kendaraan`
              : "Cari tanggal untuk melihat status kendaraan"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="rounded-lg px-2 py-1 text-[11px] font-semibold text-red-600 transition hover:bg-red-50"
        >
          Reset
        </button>
      </div>

      <div className="space-y-2">
        {vehicles.map((vehicle) => {
          const isSelected = selectedId === vehicle.id;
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
                if (isAvailable) onSelect(vehicle.id);
              }}
              className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition ${
                isSelected
                  ? "border-red-400 bg-red-950/20 shadow-sm"
                  : "border-border bg-card hover:border-sky-400 hover:bg-secondary"
              } disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${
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

              <span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold ${statusClass}`}>
                {statusLabel}
              </span>
            </button>
          );
        })}
      </div>

      {selected && (
        <>
          {/* ruang kosong supaya footer tidak tertutup panel */}
          <div className="h-52" />

          <div className="vp-sheet fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[480px] rounded-t-3xl border-t border-border bg-card px-5 pt-4 shadow-[0_-12px_32px_rgba(0,0,0,0.25)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-foreground">{selected.name}</p>
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                  Tujuan: {props.destination || "belum diisi"}
                </p>
              </div>
              <button
                type="button"
                aria-label="Batalkan pilihan"
                onClick={() => onSelect(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground"
              >
                <X size={16} />
              </button>
            </div>

            <div className="my-3 grid grid-cols-2 divide-x divide-border border-y border-border py-2.5">
              {[
                ["Ambil", props.usageDate, props.usageTime],
                ["Kembali", props.returnDate, props.returnTime],
              ].map(([label, date, time]) => (
                <div key={label} className="px-3 first:pl-0">
                  <p className="text-[10px] text-muted-foreground">{label}</p>
                  <p className="text-xs font-bold text-foreground">
                    {shortDate(date)}, {time}
                  </p>
                </div>
              ))}
            </div>

            {props.error && (
              <p role="alert" className="mt-2 text-[11px] text-red-500">
                {props.error}
              </p>
            )}

            <button
              type="button"
              onClick={props.onConfirm}
              disabled={props.submitting}
              className="flex min-h-7 w-full items-center justify-center gap-1.5 rounded-full bg-[#0095DA] px-3 py-2 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#007AB8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Konfirmasi reservasi
            </button>
            <div style={{ height: "calc(16px + env(safe-area-inset-bottom, 0px))" }} />
          </div>
        </>
      )}

      <style>{`
        .vp-sheet { animation: vp-up 0.28s cubic-bezier(0.16, 1, 0.3, 1); }
        @keyframes vp-up { from { transform: translateY(100%); } }
        @media (prefers-reduced-motion: reduce) { .vp-sheet { animation: none; } }
      `}</style>
    </section>
  );
}
