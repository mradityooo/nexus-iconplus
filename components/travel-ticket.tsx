"use client";

import { useState } from "react";
import { Bus, CarFront, Plane, TrainFront, X } from "lucide-react";

type Props = {
  id: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  purpose: string;
  transport: string;
  status: string;
  statusText: string;
  departureLabel: string;
  returnLabel: string;
  removeLabel: string;
  ticketUrl?: string | null;
  onRemove: () => void;
};

const icons: Record<string, typeof Plane> = {
  Pesawat: Plane,
  Kereta: TrainFront,
  Mobil: CarFront,
  Bus: Bus,
};

const statusColor: Record<string, string> = {
  APPROVED: "text-emerald-500",
  COMPLETED: "text-emerald-500",
  REJECTED: "text-red-500",
  CANCELLED: "text-red-500",
  PROCESSING: "text-sky-500",
  PENDING: "text-amber-500",
};

const format = (value: string, options: Intl.DateTimeFormatOptions) =>
  new Date(value).toLocaleDateString("id-ID", options);

function TicketDate({ label, value, right }: { label: string; value: string; right?: boolean }) {
  return (
    <div className={right ? "text-right" : ""}>
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className="text-xl font-bold text-foreground">
        {format(value, { day: "2-digit", month: "short" })}
      </p>
      <p className="text-[10px] text-muted-foreground">
        {format(value, { weekday: "long", year: "numeric" })}
      </p>
    </div>
  );
}

export default function TravelTicket(props: Props) {
  const Icon = icons[props.transport] ?? Plane;
  const [open, setOpen] = useState(false);
  const isImage = /\.(png|jpe?g|webp)(\?|$)/i.test(props.ticketUrl ?? "");

  return (
    <article className="rounded-2xl bg-card">
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 truncate text-base font-bold text-foreground">
            {props.destination}
          </h3>
          <span className={`shrink-0 text-[11px] font-bold ${statusColor[props.status] ?? "text-muted-foreground"}`}>
            {props.statusText}
          </span>
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{props.purpose}</p>

        <div className="mt-4 flex items-center gap-3">
          <TicketDate label={props.departureLabel} value={props.departureDate} />
          <div className="flex flex-1 items-center gap-2 text-sky-500">
            <span className="flex-1 border-t border-dashed border-border" />
            <Icon size={18} />
            <span className="flex-1 border-t border-dashed border-border" />
          </div>
          <TicketDate label={props.returnLabel} value={props.returnDate} right />
        </div>
      </div>

      {/* garis sobek tiket */}
      <div className="relative h-5">
        <span className="absolute -left-2.5 top-0 h-5 w-5 rounded-full bg-background" />
        <span className="absolute inset-x-5 top-1/2 border-t-2 border-dashed border-border" />
        <span className="absolute -right-2.5 top-0 h-5 w-5 rounded-full bg-background" />
      </div>

      <div className="flex items-center justify-between px-4 pb-3 pt-1">
      {props.ticketUrl ? (
      <a
        href={`/api/business-travels/${props.id}/ticket`}
        target="_blank"
        rel="noopener noreferrer"
        className="py-1 text-xs font-semibold text-sky-500"
      >
        Detail
      </a>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="py-1 text-xs font-semibold text-sky-500"
        >
          Detail
        </button>
      )}
        <button
          type="button"
          onClick={props.onRemove}
          className="py-1 text-xs font-semibold text-red-500"
        >
          {props.removeLabel}
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Detail tiket"
            onClick={(e) => e.stopPropagation()}
            className="mx-auto max-h-[85%] w-full max-w-[480px] overflow-y-auto rounded-t-3xl bg-card px-5 pb-10 pt-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-foreground">Tiket · {props.destination}</p>
              <button type="button" aria-label="Tutup" onClick={() => setOpen(false)} className="-m-2 p-2 text-muted-foreground">
                <X size={18} />
              </button>
            </div>

            {!props.ticketUrl ? (
              <p className="py-10 text-center text-xs text-muted-foreground">
                Tiket belum diupload oleh admin.
              </p>
            ) : (
              <>
                {isImage && (
                  <img src={props.ticketUrl} alt={`Tiket ke ${props.destination}`} className="mt-4 w-full rounded-lg" />
                )}
                <a
                  href={props.ticketUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 block rounded-full bg-[#0095DA] py-3 text-center text-xs font-bold text-white"
                >
                  Buka tiket
                </a>
              </>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
