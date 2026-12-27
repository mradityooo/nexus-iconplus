"use client";

import "./globals.css";
import { useRouter } from "next/navigation";
import { useLanguage } from "./context/LanguageContext";
import { Icon } from "@iconify/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CarFront,
  Fuel,
  ClipboardList,
  CalendarDays,
  History,
  CircleHelp,
  LogOut,
  LogIn,
  FileText,
  UserRound,
} from "lucide-react";

const services = [
  {
    name: "Vehicle Reservation",
    icon: "/vehicle.png",
    iconStyle: "from-sky-100/80 to-sky-100/40",
  },
  {
    name: "Pre-Use Inspection",
    icon: "/note.png",
    iconStyle: "from-sky-100/80 to-sky-100/40",
  },
   {
    name: "Travel",
    icon: "/plane.png",
    iconStyle: "from-sky-100/80 to-sky-100/40",
  },
  {
    name: "Claims",
    icon: "/claim.png",
    iconStyle: "from-sky-100/80 to-sky-100/40",
  },
  {
    name: "Career Planing",
    icon: "/career.png",
    iconStyle: "from-sky-100/80 to-sky-100/40",
  },
  {
    name: "Leave & Attendance",
    icon: "/clock.png",
    iconStyle: "from-sky-100/80 to-sky-100/40",
  },
  {
    name: "Request",
    icon: "/request.png",
    iconStyle: "from-sky-100/80 to-sky-100/40",
  },
  {
    name: "Work From Anywhere",
    icon: "/laptop.png",
    iconStyle: "from-sky-100/80 to-sky-100/40",
  },
];

const workspace = [
  { 
    name: "My Request", 
    href: "/my-request",
    icon: ClipboardList, 
  },
  { 
    name: "My Schedule", 
    href: "/my-schedule",
    icon: CalendarDays, 
  },
  { 
    name: "Vehicle History", 
    href: "/vehicle-history",
    icon: History,
  },
  {
    name: "Help & Guide",
    href: "/help-and-guide",
    icon: CircleHelp,
  },
  { 
    name: "Add Note", 
    href: "/add-note",
    icon: FileText, 
  },
];

const activities = [
  {
    name: "Vehicle Reservation",
    detail: "Mitsubishi Xpander · BE 2321 ALG",
    status: "Approved",
    statusColor: "bg-emerald-500",
    icon: CarFront,
    iconStyle: "bg-slate-100 text-slate-700",
  },
  {
    name: "Claim Fuel",
    detail: "Pertamax RON 92",
    status: "Pending",
    statusColor: "bg-amber-400",
    icon: Fuel,
    iconStyle: "bg-slate-100 text-slate-700",
  },
];

type NewsItem = {
  id: string;
  title: string;
  summary: string | null;
  content: string;
  imageUrl: string | null;
  publishedAt: string | null;
};

type AttendanceApiRecord = {
  attendanceDate: string;
  checkInAt: string;
  checkOutAt: string | null;
  status: "PRESENT" | "LATE" | "ABSENT";
};

