"use client";

import { useLanguage } from "../context/LanguageContext";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  CarFront,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  Coffee,
  LogOut,
  Plus,
  ReceiptText,
  Trash2,
  Utensils,
  Fuel,
  MoreHorizontal,
} from "lucide-react";

type Claim = {
  id: string;
  category: string;
  date: string;
  reference: string;
  description: string;
  amount: number;
  receiptUrl?: string | null;
  fuelType?: string;
  liters?: number;
  pricePerLiter?: number;
  stationLocation?: string;
  status?: string;
};

type ClaimApiResponse = {
  id: string;
  category: string;
  transactionDate: string;
  reference: string | null;
  description: string;
  amount: string | number;
  fuelType: string | null;
  liters: string | number | null;
  pricePerLiter: string | number | null;
  stationLocation: string | null;
  status: string;
  receiptUrl: string | null;
};

type EmployeeProfile = {
  fullName: string;
  position: string | null;
  employeeCode: string;
  email: string | null;
  department: string | null;
};

type ClaimRequestProgress = {
  id: string;
  requestNumber: string;
  totalAmount: string | number;
  status: string;
  notes: string | null;
  reviewNote: string | null;
  createdAt: string;

  employee: {
    fullName: string;
    position: string | null;
    employeeCode: string;
    department: string | null;
    workLocation: string | null;
    user: {
      email: string | null;
    } | null;
  };

  claims: {
    id: string;
    category: string;
    transactionDate: string;
    description: string;
    amount: string | number;
    status: string;
    reference: string | null;
  }[];

  reviews: {
    stage: string;
    decision: string;
    note: string | null;
    createdAt: string;
    reviewer: {
      email: string;
      employee: {
        fullName: string;
        position: string | null;
      } | null;
    };
  }[];
};

const categories = [
  { name: "Car Wash", icon: CarFront },
  { name: "Meals", icon: Utensils },
  { name: "Toll Fee", icon: ReceiptText },
  { name: "Fuel", icon: Fuel },
  { name: "Others", icon: MoreHorizontal },
];

const categoryToEnum: Record<string, string> = {
  "Car Wash": "CAR_WASH",
  Meals: "MEALS",
  "Toll Fee": "TOLL_FEE",
  Fuel: "FUEL",
  Others: "OTHERS",
};

const enumToCategory: Record<string, string> = {
  CAR_WASH: "Car Wash",
  MEALS: "Meals",
  TOLL_FEE: "Toll Fee",
  FUEL: "Fuel",
  OTHERS: "Others",
};

const formatRupiah = (amount: number) =>
  "Rp. " + amount.toLocaleString("id-ID");

