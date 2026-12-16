"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Edit3 } from "lucide-react";

type ProfileData = {
  name: string;
  employeeId: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  location: string;
  joinDate: string;
};

const fields: {
  key: keyof ProfileData;
  label: string;
  editable: boolean;
}[] = [
  { key: "name", label: "Nama Lengkap", editable: true },
  { key: "employeeId", label: "ID Karyawan", editable: false },
  { key: "email", label: "Email Perusahaan", editable: false },
  { key: "phone", label: "Nomor Telepon", editable: true },
  { key: "department", label: "Departemen", editable: true },
  { key: "position", label: "Jabatan", editable: true },
  { key: "location", label: "Lokasi Kerja", editable: true },
  { key: "joinDate", label: "Tanggal Bergabung", editable: false },
];

export default function PersonalInfoPage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [draft, setDraft] = useState<ProfileData | null>(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetch("/api/profile", { cache: "no-store" });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Gagal mengambil data profil.");
        }

        setProfile(data);
        setDraft(data);
      } catch (error) {
        setNotice(
          error instanceof Error ? error.message : "Gagal mengambil data profil."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadProfile();
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;

    try {
      setSaving(true);
      setNotice("");

      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name,
          phone: draft.phone,
          department: draft.department,
          position: draft.position,
          location: draft.location,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal memperbarui profil.");
      }

      setProfile(data.profile);
      setDraft(data.profile);
      setEditing(false);
      setNotice(data.message || "Profil berhasil diperbarui.");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Gagal memperbarui profil."
      );
    } finally {
      setSaving(false);
    }
  }

  function cancelEditing() {
    if (profile) setDraft({ ...profile });
    setEditing(false);
    setNotice("");
  }

  return (
    <main className="min-h-dvh bg-slate-50">
      <div className="mx-auto min-h-dvh w-full max-w-[480px]">
        <header className="flex items-center gap-3 bg-[#07517A] px-5 py-4 text-white">
          <Link
            href="/profile"
            aria-label="Kembali ke profil"
            className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-white/10"
          >
            <ArrowLeft size={20} />
          </Link>

          <div>
            <h1 className="text-base font-bold">Informasi Pribadi</h1>
            <p className="text-xs text-white/70">Data profil karyawan Anda</p>
          </div>
        </header>

        <section className="px-5 py-6">
          {notice && (
            <p
              role="status"
              className="mb-4 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-800"
            >
              {notice}
            </p>
          )}

          {loading ? (
            <p className="text-sm text-slate-500">Memuat informasi profil...</p>
          ) : !profile || !draft ? (
            <p className="text-sm text-slate-500">
              Informasi profil tidak tersedia.
            </p>
          ) : (
            <form
              onSubmit={saveProfile}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Data Karyawan
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {editing
                      ? "Perbarui informasi yang dapat diedit."
                      : "Informasi akun dan pekerjaan Anda."}
                  </p>
                </div>

                {!editing && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraft({ ...profile });
                      setEditing(true);
                      setNotice("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 size={14} />
                    Edit
                  </button>
                )}
              </div>

              <div className="space-y-4">
                {fields.map(({ key, label, editable }) => (
                  <div key={key}>
                    <label
                      htmlFor={`personal-${key}`}
                      className="mb-1.5 block text-xs font-medium text-slate-600"
                    >
                      {label}
                    </label>
                    <input
                      id={`personal-${key}`}
                      type={key === "email" ? "email" : "text"}
                      value={editing ? draft[key] : profile[key]}
                      readOnly={!editing || !editable}
                      required={editing && editable}
                      onChange={(event) =>
                        setDraft((current) =>
                          current
                            ? { ...current, [key]: event.target.value }
                            : current
                        )
                      }
                      className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none ${
                        editing && editable
                          ? "border-slate-300 bg-white focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
                          : "border-slate-200 bg-slate-50 text-slate-600"
                      }`}
                    />
                  </div>
                ))}
              </div>

              {editing && (
                <div className="mt-6 flex gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={cancelEditing}
                    className="flex-1 rounded-full border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
                  >
                    <Check size={16} />
                    {saving ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              )}
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
