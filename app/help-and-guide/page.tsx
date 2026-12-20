
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  CarFront,
  ClipboardCheck,
  Plane,
  Wallet,
  UserRound,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  FileText,
  ShieldCheck,
  Clock3,
  MessageCircle,
  BookOpen,
  CheckCircle2
} from "lucide-react";

type GuideCategory =
  | "Semua"
  | "Reservasi Kendaraan"
  | "Pemeriksaan Kendaraan"
  | "Perjalanan Dinas"
  | "Klaim & Reimbursement"
  | "Akun & Profil";

type GuideItem = {
  id: number;
  category: Exclude<GuideCategory, "Semua">;
  question: string;
  answer: string;
};

const categories: {
  name: GuideCategory;
  icon: typeof CarFront;
  description: string;
}[] = [
  {
    name: "Reservasi Kendaraan",
    icon: CarFront,
    description: "Pemesanan dan penggunaan kendaraan",
  },
  {
    name: "Pemeriksaan Kendaraan",
    icon: ClipboardCheck,
    description: "Pre-Use Inspection (PUI)",
  },
  {
    name: "Perjalanan Dinas",
    icon: Plane,
    description: "Pengajuan perjalanan kerja",
  },
  {
    name: "Klaim & Reimbursement",
    icon: Wallet,
    description: "Pengajuan biaya operasional",
  },
  {
    name: "Akun & Profil",
    icon: UserRound,
    description: "Informasi akun dan keamanan",
  },
];

const guides: GuideItem[] = [
  {
    id: 1,
    category: "Reservasi Kendaraan",
    question: "Bagaimana cara mengajukan reservasi kendaraan?",
    answer:
      "Buka layanan Vehicle Reservation dari halaman Home. Isi informasi tanggal penggunaan, waktu, tujuan, dan keperluan perjalanan. Periksa kembali data sebelum mengirim pengajuan.",
  },
  {
    id: 2,
    category: "Reservasi Kendaraan",
    question: "Bagaimana mengetahui reservasi kendaraan disetujui?",
    answer:
      "Buka My Request dan pilih pengajuan reservasi kendaraan. Periksa tahapan pengajuan mulai dari Pengajuan Terkirim, Pemeriksaan Data, hingga Persetujuan Atasan.",
  },
  {
    id: 3,
    category: "Reservasi Kendaraan",
    question: "Di mana melihat jadwal kendaraan yang sudah disetujui?",
    answer:
      "Pengajuan reservasi kendaraan yang telah disetujui dapat dilihat melalui My Schedule. Informasi kendaraan dan detail penggunaan dapat dibuka dengan memilih kartu jadwal.",
  },
  {
    id: 4,
    category: "Reservasi Kendaraan",
    question: "Di mana melihat riwayat penggunaan kendaraan?",
    answer:
      "Buka Vehicle History untuk melihat catatan penggunaan kendaraan sebelumnya, termasuk tanggal, kendaraan, nomor polisi, tujuan, dan informasi pengembalian yang tersedia.",
  },
  {
    id: 5,
    category: "Pemeriksaan Kendaraan",
    question: "Apa itu Pre-Use Inspection (PUI)?",
    answer:
      "Pre-Use Inspection merupakan pemeriksaan kondisi kendaraan sebelum digunakan. Karyawan mengisi checklist pemeriksaan sesuai komponen yang tersedia pada halaman Pre-Use Inspection.",
  },
  {
    id: 6,
    category: "Pemeriksaan Kendaraan",
    question: "Apa yang harus dilakukan jika kendaraan mengalami masalah?",
    answer:
      "Jangan melanjutkan penggunaan kendaraan apabila ditemukan kondisi yang berpotensi membahayakan. Catat temuan pemeriksaan dan koordinasikan dengan petugas General Affairs (GA).",
  },
  {
    id: 7,
    category: "Perjalanan Dinas",
    question: "Bagaimana cara mengajukan perjalanan dinas?",
    answer:
      "Buka layanan Travel, pilih New Travel, kemudian lengkapi informasi perjalanan seperti tujuan, tanggal keberangkatan, tanggal kembali, dan keperluan perjalanan. Kirim pengajuan setelah data diperiksa.",
  },
  {
    id: 8,
    category: "Perjalanan Dinas",
    question: "Apa perbedaan My Travel dan Summary?",
    answer:
      "My Travel digunakan untuk melihat dan memantau pengajuan perjalanan dinas. Summary digunakan untuk melihat ringkasan informasi perjalanan yang tercatat.",
  },
  {
    id: 9,
    category: "Perjalanan Dinas",
    question: "Di mana melihat status persetujuan perjalanan dinas?",
    answer:
      "Periksa pengajuan melalui My Request untuk melihat proses pemeriksaan dan persetujuan. Jadwal perjalanan yang telah disetujui dapat dilihat melalui My Schedule.",
  },
  {
    id: 10,
    category: "Klaim & Reimbursement",
    question: "Bagaimana cara mengajukan klaim?",
    answer:
      "Buka layanan Claims, pilih jenis klaim yang tersedia, lengkapi informasi pengajuan, masukkan nominal biaya, dan lampirkan dokumen pendukung jika diminta. Periksa kembali sebelum mengirim.",
  },
  {
    id: 11,
    category: "Klaim & Reimbursement",
    question: "Bagaimana mengetahui status klaim?",
    answer:
      "Buka My Request dan pilih pengajuan klaim yang ingin diperiksa. Informasi status dan tahapan persetujuan ditampilkan pada detail pengajuan.",
  },
  {
    id: 12,
    category: "Akun & Profil",
    question: "Bagaimana cara mengubah informasi profil?",
    answer:
      "Pilih ikon profil pada bagian header, kemudian buka halaman Profile. Pilih Edit Profile, ubah informasi yang diperbolehkan, lalu simpan perubahan.",
  },
  {
    id: 13,
    category: "Akun & Profil",
    question: "Bagaimana cara mengganti kata sandi?",
    answer:
      "Buka halaman Profile, masuk ke bagian Ubah Kata Sandi, masukkan kata sandi saat ini dan kata sandi baru, kemudian konfirmasi perubahan.",
  },
  {
    id: 14,
    category: "Akun & Profil",
    question: "Apa fungsi My Request?",
    answer:
      "My Request merupakan pusat pemantauan pengajuan karyawan, termasuk reservasi kendaraan, perjalanan dinas, klaim, dan layanan lain yang menggunakan alur persetujuan.",
  },
];

