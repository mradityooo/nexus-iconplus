"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
        ArrowLeft,
} from "lucide-react";


type NewsItem = {
  id: string;
  title: string;
  summary: string | null;
  content: string;
  imageUrl: string | null;
  publishedAt: string | null;
};

export default function NewsDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [news, setNews] = useState<NewsItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadNews() {
      try {
        const response = await fetch(
          `/api/news/${encodeURIComponent(id)}`,
          { cache: "no-store" }
        );
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Berita tidak ditemukan.");
        }

        if (!cancelled) setNews(result.data);
      } catch (error) {
        if (!cancelled) {
          setError(
            error instanceof Error ? error.message : "Gagal memuat berita."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadNews();

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-[480px] p-5">
        <p className="text-sm text-slate-500">Memuat berita...</p>
      </main>
    );
  }

  if (error || !news) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-[480px] p-5">
        <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Back to Home"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-1000 text-slate-1000 transition hover:bg-slate-50"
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
        <p className="mt-6 text-slate-700">
          {error || "Berita tidak ditemukan."}
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-[480px] bg-white px-5 pb-10 pt-5">
  <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="Back to Home"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-1000 text-slate-1000 transition hover:bg-slate-50"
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
      <article className="mt-5">
        <h1 className="text-2xl font-bold leading-tight text-slate-900">
          {news.title}
        </h1>

        {news.publishedAt && (
          <p className="mt-2 text-xs text-slate-500">
            {new Date(news.publishedAt).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        )}

        {news.imageUrl && (
          <img
            src={news.imageUrl}
            alt={news.title}
            className="mt-5 aspect-[16/9] w-full rounded-lg bg-slate-100 object-cover"
          />
        )}

        {news.summary && (
          <p className="mt-5 text-base font-medium leading-relaxed text-slate-700">
            {news.summary}
          </p>
        )}

        <div className="mt-5 whitespace-pre-wrap text-sm leading-7 text-slate-700">
          {news.content}
        </div>
      </article>
    </main>
  );
}
