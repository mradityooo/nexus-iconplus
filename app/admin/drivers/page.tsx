"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Driver = {
  id: string;
  fullName: string;
  phone: string | null;
  licenseNumber: string | null;
  status: "ACTIVE" | "INACTIVE";
};

type ApiResponse<T> = {
  message?: string;
  data?: T;
};

export default function AdminDriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadDrivers = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/drivers", { cache: "no-store" });
      const result = (await response.json()) as ApiResponse<Driver[]>;

      if (!response.ok) {
        throw new Error(result.message || "Gagal memuat data driver.");
      }

      setDrivers(Array.isArray(result.data) ? result.data : []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data driver.");
    } finally {
      setLoading(false);
    }
  }, []);

    useEffect(() => {
    fetch("/api/drivers", { cache: "no-store" })
        .then(async (response) => {
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Gagal memuat data driver.");
        }

        setDrivers(Array.isArray(result.data) ? result.data : []);
        setError("");
        })
        .catch((err: unknown) => {
        setError(
            err instanceof Error ? err.message : "Gagal memuat data driver."
        );
        })
        .finally(() => {
        setLoading(false);
        });
    }, []);

  async function addDriver(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const form = event.currentTarget;
    const values = new FormData(form);

    const payload = {
      fullName: String(values.get("fullName") || ""),
      phone: String(values.get("phone") || ""),
      licenseNumber: String(values.get("licenseNumber") || ""),
    };

    try {
      const response = await fetch("/api/drivers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = (await response.json()) as ApiResponse<Driver>;

      if (!response.ok) {
        throw new Error(result.message || "Gagal menambahkan driver.");
      }

      form.reset();
      setMessage(result.message || "Driver berhasil ditambahkan.");
      await loadDrivers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambahkan driver.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="space-y-6 p-4 sm:p-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Administration</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Drivers</h1>
        <p className="mt-1 text-sm text-slate-500">
          Tambahkan driver ke daftar pengemudi.
        </p>
      </header>

      {message && (
        <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <form
        onSubmit={addDriver}
        className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2"
      >
        <h2 className="sm:col-span-2 text-lg font-semibold text-slate-900">
          Tambah Driver
        </h2>

        <label className="space-y-1 text-sm">
          <span>Nama lengkap</span>
          <input
            name="fullName"
            required
            placeholder="Nama driver"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span>Nomor telepon</span>
          <input
            name="phone"
            type="tel"
            placeholder="08xxxxxxxxxx"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span>Nomor SIM</span>
          <input
            name="licenseNumber"
            placeholder="Nomor SIM (opsional)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Tambah Driver"}
          </button>
        </div>
      </form>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b p-5">
          <h2 className="font-semibold text-slate-900">Daftar Driver</h2>
        </div>

        {loading ? (
          <p className="p-5 text-sm text-slate-500">Memuat driver...</p>
        ) : drivers.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            Belum ada driver terdaftar.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-4">Nama</th>
                  <th className="p-4">Telepon</th>
                  <th className="p-4">Nomor SIM</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {drivers.map((driver) => (
                  <tr key={driver.id} className="border-t">
                    <td className="p-4 font-medium">{driver.fullName}</td>
                    <td className="p-4">{driver.phone || "—"}</td>
                    <td className="p-4">{driver.licenseNumber || "—"}</td>
                    <td className="p-4">{driver.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
