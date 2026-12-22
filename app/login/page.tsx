"use client";

import { useLanguage } from "../context/LanguageContext";
import { useState } from "react";
import { signIn } from "next-auth/react";
import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  ArrowRight,
} from "lucide-react";

type AuthMode = "login" | "signin";

export default function LoginPage() {
  const { language, setLanguage } = useLanguage();

  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<AuthMode>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [employeeCode, setEmployeeCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");


  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (mode === "signin") {
      if (password !== confirmPassword) {
        setError("Konfirmasi password tidak cocok.");
        return;
      }

      try {
        setIsLoading(true);

        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            employeeCode,
            email,
            password,
            confirmPassword,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          setError(data.message || "Registrasi gagal.");
          return;
        }

        setSuccess(data.message || "Registrasi berhasil. Silakan login.");

        setMode("login");
        setEmployeeCode("");
        setPassword("");
        setConfirmPassword("");
      } catch {
        setError("Tidak dapat terhubung ke server. Silakan coba lagi.");
      } finally {
        setIsLoading(false);
      }

      return;
    }

    try {
      setIsLoading(true);

      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl: "/",
      });

      if (result?.error) {
        setError("Email atau password salah.");
        return;
      }

      if (result?.url) {
        window.location.href = result.url;
      }
    } catch {
      setError("Terjadi kesalahan saat login. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-[#0095DA] px-5 py-8 text-white">
    <div className="absolute right-8 top-8 z-20 flex shrink-0 items-center gap-2">
      <div className="rounded-full bg-[#DEDEDE] p-1">
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            aria-label="Bahasa Indonesia"
            aria-pressed={language === "id"}
            onClick={() => setLanguage("id")}
            className={`flex h-5 items-center justify-center rounded-full transition-all duration-200 ${
              language === "id" ? "bg-white shadow-sm" : "hover:bg-white/40"
            }`}
          >
            <img
              src="/id.svg"
              alt="Indonesia"
              className="h-5 w-5 rounded-full object-cover"
            />
          </button>

          <button
            type="button"
            aria-label="English"
            aria-pressed={language === "en"}
            onClick={() => setLanguage("en")}
            className={`flex h-5 items-center justify-center rounded-full transition-all duration-200 ${
              language === "en" ? "bg-white shadow-sm" : "hover:bg-white/40"
            }`}
          >
            <img
              src="/gb.svg"
              alt="English"
              className="h-5 w-5 rounded-full object-cover"
            />
          </button>
        </div>
      </div>
    </div>

      {/* Aksen diagonal */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[250px] overflow-hidden"
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 390 250"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="towerFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#003c76" stopOpacity="0" />
            <stop offset="55%" stopColor="#003c76" stopOpacity=".28" />
            <stop offset="100%" stopColor="#003c76" stopOpacity=".58" />
          </linearGradient>
        </defs>

        {/* Langit dibuat sedikit lebih gelap menuju bawah */}
        <rect width="390" height="250" fill="url(#towerFade)" />

        {/* Kabel listrik */}
        <g fill="none" stroke="#063b70" strokeWidth="1.4" opacity=".55">
          <path d="M-15 53 Q38 76 72 62 T158 68 T246 57 T405 67" />
          <path d="M-15 82 Q42 105 72 88 T158 96 T246 82 T405 93" />
          <path d="M-15 116 Q42 136 72 121 T158 130 T246 115 T405 126" />
        </g>

        {/* Siluet menara */}
        <g
          fill="none"
          stroke="#06396c"
          strokeWidth="2"
          strokeLinejoin="round"
          opacity=".68"
        >
          {/* Menara kiri */}
          <g transform="translate(38 28) scale(.9 1)">
            <path d="M35 0 0 205M35 0 70 205M0 205h70" />
            <path d="M18 45h34M11 78h48M6 115h58M2 153h66M0 188h70" />
            <path d="m18 45 30 33M52 45 11 78M11 78l47 37M59 78 6 115M6 115l60 38M66 115 2 153M2 153l66 35M68 153 0 188" />
            <path d="M8 35h54M-8 35h86M18 45l-20-10M52 45l20-10" />
          </g>

          {/* Menara tengah */}
          <g transform="translate(190 52) scale(.72 .82)">
            <path d="M35 0 0 205M35 0 70 205M0 205h70" />
            <path d="M18 45h34M11 78h48M6 115h58M2 153h66M0 188h70" />
            <path d="m18 45 30 33M52 45 11 78M11 78l47 37M59 78 6 115M6 115l60 38M66 115 2 153M2 153l66 35M68 153 0 188" />
            <path d="M8 35h54M-8 35h86M18 45l-20-10M52 45l20-10" />
          </g>

          {/* Menara kanan */}
          <g transform="translate(315 76) scale(.58 .68)">
            <path d="M35 0 0 205M35 0 70 205M0 205h70" />
            <path d="M18 45h34M11 78h48M6 115h58M2 153h66M0 188h70" />
            <path d="m18 45 30 33M52 45 11 78M11 78l47 37M59 78 6 115M6 115l60 38M66 115 2 153M2 153l66 35M68 153 0 188" />
            <path d="M8 35h54M-8 35h86M18 45l-20-10M52 45l20-10" />
          </g>
        </g>

        {/* Siluet bukit di dasar */}
        <path
          d="M0 224 18 218 34 222 51 215 68 221 87 217 104 224 123 218 140 223 159 216 178 222 198 217 216 224 235 218 254 223 274 216 292 222 310 218 330 224 350 217 371 222 390 218V250H0Z"
          fill="#06396c"
          opacity=".72"
        />
      </svg>
    </div>

      <section className="relative z-10 w-full max-w-[300px] -translate-y-1">

      <div className="mt-0">
        {/* Heading */}
        <div className="mb-10 text-center">
          <p className="text-sm font-semibold text-white/100 -translate-y-4">Welcome to</p>
          <div className="mb-8 flex justify-center">
          <img
            src="/nexus.png"
            alt="NEXUS"
            className="h-13 w-auto object-contain brightness-0 invert"
          />
          </div>
          <p className="-translate-y-9 mb-0 text-[10px] font-medium uppercase tracking-[0.18em] text-white/80">
            Powered by
          </p>
          <p className="-translate-y-9 mb-0 text-[10px] font-medium uppercase tracking-[0.18em] text-white/80">
            PLN Icon Plus
          </p>
          {/* <p className="mt-12 text-[20px] font-semibold leading-[1.2] tracking-[-1px] font-poppins -translate-y-8">
            {mode === "login" ? "Login" : "Sign Up"}
          </p> */}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 -translate-y-7">
          {mode === "signin" && (
            <div className="relative">
              <UserRound className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/60" />
              <input
                id="employeeCode"
                type="text"
                autoComplete="off"
                placeholder="Employee ID"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value.toUpperCase())}
                required
                className="h-10 w-full rounded-sm border border-white/35 bg-[#0c376b]/60 pl-12 pr-4 text-base text-white outline-none placeholder:text-white/50 focus:border-white/70"
              />
            </div>
          )}

          <div className="relative">
            <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-black/60" />
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="login-glass-input h-10 w-full rounded-lg border border-white/35 bg-white/15 backdrop-blur-md
                         pl-12 pr-4 text-sm text-white outline-none placeholder:text-white/50 focus:border-white/70"
            />
          </div>

          <div className="relative">
            <LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-black/60" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
              className="login-glass-input h-10 w-full rounded-lg border border-white/35 bg-white/15 backdrop-blur-md
                         pl-12 pr-14 text-sm text-white outline-none placeholder:text-white/50 focus:border-white/70"
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-white/60"
            >
              {showPassword ? <EyeOff size={21} /> : <Eye size={21} />}
            </button>
          </div>

          {mode === "signin" && (
            <div className="relative">
              <LockKeyhole className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/60" />
              <input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                required
                className="h-16 w-full rounded-2xl border border-white/35 bg-[#0c376b]/60 pl-12 pr-4 text-base text-white outline-none placeholder:text-white/50 focus:border-white/70"
              />
            </div>
          )}

          {mode === "login" && (
            <div className="-translate-y-3 flex justify-end">
              <button
                type="button"
                onClick={() => setError("Fitur Forgot Password belum tersedia.")}
                className="text-xs font-medium text-amber-300"
              >
                Forgot password?
              </button>
            </div>
          )}

          {success && (
            <p role="status" className="rounded-xl bg-emerald-500/15 p-3 text-sm text-emerald-100">
              {success}
            </p>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-red-500/15 p-3 text-sm text-red-100">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#ffb91f] px-5 text-sm font-semibold text-white transition hover:bg-[#f4aa08] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading
              ? "Please wait..."
              : mode === "login"
                ? "Login"
                : "Create Account"}
          </button>
        </form>
        </div>

        {/* <p className="mt-8 text-center text-sm text-white/85">
          {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "signin" : "login");
              setError("");
              setSuccess("");
            }}
            className="font-bold underline underline-offset-4"
          >
            {mode === "login" ? "Sign up" : "Sign in"}
          </button>
        </p> */}
      </section>
    </main>
  );
}