export default function HomePage() {
  const { language, setLanguage, t } = useLanguage();
  const [accountName, setAccountName] = useState("");

  const [greeting, setGreeting] = useState("");

  useEffect(() => {
    const updateGreeting = () => {
      const hour = Number(
        new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          hourCycle: "h23",
        }).format(new Date())
      );

      if (hour >= 5 && hour < 11) {
        setGreeting(language === "id" ? "Selamat Pagi" : "Good Morning");
      } else if (hour >= 11 && hour < 15) {
        setGreeting(language === "id" ? "Selamat Siang" : "Good Afternoon");
      } else if (hour >= 15 && hour < 18) {
        setGreeting(language === "id" ? "Selamat Sore" : "Good Afternoon");
      } else {
        setGreeting(language === "id" ? "Selamat Malam" : "Good Evening");
      }
    };

    updateGreeting();

    const interval = window.setInterval(updateGreeting, 60 * 1000);

    return () => window.clearInterval(interval);
  }, [language]);

  const router = useRouter();
  const firstName = accountName.trim().split(/\s+/)[0] || "Pengguna";
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsError, setNewsError] = useState("");
  const [activeNewsIndex, setActiveNewsIndex] = useState(0);
  const [todayCheckIn, setTodayCheckIn] = useState("--:--");
  const [todayCheckOut, setTodayCheckOut] = useState("--:--");

  useEffect(() => {
  async function loadAccountName() {
    try {
      const response = await fetch("/api/profile", { cache: "no-store" });
      const data = await response.json();

      if (!response.ok) {
        console.error("Gagal memuat profil:", data);
        return;
      }

      if (typeof data.name === "string" && data.name.trim()) {
        setAccountName(data.name.trim());
      }
    } catch (error) {
      console.error("Gagal mengambil profil:", error);
    }
  }

  void loadAccountName();
  }, []);

  useEffect(() => {
  let cancelled = false;

  fetch("/api/news", { cache: "no-store" })
    .then(async (response) => {
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal memuat berita.");
      }

      return result.data as NewsItem[];
    })
    .then((items) => {
      if (!cancelled) setNewsItems(items);
    })
    .catch((error: unknown) => {
      if (!cancelled) {
        setNewsError(
          error instanceof Error ? error.message : "Gagal memuat berita."
        );
      }
    })
    .finally(() => {
      if (!cancelled) setNewsLoading(false);
    });

  return () => {
    cancelled = true;
  };
  }, []);

  useEffect(() => {
    if (newsItems.length < 2) return;

    const timer = window.setInterval(() => {
      setActiveNewsIndex((index) => (index + 1) % newsItems.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [newsItems.length]);

  useEffect(() => {
  let cancelled = false;

  async function loadTodayAttendance() {
    try {
      const response = await fetch("/api/attendance", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Gagal mengambil data absensi");
      }

      const data: { attendances: AttendanceApiRecord[] } =
        await response.json();

      const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());

      const todayRecord = data.attendances.find(
        (item) => item.attendanceDate.slice(0, 10) === today
      );

      if (!cancelled && todayRecord) {
        const formatTime = (value: string | null) => {
          if (!value) return "--:--";

          return new Date(value).toLocaleTimeString("en-GB", {
            timeZone: "Asia/Jakarta",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
          });
        };

        setTodayCheckIn(formatTime(todayRecord.checkInAt));
        setTodayCheckOut(formatTime(todayRecord.checkOutAt));
      }
    } catch (error) {
      console.error("Gagal memuat absensi hari ini:", error);
    }
  }

  void loadTodayAttendance();

  return () => {
    cancelled = true;
  };
  }, []);

  return (
    <main
        className="nexus-home-background min-h-screen text-foreground">
      <div className="relative mx-auto min-h-dvh w-full max-w-[480px] overflow-hidden bg-transparent pb-8 sm:shadow-sm">

        {/* Header */}
        <header className="flex items-center justify-between px-5 pb-5 pt-5">
          <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/nexus.png"
            alt="NEXUS"
            className="home-logo h-10 w-auto object-contain"
          />
          </div>

        <div className="flex shrink-0 items-center gap-2">
          <section className="rounded-full bg-[#DEDEDE] p-1">
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                aria-label="Bahasa Indonesia"
                aria-pressed={language === "id"}
                onClick={() => setLanguage("id")}
                className={`flex h-5 items-center justify-center rounded-full transition-all duration-200 ${
                  language === "id"
                    ? "bg-white shadow-sm"
                    : "hover:bg-white/40"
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
                  language === "en"
                    ? "bg-white shadow-sm"
                    : "hover:bg-white/40"
                }`}
              >
                <img
                  src="/gb.svg"
                  alt="English"
                  className="h-5 w-5 rounded-full object-cover"
                />
              </button>
            </div>
          </section>

          {/* Profile */}
          <button
            type="button"
            aria-label="Open profile"
            onClick={() => router.push("/profile")}
            className="flex h-10 w-10 items-center justify-center rounded-full text-foreground transition hover:bg-secondary active:scale-95"
          >
            <UserRound size={22} strokeWidth={1.8} />
          </button>
        </div>
        </header>

        <div className="space-y-8 px-5">

          {/* Greeting */}
          <section className="pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0px] text-red-600">
              {t.employeePortal}
            </p>

            <h2 className="mt-2 text-[27px] font-bold leading-[1.2] tracking-[-1px]">
              {greeting || t.greeting}, {firstName}
            </h2>

            <p className="mt-1.5 max-w-[310px] text-[12px] leading-[1.3] text-muted-foreground">
              {t.homeDescription}
            </p>
          </section>

          <section>
            <div className="grid grid-cols-4 gap-2.5">
              
            {services.map((service, index) => {
              return (
                <Link
                  key={service.name}
                  href={
                    service.name === "Vehicle Reservation"
                      ? "/vehicle-reservation"
                        : service.name === "Pre-Use Inspection"
                        ? "/pre-use-inspection"
                          : service.name === "Travel"
                          ? "/travel"
                            : service.name === "Claims"
                            ? "/claims"
                              : service.name === "Career Planing"
                              ? "/career-planing"
                                : service.name === "Leave & Attendance"
                                ? "/leave-attendance"
                                  : service.name === "Work From Anywhere"
                                  ? "/work-from-anywhere"
                                    : service.name === "Request"
                                    ? "/request"
                                  : "#"
                  }
                  className="group flex min-w-0 flex-col items-center text-center active:scale-[0.97]">
                 
                  <div className="flex aspect-square w-full items-center justify-center rounded-sm border border-border/50 bg-secondary backdrop-blur-xl">
                    
                  <img
                    src={service.icon}
                    alt={service.name}
                    className="h-[42px] w-[42px] object-contain"
                  />

                  </div>

                  <span className="mt-2.5 min-h-[30px] w-full text-[10px] font-semibold leading-[1] tracking-[-0.15px] text-foreground">
                    {t.services[index]}
                  </span>
                </Link>
              );
            })}

            </div>
          </section>

        {/* Today Attendance */}
        <section className="-mt-4">
          <div className="mb-3 border-b border-border pb-2">
            <h3 className="text-[17px] font-bold tracking-[-0.35px]">
              Today Attendance
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Clock In */}
            <div className="rounded-lg border border-border bg-card p-3">
              <div className="flex items-center gap-2">
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/10">
                  <LogIn
                    size={17}
                    className="text-emerald-600 dark:text-emerald-400"
                  />
                </div>

                <span className="text-[11px] font-medium text-muted-foreground">
                  Clock In
                </span>
              </div>

              <p className="mt-3 text-[20px] font-bold tracking-tight text-foreground">
                {todayCheckIn}
              </p>
            </div>

            {/* Clock Out */}
            <div className="rounded-md border border-border bg-card p-3">
              <div className="flex items-center gap-2">
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-sky-500/10">
                  <LogOut
                    size={17}
                    className="text-sky-600 dark:text-sky-400"
                  />
                </div>

                <span className="text-[11px] font-medium text-muted-foreground">
                  Clock Out
                </span>
              </div>

              <p className="mt-3 text-[20px] font-bold tracking-tight text-foreground">
                {todayCheckOut}
              </p>
            </div>
          </div>
        </section>
  
        {/* News */}
        <section className="-mt-4">
          <div className="mb-3 border-b border-border pb-2">
            <h3 className="text-[17px] font-bold tracking-[-0.35px] text-foreground">
              {t.news}
            </h3>
          </div> 

          {newsLoading ? (
            <div className="rounded-md bg-card p-5 text-sm text-muted-foreground">
              Memuat berita...
            </div>
          ) : newsError ? (
            <div className="rounded-md bg-card p-5 text-sm text-muted-foreground">
              Berita belum dapat dimuat.
            </div>
          ) : newsItems.length === 0 ? (
            <div className="rounded-md bg-card p-5 text-sm text-muted-foreground">
              Belum ada berita terbit.
            </div>
          ) : (
            (() => {
              const item = newsItems[activeNewsIndex];

              return (
                <div className="overflow-hidden rounded-md border border-border bg-card">
                <Link href={`/news/${item.id}`} className="group block">
                  <div className="relative aspect-[16/7] w-full overflow-hidden bg-gradient-to-br from-sky-100 via-slate-100 to-blue-100">
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt=""
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      />
                    )}
                  </div>

                  <div className="bg-card px-3 py-3">
                    <h4 className="text-[13px] font-semibold leading-snug text-foreground">
                      {item.title}
                    </h4>
                  </div>
                </Link>
                </div>
              );
            })()
          )}
        </section>

        </div>
      </div>
    </main>
  );
}
