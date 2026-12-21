"use client";

import { useLanguage } from "../context/LanguageContext";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronRight,
  Clock3,
  Edit3,
  FileText,
  KeyRound,
  Mail,
  MapPin,
  LogOut,
  Phone,
  ShieldCheck,
  UserRound,
  CircleHelp,
  X,
  Sun,
} from "lucide-react";

import { signOut } from "next-auth/react";
import Link from "next/link";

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

const emptyProfile: ProfileData = {
  name: "",
  employeeId: "",
  email: "",
  phone: "",
  department: "",
  position: "",
  location: "",
  joinDate: "",
};

export default function ProfilePage() {
  const {t} = useLanguage();
  const p = t.profile;

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [photoUploading, setPhotoUploading] = useState(false);

  const [profile, setProfile] = useState<ProfileData>(emptyProfile);
  const [draft, setDraft] = useState<ProfileData>(emptyProfile);
  const [profileLoading, setProfileLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [personalInfoOpen, setPersonalInfoOpen] = useState(false);
  const [passwords, setPasswords] = useState({
    current: "",
    next: "",
    confirm: "",
    
  });
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
  const timer = window.setTimeout(() => {
    setIsDarkMode(
      document.documentElement.classList.contains("dark")
    );
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
  async function loadProfile() {
    try {
      setProfileLoading(true);

      const response = await fetch("/api/profile");

      const data = (await response.json()) as ProfileData & {
        photoUrl?: string | null;
        message?: string;
      };

      if (!response.ok) {
        throw new Error(data.message || "Gagal mengambil profil.");
      }

      setProfile(data);
      setPhoto(data.photoUrl ?? null);
      setDraft(data);
    } catch (error) {
      console.error("Load profile error:", error);

      setNotice(
        error instanceof Error
          ? error.message
          : "Gagal mengambil data profil."
      );
    } finally {
      setProfileLoading(false);
    }
  }

  loadProfile();
}, []);

  const labels = {
    name: p.fullName,
    employeeId: p.employeeId,
    email: p.email,
    phone: p.phone,
    department: p.department,
    position: p.position,
    location: p.location,
    joinDate: p.joinDate,
  };

  function startEditing() {
    setDraft({ ...profile });
    setEditing(true);
    setPersonalInfoOpen(true);
    setNotice("");

    window.setTimeout(() => {
      document
        .getElementById("personal-info-details")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 0);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setNotice("");

      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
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
      setNotice(data.message || p.success);
    } catch (error) {
      console.error("Save profile error:", error);

      setNotice(
        error instanceof Error
          ? error.message
          : "Gagal menyimpan perubahan profil."
      );
    } finally {
      setSaving(false);
    }
  }

  function cancelEditing() {
    setDraft({ ...profile });
    setEditing(false);
  }

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    input.value = "";

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setNotice("Gunakan gambar JPG, PNG, atau WebP.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setNotice("Ukuran foto maksimal 5 MB.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setPhotoUploading(true);
      const response = await fetch("/api/profile/photo", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Gagal mengunggah foto.");
      }

      setPhoto(data.photoUrl);
      setNotice("Foto profil berhasil disimpan.");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Gagal mengunggah foto."
      );
    } finally {
      setPhotoUploading(false);
    }
  }

  function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      !passwords.current ||
      !passwords.next ||
      !passwords.confirm
    ) {
      setNotice(p.passwordRequired);
      return;
    }

    if (passwords.next !== passwords.confirm) {
      setNotice(p.passwordMismatch);
      return;
    }

    // Prototype only: no password is sent to a server.
    setPasswords({ current: "", next: "", confirm: "" });
    setPasswordOpen(false);
    setNotice(p.passwordDemo);
  }

  const fields: {
    key: keyof ProfileData;
    icon: typeof UserRound;
  }[] = [
    { key: "name", icon: UserRound },
    { key: "employeeId", icon: FileText },
    { key: "email", icon: Mail },
    { key: "phone", icon: Phone },
    { key: "department", icon: FileText },
    { key: "position", icon: ShieldCheck },
    { key: "location", icon: MapPin },
    { key: "joinDate", icon: Clock3 },
  ];

  function setDarkMode(enabled: boolean) {
  setIsDarkMode(enabled);
  document.documentElement.classList.toggle("dark", enabled);

  try {
    localStorage.setItem("nexus-theme", enabled ? "dark" : "light");
     } catch {
    // Abaikan jika localStorage tidak tersedia.
    }
  }

  return (
  <main className="min-h-dvh bg-[#07517A]">
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-[#07517A]">

        {/* Header */}
        <header className="flex items-center justify-between bg-[#07517A] px-5 pb-4 pt-5">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Back to Home"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/30 text-white transition hover:bg-card/10"
            >
              <ArrowLeft size={18} />
            </Link>

            <img
              src="/nexus.png"
              alt="NEXUS"
              className="h-10 w-auto object-contain brightness-0 invert"
            />
          </div>
        </header>


        {/* Ringkasan profil di area biru */}
        <div className="px-6 pb-9 pt-5">
          <section className="py-2 text-white">
            <div className="flex items-center gap-4">
              <div className="relative h-[68px] w-[68px] shrink-0">
                <div className="relative flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-full bg-sky-100 text-xl font-semibold text-sky-700">
                  {photo ? (
                    <Image
                      src={photo}
                      alt={profile.name || "Foto profil"}
                      fill
                      unoptimized
                      sizes="68px"
                      className="object-cover"
                    />
                  ) : (
                    profile.name.trim().charAt(0).toUpperCase() || "?"
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={photoUploading}
                  aria-label={p.changePhoto}
                  className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-sky-700 text-white shadow-sm transition hover:bg-sky-800 disabled:opacity-60"
                >
                  <Camera size={14} />
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoChange}
                  className="hidden"
                  aria-label={p.changePhoto}
                />
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base font-bold text-white">
                  {profile.name || (profileLoading ? "Memuat profil..." : "Nama belum tersedia")}
                </h2>
                <p className="mt-0 truncate text-xs text-white/75">
                  {profile.email}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-medium text-emerald-700">
                  {/* <Check size={12} /> */}
                  {p.active}
                </span>
              </div>

              {!editing && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={photoUploading}
                  aria-label={p.changePhoto}
                  className="shrink-0 rounded-full border border-white/40 px-3 py-2 text-xs font-semibold text-white transition hover:bg-card/10 disabled:opacity-60"
                >
                  {p.edit}
                </button>

              )}
            </div>

            {photoUploading && (
              <p className="mt-3 text-xs text-white/70">Mengunggah foto...</p>
            )}
          </section>
        </div>

        {/* Panel putih: mulai tepat di bawah teks uploadHint */}
        <div className="relative -mt-4 flex-1 rounded-t-[24px] bg-card px-6 pb-8 pt-6">

          {/* Pesan status */}
          {notice && (
            <div
              role="status"
              className="flex items-start justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800"
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice("")}
                aria-label="Tutup pesan"
                className="shrink-0"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* Akun */}
          <section>
            <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t.profile.account}
            </h2>

            <nav className="divide-y divide-slate-100">
            <div className="border-b  border-bordertext-muted-foreground">
              <button
                type="button"
                onClick={() => setPersonalInfoOpen((open) => !open)}
                aria-expanded={personalInfoOpen}
                aria-controls="personal-info-details"
                className="flex min-h-14 w-full items-center gap-3 px-1 text-left"
              >
                <UserRound size={17} className="shrink-0 text-muted-foreground" />
                <span className="flex-1 text-xs font-medium text-foreground">
                  {t.profile.personalInfo}
                </span>
                <ChevronRight
                  size={17}
                  className={`text-muted-foreground transition-transform ${
                    personalInfoOpen ? "rotate-90" : ""
                  }`}
                />
              </button>

            {personalInfoOpen && (
              <div id="personal-info-details" className="px-1 pb-4 pl-8">
                {editing ? (
                  <form onSubmit={saveProfile} className="space-y-3">
                    {fields.map(({ key }) => (
                      <div key={key}>
                        <label
                          htmlFor={`profile-${key}`}
                          className="mb-1 block text-[11px] font-medium text-muted-foreground"
                        >
                          {labels[key]}
                        </label>

                        <input
                          id={`profile-${key}`}
                          type={key === "email" ? "email" : "text"}
                          value={draft[key]}
                          readOnly={key === "employeeId" || key === "email"}
                          onChange={(event) =>
                            setDraft((previous) => ({
                              ...previous,
                              [key]: event.target.value,
                            }))
                          }
                          className={`w-full rounded-lg border px-3 py-2 text-xs outline-none ${
                            key === "employeeId" || key === "email"
                              ? "text-muted-foreground bg-slate-50 text-muted-foreground"
                              : "text-muted-foreground bg-card focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
                          }`}
                        />
                      </div>
                    ))}

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="flex-1 rounded-full border text-muted-foreground px-3 py-2 text-xs font-semibold text-muted-foreground"
                      >
                        Batal
                      </button>

                      <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 rounded-full bg-sky-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                      >
                        {saving ? "Menyimpan..." : "Simpan"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3">
                    {fields.map(({ key }) => (
                      <div key={key}>
                        <p className="text-[11px] font-medium text-muted-foreground">
                          {labels[key]}
                        </p>
                        <p className="mt-0.5 break-words text-xs text-foreground">
                          {profile[key] || "—"}
                        </p>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={startEditing}
                      className="flex-1 rounded-full border text-muted-foreground px-3 py-2 text-xs font-semibold text-muted-foreground"
                    >
                      {t.profile.edit}
                    </button>
                  </div>
                )}
              </div>
            )}

            </div>

              <div className="border-b  border-bordertext-muted-foreground">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordOpen((open) => !open);
                    setNotice("");
                  }}
                  aria-expanded={passwordOpen}
                  aria-controls="security-password-form"
                  className="flex min-h-14 w-full items-center gap-3 px-1 text-left"
                >
                  <KeyRound size={17} className="shrink-0 text-muted-foreground" />
                  <span className="flex-1 text-xs font-medium text-foreground">
                    {p.sec}
                  </span>
                  <ChevronRight
                    size={18}
                    className={`text-muted-foreground transition-transform ${
                      passwordOpen ? "rotate-90" : ""
                    }`}
                  />
                </button>

                {passwordOpen && (
                  <form
                    id="security-password-form"
                    onSubmit={savePassword}
                    className="space-y-3 pb-4 pl-8 pr-1"
                  >
                    {(
                      [
                        ["current", p.currentPassword],
                        ["next", p.newPassword],
                        ["confirm", p.confirmPassword],
                      ] as const
                    ).map(([key, label]) => (
                      <div key={key}>
                        <label
                          htmlFor={`password-${key}`}
                          className="mb-1 block text-xs font-medium text-muted-foreground"
                        >
                          {label}
                        </label>
                        <input
                          id={`password-${key}`}
                          type="password"
                          autoComplete={
                            key === "current" ? "current-password" : "new-password"
                          }
                          value={passwords[key]}
                          onChange={(event) =>
                            setPasswords((previous) => ({
                              ...previous,
                              [key]: event.target.value,
                            }))
                          }
                          required
                          minLength={8}
                          className="w-full rounded-lg border text-muted-foreground bg-card px-3 py-2 text-xs outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
                        />
                      </div>
                    ))}

                    <p className="text-xs text-amber-700">{p.passwordDemo}</p>

                    <button
                      type="submit"
                      className="mx-auto mt-5 flex w-full items-center justify-center gap-2 rounded-full border border-white-700 px-4 py-2 text-xs font-semibold text-white transition bg-sky-700"
                    >
                      {p.savePassword}
                    </button>
                  </form>
                )}
              </div>
            </nav>
          </section>

          {/* Bantuan */}
          <section className="mt-6">
            <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {p.help}
            </h2>

            <nav className="divide-y divide-slate-100">
              <Link
                href="/help-and-guide"
                className="flex min-h-14 items-center gap-3 px-1 transition active:opacity-70"
              >
                <CircleHelp size={17} className="shrink-0 text-muted-foreground" />
                <span className="flex-1 text-xs font-medium text-foreground">
                  {p.helpdesk}
                </span>
                <ChevronRight size={17} className="text-muted-foreground" />
              </Link>
            </nav>
          </section>

          <section className="mt-6">
            <div className="flex min-h-14 items-center justify-between border-b  border-bordertext-muted-foreground px-1">
              <span className="flex items-center gap-3">
                <Sun size={17} className="shrink-0 text-muted-foreground" />
                <span className="text-xs font-medium text-foreground">
                  {p.darkmode}
                </span>
              </span>

              <div
                role="group"
                aria-label="Mode Gelap"
                className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1"
              >
              <button
                type="button"
                aria-label="Mode terang"
                aria-pressed={!isDarkMode}
                onClick={() => setDarkMode(false)}
                className={`h-4 w-4 rounded-full transition-all duration-200 ${
                  !isDarkMode
                    ? "bg-card shadow-sm"
                    : "hover:bg-card/40"
                }`}
              />

                <button
                  type="button"
                  aria-label="Mode Gelap"
                  aria-pressed={isDarkMode}
                  onClick={() => setDarkMode(true)}
                  className={`h-4 w-4 rounded-full transition-all duration-200 ${
                    isDarkMode
                      ? "bg-card shadow-sm"
                      : "hover:bg-card/40"
                  }`}
                />
            
              </div>
            </div>
          </section>

          {/* Logout */}
          <button
            type="button"
            onClick={async () => {
              const confirmed = window.confirm(
                "Apakah kamu yakin ingin keluar dari akun NEXUS?"
              );
              if (!confirmed) return;

              await signOut({ redirectTo: "/login" });
            }}
            className="mx-auto mt-5 flex w-full items-center justify-center gap-2 rounded-full border border-red-200 bg-card px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
          >
            
            {p.logout}
          </button>

          <footer className="pt-5 pb-2 text-center text-xs text-muted-foreground">
            NEXUS · Employees Operations Portal · PLN Icon Plus
          </footer>
        </div>
      </div>
    </main>
  );
}