export default function HelpAndGuidePage() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<GuideCategory>("Semua");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const filteredGuides = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return guides.filter((guide) => {
      const matchesCategory =
        selectedCategory === "Semua" ||
        guide.category === selectedCategory;

      const matchesSearch =
        guide.question.toLowerCase().includes(keyword) ||
        guide.answer.toLowerCase().includes(keyword) ||
        guide.category.toLowerCase().includes(keyword);

      return matchesCategory && matchesSearch;
    });
  }, [search, selectedCategory]);

  const selectCategory = (category: GuideCategory) => {
    setSelectedCategory(category);
    setExpandedId(null);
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

          {/* Page Title */}
          <section className="mb-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-red-600">
              NEXUS Support Center
            </p>

            <h1 className="mt-2 text-[27px] font-bold leading-tight tracking-tight text-foreground">
              Help & Guide
            </h1>

            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Temukan panduan dan bantuan penggunaan layanan NEXUS.
            </p>
          </section>

          {/* Search */}
          <section className="mb-6">
            <div className="flex h-8 items-center gap-2 rounded-lg border border-border bg-card px-3 transition focus-within:border-sky-500">
              <Search size={16} className="shrink-0 text-muted-foreground" />

              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setExpandedId(null);
                }}
                placeholder="Cari panduan atau pertanyaan..."
                className="h-full w-full bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="text-[10px] font-semibold text-sky-700"
                >
                  Hapus
                </button>
              )}
            </div>
          </section>

          {/* Categories */}
          <section className="mb-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground">
                Kategori Panduan
              </h2>

              <span className="text-[10px] text-muted-foreground">
                {categories.length} kategori
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {categories.map((category) => {
                const Icon = category.icon;
                const active = selectedCategory === category.name;

                return (
                  <button
                    key={category.name}
                    type="button"
                    onClick={() =>
                      selectCategory(
                        active ? "Semua" : category.name
                      )
                    }
                      className={`flex min-h-[104px] flex-col items-start rounded-lg border p-3 text-left transition active:scale-[0.98] ${
                        active
                          ? "border-sky-600 bg-sky-950/30"
                          : "border-border bg-card hover:border-sky-500 hover:bg-secondary"
                      }`}
                  >
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                        active
                          ? "bg-sky-950/50 text-sky-300"
                          : "bg-secondary text-sky-400"
                      }`}
                    >
                      <Icon size={19} strokeWidth={1.8} />
                    </div>

                    <p className="mt-2 text-[11px] font-bold text-foreground">
                      {category.name}
                    </p>

                    <p className="mt-1 text-[9px] leading-4 text-muted-foreground">
                      {category.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* FAQ */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Pertanyaan Umum
                </h2>

                <p className="mt-1 text-[10px] text-muted-foreground">
                  Temukan jawaban dari pertanyaan berikut.
                </p>
              </div>

              <span className="rounded-full bg-sky-950/40 px-3 py-1.5 text-[10px] font-bold text-sky-300">
                {filteredGuides.length} Panduan
              </span>
            </div>

            {/* Active Filter */}
            {selectedCategory !== "Semua" && (
              <div className="mb-3 flex items-center justify-between rounded-lg border border-sky-900/50 bg-sky-950/30 px-3 py-2">
                <p className="text-[10px] font-semibold text-sky-300">
                  {selectedCategory}
                </p>

                <button
                  type="button"
                  onClick={() => selectCategory("Semua")}
                  className="text-[10px] font-bold text-sky-400"
                >
                  Lihat Semua
                </button>
              </div>
            )}

            {filteredGuides.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border py-12 text-center">
                <Search
                  size={32}
                  className="mx-auto mb-3 text-muted-foreground"
                />

                <p className="text-sm font-semibold text-muted-foreground">
                  Panduan tidak ditemukan
                </p>

                <p className="mt-1 px-5 text-xs leading-5 text-muted-foreground">
                  Coba gunakan kata kunci lain atau pilih kategori berbeda.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    selectCategory("Semua");
                  }}
                  className="mt-4 text-xs font-bold text-sky-700"
                >
                  Reset Pencarian
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredGuides.map((guide) => {
                  const expanded = expandedId === guide.id;

                  return (
                    <article
                      key={guide.id}
                        className={`overflow-hidden rounded-lg border transition ${
                          expanded
                            ? "border-sky-800 bg-sky-950/20"
                            : "border-border bg-card"
                        }`}
                    >
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() =>
                          setExpandedId(
                            expanded ? null : guide.id
                          )
                        }
                        className="flex w-full items-center gap-3 p-3.5 text-left"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-sky-400">
                          <CircleHelp size={17} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold leading-5 text-foreground">
                            {guide.question}
                          </p>

                          <p className="mt-1 text-[9px] text-muted-foreground">
                            {guide.category}
                          </p>
                        </div>

                        <ChevronDown
                          size={16}
                          className={`shrink-0 text-muted-foreground transition-transform ${
                            expanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {expanded && (
                        <div className="border-t border-border px-4 pb-4 pt-3">
                          <p className="text-[11px] leading-6 text-muted-foreground">
                            {guide.answer}
                          </p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Request Process */}
          <section className="mt-7 rounded-lg border border-border bg-card p-4">
            <div className="flex items-center gap-2">
             <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-950/40 text-sky-300">
                <ShieldCheck size={19} />
              </div>

              <div>
                <h3 className="text-xs font-bold text-foreground">
                  Alur Pengajuan NEXUS
                </h3>

                <p className="text-[9px] text-muted-foreground">
                  Tahapan pengajuan layanan karyawan.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {[
                {
                  title: "Pengajuan Terkirim",
                  description: "Karyawan mengirimkan formulir pengajuan.",
                  icon: FileText,
                },
                {
                  title: "Pemeriksaan Data",
                  description: "Petugas GA memeriksa kelengkapan data.",
                  icon: ClipboardCheck,
                },
                {
                  title: "Persetujuan Atasan",
                  description: "Atasan melakukan pemeriksaan dan keputusan.",
                  icon: UserRound,
                },
                {
                  title: "Selesai",
                  description: "Hasil persetujuan pengajuan.",
                  icon: CheckCircle2,
                },
              ].map((step, index) => {
                const Icon = step.icon;

                return (
                  <div
                    key={step.title}
                    className="flex items-start gap-3"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sky-400 shadow-sm">
                      <Icon size={15} />
                    </div>

                    <div className="flex-1 pt-0.5">
                      <p className="text-[11px] font-bold text-foreground">
                        {index + 1}. {step.title}
                      </p>

                      <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <Link
              href="/my-request"
              className="mt-4 flex min-h-8 items-center justify-center rounded-lg bg-sky-700 text-xs font-semibold text-white transition hover:bg-sky-800"
            >
              Lihat My Request
            </Link>
          </section>

          {/* Support Information */}
          <section className="mt-5 rounded-lg border border-border p-4">
            <div className="flex items-center gap-2">
              <MessageCircle
                size={19}
                className="text-sky-400"
              />

              <h3 className="text-xs font-bold text-foreground">
                Masih Membutuhkan Bantuan?
              </h3>
            </div>

            <p className="mt-2 text-[10px] leading-5 text-muted-foreground">
              Jika mengalami kendala atau membutuhkan bantuan lebih lanjut,
              silakan hubungi administrator atau petugas General Affairs (GA)
              melalui kanal komunikasi internal perusahaan.
            </p>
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