function ClaimRequestsProgress({
  requests,
}: {
  requests: ClaimRequestProgress[];
}) {
  const { t } = useLanguage();
    const reviewStages = [
    { stage: "GA", label: "General Affairs" },
    { stage: "BRANCH_HEAD", label: t.claimBranch },
    { stage: "TREASURER", label: t.claimFinance },
  ] as const;


  const requestStatusLabels: Record<string, string> = {
  PENDING_GA: t.claimWaitingReview,
  PENDING_BRANCH_HEAD: t.claimWaitingReview,
  PENDING_TREASURER: t.claimWaitingReview,
  PROCESSING_PAYMENT: t.claimProcessing,
  PAID: t.claimPaid,
  REJECTED: t.claimRejected,
  };

async function downloadRequestPdf(request: ClaimRequestProgress) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const formatPdfDate = (value: string) =>
    new Date(value).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  const getReview = (stage: string) =>
    request.reviews.find((review) => review.stage === stage);

  // Header PDF: logo PLN Icon Plus di kiri, tanpa judul di kanan
  const logoResponse = await fetch("/logo-icon-plus.png");

  if (!logoResponse.ok) {
    throw new Error("File logo PLN Icon Plus tidak ditemukan di folder public");
  }

  const logoBlob = await logoResponse.blob();

  const logoDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gagal membaca file logo"));
    reader.readAsDataURL(logoBlob);
  });

  doc.addImage(
    logoDataUrl,
    logoDataUrl.startsWith("data:image/jpeg") ? "JPEG" : "PNG",
    margin,
    12,
    32,
    14
  );

  doc.setDrawColor(80);
  doc.line(margin, 29, pageWidth - margin, 29);

  // Informasi pengajuan dalam dua kolom, dengan garis seperti formulir cetak
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");

  const leftX = margin;
  const rightX = pageWidth / 2 + 4;
  const columnWidth = pageWidth / 2 - margin - 6;

  function drawField(
    label: string,
    value: string,
    x: number,
    y: number,
    width: number
  ) {
    const labelWidth = 27;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.text(label, x, y);

    doc.setFont("helvetica", "normal");
    doc.text(":", x + labelWidth - 2, y);

    const valueX = x + labelWidth + 1;
    const maxTextWidth = width - labelWidth - 2;
    const lines = doc.splitTextToSize(value || "-", maxTextWidth);

    doc.text(lines[0] ?? "-", valueX, y);
    doc.setDrawColor(120);
    doc.setLineWidth(0.15);
    doc.line(valueX, y + 2, x + width, y + 2);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("INFORMASI KARYAWAN", leftX, 37);
  doc.text("INFORMASI REQUEST", rightX, 37);

  const leftFields = [
    ["Tanggal Request", formatPdfDate(request.createdAt)],
    ["Nama Pemohon", request.employee.fullName],
    ["Email Pemohon", request.employee.user?.email ?? "-"],
    ["Lokasi Kerja", request.employee.workLocation ?? "-"],
    ["Departemen", request.employee.department ?? "-"],
    ["Jabatan / ID", `${request.employee.position || "-"} / ${request.employee.employeeCode}`],
  ];

  const rightFields = [
    ["Nomor Request", request.requestNumber],
    ["Status", requestStatusLabels[request.status] ?? request.status],
    ["Jumlah Item", `${request.claims.length} klaim`],
    ["Total Pengajuan", formatRupiah(Number(request.totalAmount))],
    ["Catatan", request.notes || "-"],
  ];

  leftFields.forEach(([label, value], index) => {
    drawField(label, value, leftX, 45 + index * 8, columnWidth);
  });

  rightFields.forEach(([label, value], index) => {
    drawField(label, value, rightX, 45 + index * 8, columnWidth);
  });

  // Tabel klaim bergaris seperti formulir
  const claimRows = request.claims.map((claim, index) => [
    String(index + 1),
    claim.category.replaceAll("_", " "),
    `${claim.description}${claim.reference ? `\nRef: ${claim.reference}` : ""}`,
    formatPdfDate(claim.transactionDate),
    formatRupiah(Number(claim.amount)),
  ]);

  // Sediakan baris kosong agar tampil seperti form cetak.
  const blankRowCount = Math.max(0, 8 - claimRows.length);
  for (let index = 0; index < blankRowCount; index += 1) {
    claimRows.push(["", "", "", "", ""]);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("DAFTAR KLAIM", margin, 98);

  autoTable(doc, {
    startY: 102,
    margin: { left: margin, right: margin },
    head: [[
      "No.",
      "Kategori Klaim",
      "Deskripsi / Referensi",
      "Tgl. Transaksi",
      "Nominal",
    ]],
    body: claimRows,
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 7,
      cellPadding: 2.2,
      overflow: "linebreak",
      valign: "middle",
      lineColor: [70, 70, 70],
      lineWidth: 0.15,
      minCellHeight: 8,
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      fontStyle: "bold",
      halign: "center",
      minCellHeight: 12,
    },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 31 },
      2: { cellWidth: "auto" },
      3: { cellWidth: 29, halign: "center" },
      4: { cellWidth: 29, halign: "right" },
    },
  });

  const tableEndY =
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 74;

  let sectionY = tableEndY + 9;

  // Total
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("TOTAL PENGAJUAN", margin, sectionY);
  doc.text(
    formatRupiah(Number(request.totalAmount)),
    pageWidth - margin,
    sectionY,
    { align: "right" }
  );

  sectionY += 9;

  // Notes
  doc.setFontSize(9);
  doc.text("Catatan:", margin, sectionY);
  sectionY += 5;

  doc.setFont("helvetica", "normal");
  const notesText = request.notes || "-";
  const noteLines = doc.splitTextToSize(notesText, contentWidth);
  doc.text(noteLines, margin, sectionY);

  sectionY += noteLines.length * 4 + 10;

  // Kotak tanda tangan
  const signatureStages = [
    {
      label: "Pemohon",
      name: request.employee.fullName,
      detail: request.employee.position || "Karyawan",
      date: formatPdfDate(request.createdAt),
    },
    {
      label: "GA",
      name:
        getReview("GA")?.reviewer.employee?.fullName ??
        getReview("GA")?.reviewer.email ??
        "Menunggu pemeriksaan",
      detail: "General Affairs",
      date: getReview("GA")
        ? formatPdfDate(getReview("GA")!.createdAt)
        : "Nama / tanggal / tanda tangan",
    },
    {
      label: "Branch Head",
      name:
        getReview("BRANCH_HEAD")?.reviewer.employee?.fullName ??
        getReview("BRANCH_HEAD")?.reviewer.email ??
        "Menunggu pemeriksaan",
      detail: "Kepala Cabang",
      date: getReview("BRANCH_HEAD")
        ? formatPdfDate(getReview("BRANCH_HEAD")!.createdAt)
        : "Nama / tanggal / tanda tangan",
    },
    {
      label: "Finance",
      name:
        getReview("TREASURER")?.reviewer.employee?.fullName ??
        getReview("TREASURER")?.reviewer.email ??
        "Menunggu pemeriksaan",
      detail: "Finance / Bendahara",
      date: getReview("TREASURER")
        ? formatPdfDate(getReview("TREASURER")!.createdAt)
        : "Nama / tanggal / tanda tangan",
    },
  ];

  const signatureBoxHeight = 40;
  const signatureGap = 2;
  const signatureBoxWidth =
    (contentWidth - signatureGap * 3) / signatureStages.length;

  if (sectionY + signatureBoxHeight > pageHeight - 12) {
    doc.addPage();
    sectionY = 20;
  }

  signatureStages.forEach((stage, index) => {
    const x = margin + index * (signatureBoxWidth + signatureGap);

    doc.setDrawColor(100);
    doc.rect(x, sectionY, signatureBoxWidth, signatureBoxHeight);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(stage.label, x + signatureBoxWidth / 2, sectionY + 5, {
      align: "center",
    });

    // Ruang kosong untuk tanda tangan
    doc.setDrawColor(190);
    doc.line(x + 4, sectionY + 25, x + signatureBoxWidth - 4, sectionY + 25);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    const nameLines = doc.splitTextToSize(
      stage.name,
      signatureBoxWidth - 6
    );
    doc.text(nameLines, x + signatureBoxWidth / 2, sectionY + 30, {
      align: "center",
    });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);
    doc.text(stage.detail, x + signatureBoxWidth / 2, sectionY + 35, {
      align: "center",
    });
    doc.text(stage.date, x + signatureBoxWidth / 2, sectionY + 38, {
      align: "center",
    });
  });

  const safeFileName = request.requestNumber.replace(
    /[^a-zA-Z0-9-_]/g,
    "_"
  );
  doc.save(`Claim-${safeFileName}.pdf`);
}


  if (requests.length === 0) {
    return (
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-sm font-bold text-foreground">
          {t.claimStatus}
        </h2>
        <p className="mt-2 text-xs text-muted-foreground">
          Belum ada pengajuan klaim yang dikirim.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-sm font-bold text-foreground">
          {t.claimStatus}
        </h2>
        <p className="mt-1 text-[10px] text-muted-foreground">
          {t.claimTrackProgress}
        </p>
      </div>

      {requests.map((request) => (
        <article
          key={request.id}
          className="rounded-xl border border-border bg-card p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] text-muted-foreground">{t.claimRequestNumber}</p>
              <p className="mt-0.5 break-all text-xs font-bold text-foreground">
                {request.requestNumber}
              </p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {new Date(request.createdAt).toLocaleDateString("id-ID")}
                {" · "}
                {request.claims.length} item
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-2">
              <span className="rounded-full bg-sky-950/40 px-2.5 py-1 text-center text-[9px] font-bold text-sky-300">
                {requestStatusLabels[request.status] ?? request.status}
              </span>

              <button
                type="button"
                onClick={() => void downloadRequestPdf(request)}
                className="rounded-full bg-blue-700 px-2.5 py-1 text-center text-[9px] font-bold text-white hover:bg-blue-800"
              >
                {t.claimDownloadPdf}
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-[11px]">
            <span className="text-muted-foreground">Total pengajuan</span>
            <span className="font-bold text-foreground">
              {formatRupiah(Number(request.totalAmount))}
            </span>
          </div>

          <ol className="relative mt-4 space-y-3">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 left-[9px] top-2 w-px bg-border"
            />

            <li className="relative z-10 flex gap-3">
            <span className="relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-500 bg-emerald-500 text-white">
              <Check size={12} strokeWidth={3} />
            </span>
            <div>
              <p className="text-[10px] font-semibold text-emerald-400">
                {t.claimApplicant}
              </p>
              <p className="mt-0.5 text-[9px] text-muted-foreground">
                {request.employee.fullName}
                {request.employee.position
                  ? ` (${request.employee.position})`
                  : ""}
              </p>
            </div>
          </li>

            {reviewStages.map((stage) => {
              const review = request.reviews.find(
                (item) => item.stage === stage.stage
              );

              const isRejected = review?.decision === "REJECTED";
              const isApproved = review?.decision === "APPROVED";
              const isCurrent =
                request.status === `PENDING_${stage.stage}`;

              const markerClass = isRejected
                ? "border-red-500 bg-red-500 text-white"
                : isApproved
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : isCurrent
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-border bg-card text-muted-foreground";

              return (
                <li key={stage.stage} className="relative z-10 flex gap-3">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[9px] font-bold ${markerClass}`}
                  >
                    {isApproved ? "✓" : isRejected ? "×" : isCurrent ? "•" : ""}
                  </span>

                <div
                  className={`text-[10px] font-semibold ${
                    isRejected
                      ? "text-red-400"
                      : isApproved
                        ? "text-emerald-400"
                        : isCurrent
                          ? "text-sky-400"
                          : "text-muted-foreground"
                  }`}
                >
                  {stage.label}

                  <p className="mt-0.5 text-[9px] text-muted-foreground">
                    {review
                      ? ` ${
                          review.reviewer.employee?.fullName ??
                          review.reviewer.email
                        }${
                          review.reviewer.employee?.position
                            ? ` (${review.reviewer.employee.position})`
                            : ""
                        }`
                      : isCurrent
                        ? "Menunggu pemeriksaan"
                        : "Belum diproses"}
                  </p>

                  {/* {isCurrent ? " — sedang diproses" : ""}
                  {isRejected ? " — ditolak" : ""}
                  {isApproved ? " — disetujui" : ""} */}
                </div>
                </li>
              );
            })}

          <li className="relative z-10 flex gap-3">
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[9px] font-bold ${
                request.status === "PROCESSING_PAYMENT" ||
                request.status === "PAID"
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : "border-border bg-card text-muted-foreground"
              }`}
            >
              {request.status === "PROCESSING_PAYMENT" ||
              request.status === "PAID"
                ? "✓"
                : ""}
            </span>

            <div>
              <p
                className={`text-[10px] font-semibold ${
                  request.status === "PROCESSING_PAYMENT" ||
                  request.status === "PAID"
                    ? "text-emerald-400"
                    : "text-muted-foreground"
                }`}
              >
                {request.status === "PAID"
                  ? "Klaim selesai / cair"
                  : request.status === "PROCESSING_PAYMENT"
                    ? "Menunggu pencairan"
                    : "Pencairan"}
              </p>
            </div>
          </li>
          </ol>

          {request.status === "REJECTED" && request.reviewNote && (
            <div className="mt-3 rounded-lg border border-red-900/50 bg-red-950/30 p-3">
              <p className="text-[10px] font-bold text-red-300">
                Alasan penolakan
              </p>
              <p className="mt-1 whitespace-pre-wrap text-[10px] text-red-300">
                {request.reviewNote}
              </p>
            </div>
          )}

          {request.notes && (
            <p className="mt-3 border-t border-border pt-3 text-[9px] text-muted-foreground">
              Catatan Anda: {request.notes}
            </p>
          )}
        </article>
      ))}
    </section>
  );
}

export default function ReimbursementPage() {
  const {t} = useLanguage();

  const categoryLabels: Record<string, string> = {
  "Car Wash": t.claimCarWash,
  Meals: t.claimMeals,
  "Toll Fee": t.claimTollFee,
  Fuel: t.claimFuel,
  Others: t.claimOthers,
  };

  const [view, setView] = useState<"form" | "claims" | "summary">("form");
  const [category, setCategory] = useState("Car Wash");
  const [date, setDate] = useState("");
  const [reference, setReference] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [stationLocation, setStationLocation] = useState("");
  const [fuelType, setFuelType] =useState("");
  const [liters, setLiters] = useState("");
  const [pricePerLiter, setPricePerLiter] = useState("");
  const [notes, setNotes] = useState("");
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [employeeProfile, setEmployeeProfile] = useState<EmployeeProfile | null>(null);
  const [claimRequests, setClaimRequests] = useState<ClaimRequestProgress[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState("");

  useEffect(() => {
  let active = true;

  async function fetchClaimRequests() {
    try {
      setRequestsLoading(true);
      setRequestsError("");

      const response = await fetch("/api/claims/requests", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal mengambil status pengajuan klaim"
        );
      }

      if (active) {
        setClaimRequests(
          Array.isArray(result.data) ? result.data : []
        );
      }
    } catch (error) {
      console.error("FETCH CLAIM REQUESTS ERROR:", error);

      if (active) {
        setRequestsError(
          error instanceof Error
            ? error.message
            : "Gagal mengambil status pengajuan klaim"
        );
      }
    } finally {
      if (active) setRequestsLoading(false);
    }
  }

  fetchClaimRequests();

  return () => {
    active = false;
  };
  }, []);

  useEffect(() => {
  async function fetchEmployeeProfile() {
    try {
      const response = await fetch("/api/claims/profile");

      if (!response.ok) {
        const result = await response.json();
        throw new Error(
          result.message || "Gagal mengambil informasi karyawan"
        );
      }

      const data: EmployeeProfile = await response.json();
      setEmployeeProfile(data);
    } catch (error) {
      console.error("FETCH EMPLOYEE PROFILE ERROR:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Gagal mengambil informasi karyawan"
      );
    }
  }

  fetchEmployeeProfile();
  }, []);
  
  useEffect(() => {
  async function fetchClaims() {
    try {
      setLoading(true);

      const response = await fetch("/api/claims");

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || "Gagal mengambil data klaim");
      }

      const data = await response.json();

      const formattedClaims: Claim[] = (data as ClaimApiResponse[]).map((claim) => ({
        id: claim.id,
        category: enumToCategory[claim.category] || claim.category,
        date: String(claim.transactionDate).slice(0, 10),
        reference: claim.reference || "",
        description: claim.description,
        amount: Number(claim.amount),
        fuelType: claim.fuelType || undefined,
        liters: claim.liters != null ? Number(claim.liters) : undefined,
        pricePerLiter:
          claim.pricePerLiter != null
            ? Number(claim.pricePerLiter)
            : undefined,
        stationLocation: claim.stationLocation || undefined,
        status: claim.status,
        receiptUrl: claim.receiptUrl,
      }));

      setClaims(formattedClaims);
    } catch (error) {
      console.error("FETCH CLAIMS ERROR:", error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Gagal mengambil data klaim"
      );
    } finally {
      setLoading(false);
    }
  }

  fetchClaims();
  }, []);

  const draftClaims = claims.filter((claim) => claim.status === "DRAFT");

  const total = claims.reduce((sum, claim) => sum + claim.amount, 0);
  const draftTotal = draftClaims.reduce(
    (sum, claim) => sum + claim.amount,
    0
  );

  const fuelTotal =
    (Number(liters) || 0) * (Number(pricePerLiter) || 0);
  

  const inputClass =
    "h-10 w-full rounded-md border border-border bg-input px-2.5 text-xs text-foreground outline-none transition focus:border-red-400 focus:ring-2 focus:ring-red-950/30";

  const labelClass = "mb-1.5 block text-[11px] font-semibold text-muted-foreground";

  async function addClaim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      setSaving(true);
      setMessage("");

      const claimAmount =
        category === "Fuel" ? fuelTotal : Number(amount);

      // 1. Simpan data klaim ke database
      const response = await fetch("/api/claims", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          category: categoryToEnum[category],
          transactionDate: date,
          reference: reference.trim() || null,
          description: description.trim(),
          amount: claimAmount,
          fuelType: category === "Fuel" ? fuelType : null,
          liters: category === "Fuel" ? Number(liters) : null,
          pricePerLiter:
            category === "Fuel" ? Number(pricePerLiter) : null,
          stationLocation:
            category === "Fuel" ? stationLocation.trim() : null,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan klaim");
      }

      const savedClaim = result.data;

      // 2. Upload bukti transaksi jika file dipilih
      let uploadWarning = "";

      if (receiptFile) {
        const formData = new FormData();

        formData.append("file", receiptFile);
        formData.append("claimId", savedClaim.id);

        const uploadResponse = await fetch("/api/claims/upload", {
          method: "POST",
          body: formData,
        });

        const uploadResult = await uploadResponse.json();

        if (!uploadResponse.ok) {
          uploadWarning =
            uploadResult.message || "Bukti transaksi gagal diunggah.";
        }
      }

      // 3. Masukkan klaim ke tampilan
      const newClaim: Claim = {
        id: savedClaim.id,
        category:
          enumToCategory[savedClaim.category] || savedClaim.category,
        date: String(savedClaim.transactionDate).slice(0, 10),
        reference: savedClaim.reference || "",
        description: savedClaim.description,
        amount: Number(savedClaim.amount),
        fuelType: savedClaim.fuelType || undefined,
        liters:
          savedClaim.liters != null
            ? Number(savedClaim.liters)
            : undefined,
        pricePerLiter:
          savedClaim.pricePerLiter != null
            ? Number(savedClaim.pricePerLiter)
            : undefined,
        stationLocation: savedClaim.stationLocation || undefined,
        status: savedClaim.status,
      };

      setClaims((current) => [newClaim, ...current]);
      setSubmitted(false);

      // 4. Reset form
      setDate("");
      setReference("");
      setDescription("");
      setAmount("");
      setFuelType("");
      setLiters("");
      setPricePerLiter("");
      setStationLocation("");
      setReceiptFile(null);

      setMessage(
        uploadWarning
          ? `Claim berhasil disimpan, tetapi ${uploadWarning}`
          : "Claim dan bukti transaksi berhasil disimpan."
      );

      setView("claims");
    } catch (error) {
      console.error("ADD CLAIM ERROR:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menyimpan klaim"
      );
    } finally {
      setSaving(false);
    }
  }

  async function removeClaim(id: string) {
    try {
      setMessage("");

      const response = await fetch("/api/claims", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus klaim");
      }

      setClaims((current) =>
        current.filter((claim) => claim.id !== id)
      );

      setMessage("Claim berhasil dihapus dari database.");
    } catch (error) {
      console.error("REMOVE CLAIM ERROR:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menghapus klaim"
      );
    }
  }

  function openSummary() {
    setMessage("");
    setView("summary");
  }

  async function confirmClaim() {
    if (saving || draftClaims.length === 0) return;

    try {
      setSaving(true);
      setMessage("");

      const response = await fetch("/api/claims/submit", {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Gagal mengirim pengajuan klaim"
        );
      }

      const submittedIds = new Set<string>(
        Array.isArray(result.data?.claims)
          ? result.data.claims.map((claim: { id: string }) => claim.id)
          : []
      );

      // Draft yang berhasil dikirim dihapus dari My Claim.
      setClaims((current) =>
        current.filter((claim) => !submittedIds.has(claim.id))
      );

      setSubmitted(true);
      setMessage(
        result.data?.requestNumber
          ? `Pengajuan berhasil dikirim. Nomor request: ${result.data.requestNumber}`
          : result.message || "Pengajuan berhasil dikirim ke admin."
      );

      // Perbarui daftar progress agar request baru langsung terlihat di Summary.
      try {
        const progressResponse = await fetch("/api/claims/requests", {
          cache: "no-store",
        });

        if (progressResponse.ok) {
          const progressResult = await progressResponse.json();
          setClaimRequests(
            Array.isArray(progressResult.data) ? progressResult.data : []
          );
        }
      } catch (progressError) {
        console.error("REFRESH CLAIM PROGRESS ERROR:", progressError);
        // Submit sudah berhasil; refresh progress dapat dicoba saat membuka Summary.
      }
    } catch (error) {
      console.error("SUBMIT CLAIM ERROR:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengirim pengajuan klaim"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto min-h-screen w-full max-w-[480px] overflow-hidden bg-background">

        {/* Header */}
        <header className="flex items-center justify-between bg-background px-5 pb-4 pt-5">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Back to Home"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground transition hover:bg-secondary"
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
              {t.claimOperationalServices}
            </p>

            <h1 className="mt-2 text-[27px] font-bold leading-[1.2] tracking-[-1px] text-foreground">
              {t.claimTitle}
            </h1>

            <p className="mt-1.5 max-w-[310px] text-[12px] leading-[1.3] text-muted-foreground">
              {t.claimDescription}
            </p>
          </section>

          {/* Navigation */}
          <div className="mb-5 grid grid-cols-3 gap-1 rounded-full bg-secondary p-1">
            {[
              { id: "form", label: t.claimNew },
              { id: "claims", label: t.claimMine },
              { id: "summary", label: t.claimSummary },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === "summary") {
                    openSummary();
                  } else {
                    setView(item.id as "form" | "claims");
                    setMessage("");
                  }
                }}
                className={`h-9 rounded-full text-[11px] font-bold transition ${
                  view === item.id
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-card/40"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {message && (
            <div className="mb-4 rounded-lg border border-border bg-card px-3 py-2 text-[11px] text-muted-foreground">
              {message}
            </div>
          )}

          {/* New Claim */}
          {view === "form" && (
            <>
              <section className="mb-5">
                <h2 className="mb-3 text-[14px] font-bold text-foreground">
                  {t.claimCategory}
                </h2>

                <div className="grid grid-cols-5 gap-2">
                  {categories.map((item) => {
                    const Icon = item.icon;
                    const active = category === item.name;

                    return (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => setCategory(item.name)}
                        className="flex min-w-0 flex-col items-center gap-1.5"
                      >
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-full border transition ${
                          active
                            ? "border-sky-600 bg-sky-100 text-sky-700 dark:border-sky-600 dark:bg-sky-950/30 dark:text-sky-300"
                            : "border-border bg-card text-muted-foreground"
                        }`}
                      >
                          <Icon size={19} strokeWidth={1.6} />
                        </span>
                        <span className="text-center text-[8px] text-muted-foreground">
                          {categoryLabels[item.name] ?? item.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="mb-5 rounded-xl border border-border/80 bg-card p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-xs font-bold text-foreground">
                    {t.claimDetailTransaction}
                  </h2>
                  <ReceiptText size={15} className="text-muted-foreground" />
                </div>

                <div className="mb-4 h-px bg-slate-400/80" />

                <form onSubmit={addClaim} className="space-y-3">
                  <div>
                    <label className={labelClass} htmlFor="transactionDate">
                      {t.claimDate} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="transactionDate"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="reference">
                      {t.claimReference}
                    </label>
                    <input
                      id="reference"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      placeholder="Enter vehicle or trip reference"
                      className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="description">
                      {t.claimDescriptionLabel} <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Enter expense description"
                      className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                      required
                    />
                  </div>

                  
          {category === "Fuel" && (
  <>
          <div>
            <label className={labelClass} htmlFor="fuelType">
              {t.claimFuelType} <span className="text-red-600">*</span>
            </label>
            <select
              id="fuelType"
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value)}
              className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
              required
            >
              <option value="">Pilih jenis BBM</option>
              <option value="Pertalite">Pertalite</option>
              <option value="Pertamax">Pertamax</option>
            </select>
          </div>

          <div>
            <label className={labelClass} htmlFor="liters">
              {t.claimLiters} <span className="text-red-600">*</span>
            </label>
            <input
              id="liters"
              type="number"
              min="0.01"
              step="0.01"
              value={liters}
              onChange={(e) => setLiters(e.target.value)}
              placeholder="Masukkan jumlah liter"
              className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
              required
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="pricePerLiter">
               {t.claimPricePerLiter} <span className="text-red-600">*</span>
            </label>
            <input
              id="pricePerLiter"
              type="number"
              min="1"
              step="1"
              value={pricePerLiter}
              onChange={(e) => setPricePerLiter(e.target.value)}
              placeholder="Masukkan harga per liter"
              className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
              required
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="stationLocation">
              {t.claimStationLocation} <span className="text-red-600">*</span>
            </label>
            <input
              id="stationLocation"
              value={stationLocation}
              onChange={(e) => setStationLocation(e.target.value)}
              placeholder="Nama atau lokasi SPBU"
              className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
              required
            />
          </div>

          <div>
            <label className={labelClass}>Total Biaya BBM</label>
            <div className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] font-semibold text-muted-foreground outline-none focus:border-red-400">
              {formatRupiah(fuelTotal)}
            </div>
          </div>
            </>
          )}

          {category !== "Fuel" && (
            <div>
              <label className={labelClass} htmlFor="amount">
                {t.claimAmount} <span className="text-red-600">*</span>
              </label>
              <input
                id="amount"
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount"
                className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400"
                required
              />
            </div>
          )}

            <div>
              <label className={labelClass} htmlFor="receipt">
                {t.claimReceipt}
              </label>

              <input
                id="receipt"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;

                  if (!file) {
                    setReceiptFile(null);
                    return;
                  }

                  const allowedTypes = [
                    "image/jpeg",
                    "image/png",
                    "image/webp",
                    "application/pdf",
                  ];

                  if (!allowedTypes.includes(file.type)) {
                    setMessage("Format file harus JPG, PNG, WebP, atau PDF.");
                    e.target.value = "";
                    setReceiptFile(null);
                    return;
                  }

                  if (file.size > 5 * 1024 * 1024) {
                    setMessage("Ukuran file maksimal 5 MB.");
                    e.target.value = "";
                    setReceiptFile(null);
                    return;
                  }

                  setReceiptFile(file);
                  setMessage("");
                }}
                className="w-full min-w-0 rounded-md border border-border bg-card px-2 py-2 text-[10px] text-muted-foreground outline-none focus:border-red-400 file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-[10px] file:font-semibold file:text-foreground"
              />

              <p className="mt-1 text-[9px] text-muted-foreground">
                {t.inspectionPhotoLimit}
              </p>

              {receiptFile && (
                <p className="mt-2 text-[10px] font-medium text-emerald-400">
                  File dipilih: {receiptFile.name}
                </p>
              )}
            </div>

                  <button
                    type="submit"
                    className="flex min-h-7 w-full items-center justify-center gap-1.5 rounded-md bg-[#0095DA] px-3 py-2 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#007AB8] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Plus size={15} />
                    {t.claimAdd}
                  </button>
                </form>
              </section>
            </>
          )}

          {/* My Claim */}
          {view === "claims" && (
            <>
              <section className="mb-5">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-[14px] font-bold text-foreground">
                      {t.claimMine}
                    </h2>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      {t.claimManage}
                    </p>
                  </div>

                  <span className="rounded-full bg-red-950/40 px-3 py-1 text-[10px] font-bold text-red-300">
                    {claims.length} item(s)
                  </span>
                </div>

                <div className="mb-1 h-px bg-border" />

                {loading ? (
                <div className="py-10 text-center">
                  <p className="text-xs text-muted-foreground">
                    Loading claims...
                  </p>
                </div>
              ) : claims.length === 0 ? (
                  <div className="py-10 text-center">
                    <ReceiptText
                      size={30}
                      className="mx-auto mb-2 text-muted-foreground"
                    />
                    <p className="text-xs font-semibold text-muted-foreground">
                      {t.claimNoAdd}
                    </p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {t.claimNo}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {claims.map((claim, index) => (
                      <div key={claim.id} className="py-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-bold text-foreground">
                              {index + 1}. {claim.category}
                            </p>
                            <p className="mt-0.5 text-[10px] text-muted-foreground">
                              {claim.date} · {claim.description}
                            </p>
                            {claim.reference && (
                              <p className="mt-0.5 text-[9px] text-muted-foreground">
                                {claim.reference}
                              </p>
                            )}
                          </div>
                          {claim.receiptUrl && (
                            <a
                              href={`/api/claims/${claim.id}/receipt`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-flex items-center gap-1 rounded-md bg-sky-950/40 px-2.5 py-1.5 text-[10px] font-semibold text-sky-300 transition hover:bg-sky-950/60"
                            >
                              <ReceiptText size={12} />
                              {t.claimView}
                            </a>
                          )}

                          <p className="shrink-0 text-[11px] font-bold text-foreground">
                            {formatRupiah(claim.amount)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeClaim(claim.id)}
                          className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-red-400 transition hover:text-red-300"
                        >
                          <Trash2 size={12} />
                          {t.claimRemove}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 border-t border-border pt-3">
                  <div className="flex items-center justify-between text-xs font-bold text-foreground">
                    <span>Total Reimbursement</span>
                    <span>{formatRupiah(total)}</span>
                  </div>
                </div>
              </section>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex h-8 w-full items-center justify-center gap-2 rounded-md bg-[#0095DA] px-3 py-0 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#007AB8] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Plus size={15} />
                  {saving ? "Saving..." : t.claimAdd}
                </button>

                <button
                  type="button"
                  onClick={confirmClaim}
                  disabled={saving || draftClaims.length === 0}
                  className="h-8 rounded-lg bg-red-600 px-3 py-0 text-[10px] font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground">
                  {t.claimSubmit}
                </button>
              </div>
            </>
          )}

          {/* Claim Progress / History */}
          {view === "summary" && (
            <section className="space-y-4">
              {requestsLoading ? (
                <div className="rounded-xl border border-border bg-card p-5 text-xs text-muted-foreground">
                  {t.claimStatusReimburs}
                </div>
              ) : requestsError ? (
                <div className="rounded-xl border border-red-900/50 bg-red-950/30 p-4 text-xs text-red-300">
                  {requestsError}
                </div>
              ) : (
                <ClaimRequestsProgress requests={claimRequests} />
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
    </main>
  );
}
