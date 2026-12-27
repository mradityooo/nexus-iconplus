"use client";

import { useEffect, useCallback, useState, type FormEvent } from "react";

type NewsItem = {
  id: string;
  title: string;
  summary: string | null;
  content: string;
  imageUrl: string | null;
  isPublished: boolean;
  sortOrder: number;
  publishedAt: string | null;
};

type NewsForm = {
  title: string;
  summary: string;
  content: string;
  imageUrl: string;
  isPublished: boolean;
  sortOrder: number;
};

const emptyForm: NewsForm = {
  title: "",
  summary: "",
  content: "",
  imageUrl: "",
  isPublished: false,
  sortOrder: 0,
};

export default function AdminNewsPage() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [form, setForm] = useState<NewsForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadNews = useCallback(async (): Promise<NewsItem[]> => {
    const response = await fetch("/api/admin/news", { cache: "no-store" });
    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil daftar berita.");
    }

    return result.data as NewsItem[];
  }, []);

  useEffect(() => {
    let cancelled = false;

    loadNews()
        .then((items) => {
        if (!cancelled) setNews(items);
        })
        .catch((error: unknown) => {
        if (!cancelled) {
            setMessage(
            error instanceof Error ? error.message : "Terjadi kesalahan."
            );
        }
        })
        .finally(() => {
        if (!cancelled) setLoading(false);
        });

    return () => {
        cancelled = true;
    };
  }, [loadNews]);

  function startEdit(item: NewsItem) {
    setEditingId(item.id);
    setForm({
      title: item.title,
      summary: item.summary ?? "",
      content: item.content,
      imageUrl: item.imageUrl ?? "",
      isPublished: item.isPublished,
      sortOrder: item.sortOrder,
    });
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch(
        editingId ? `/api/admin/news/${editingId}` : "/api/admin/news",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            summary: form.summary.trim() || null,
            imageUrl: form.imageUrl.trim() || null,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menyimpan berita.");
      } 

      setMessage(editingId ? "Berita berhasil diperbarui." : "Berita berhasil ditambahkan.");
      resetForm();
      setNews(await loadNews());
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Terjadi kesalahan."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: NewsItem) {
    if (!window.confirm(`Hapus berita "${item.title}"?`)) return;

    setMessage("");

    try {
      const response = await fetch(`/api/admin/news/${item.id}`, {
        method: "DELETE",
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menghapus berita.");
      }

      if (editingId === item.id) resetForm();
      setMessage("Berita berhasil dihapus.");
      setNews(await loadNews());
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Terjadi kesalahan."
      );
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Kelola Berita</h1>
        <p className="mt-1 text-sm text-slate-500">
          Buat berita dan atur berita yang tampil di Home.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="text-lg font-semibold">
          {editingId ? "Edit Berita" : "Tambah Berita"}
        </h2>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Judul *</span>
          <input
            required
            maxLength={180}
            value={form.title}
            onChange={(event) =>
              setForm({ ...form, title: event.target.value })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Ringkasan</span>
          <textarea
            rows={2}
            value={form.summary}
            onChange={(event) =>
              setForm({ ...form, summary: event.target.value })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Isi berita *</span>
          <textarea
            required
            rows={7}
            value={form.content}
            onChange={(event) =>
              setForm({ ...form, content: event.target.value })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">URL gambar (opsional)</span>
          <input
            type="url"
            value={form.imageUrl}
            onChange={(event) =>
              setForm({ ...form, imageUrl: event.target.value })
            }
            placeholder="https://..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Urutan tampil</span>
          <input
            type="number"
            step={1}
            value={form.sortOrder}
            onChange={(event) =>
              setForm({ ...form, sortOrder: Number(event.target.value) })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          <span className="text-xs text-slate-500">
            Angka lebih kecil tampil lebih awal.
          </span>
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.isPublished}
            onChange={(event) =>
              setForm({ ...form, isPublished: event.target.checked })
            }
          />
          Terbitkan berita
        </label>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-sky-600 px-4 py-2 font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Tambah Berita"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 px-4 py-2 font-semibold"
            >
              Batal Edit
            </button>
          )}
        </div>

        {message && (
          <p role="status" className="text-sm text-slate-700">
            {message}
          </p>
        )}
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Daftar Berita</h2>

        {loading ? (
          <p className="text-sm text-slate-500">Memuat berita...</p>
        ) : news.length === 0 ? (
          <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
            Belum ada berita.
          </p>
        ) : (
          news.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-slate-900">{item.title}</h3>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${
                      item.isPublished
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.isPublished ? "Terbit" : "Draft"}
                  </span>
                </div>

                <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                  {item.summary || item.content}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Urutan: {item.sortOrder}
                </p>
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item)}
                  className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  Hapus
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
