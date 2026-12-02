"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Vehicle = {
  id: string;
  vehicleCode: string;
  name: string;
  plateNumber: string;
  vehicleType: string | null;
  seatCapacity: number;
  status: "AVAILABLE" | "MAINTENANCE" | "INACTIVE";
};

type ApiResponse<T> = {
  message?: string;
  data?: T;
};

export default function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadVehicles = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/vehicles", { cache: "no-store" });
      const result = (await response.json()) as ApiResponse<Vehicle[]>;

      if (!response.ok) {
        throw new Error(result.message || "Gagal memuat kendaraan.");
      }

      setVehicles(Array.isArray(result.data) ? result.data : []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat kendaraan.");
    } finally {
      setLoading(false);
    }
  }, []);

    useEffect(() => {
    async function loadVehicles() {
        try {
        const response = await fetch("/api/vehicles", { cache: "no-store" });
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Gagal memuat kendaraan.");
        }

        setVehicles(Array.isArray(result.data) ? result.data : []);
        setError("");
        } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat kendaraan.");
        } finally {
        setLoading(false);
        }
    }

    void loadVehicles();
    }, []);

  async function addVehicle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const form = event.currentTarget;
    const values = new FormData(form);

    const payload = {
      vehicleCode: String(values.get("vehicleCode") || ""),
      name: String(values.get("name") || ""),
      plateNumber: String(values.get("plateNumber") || ""),
      vehicleType: String(values.get("vehicleType") || ""),
      seatCapacity: Number(values.get("seatCapacity")),
    };

    try {
      const response = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = (await response.json()) as ApiResponse<Vehicle>;

      if (!response.ok) {
        throw new Error(result.message || "Gagal menambahkan kendaraan.");
      }

      form.reset();
      setMessage(result.message || "Kendaraan berhasil ditambahkan.");
      await loadVehicles();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menambahkan kendaraan."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="space-y-6 p-4 sm:p-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Administration</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Vehicles</h1>
        <p className="mt-1 text-sm text-slate-500">
          Tambahkan kendaraan ke daftar armada.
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
        onSubmit={addVehicle}
        className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2"
      >
        <h2 className="sm:col-span-2 text-lg font-semibold text-slate-900">
          Tambah Kendaraan
        </h2>

        <label className="space-y-1 text-sm">
          <span>Kode kendaraan</span>
          <input
            name="vehicleCode"
            required
            placeholder="Contoh: VEH-001"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span>Nama kendaraan</span>
          <input
            name="name"
            required
            placeholder="Contoh: Toyota Avanza"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span>Nomor plat</span>
          <input
            name="plateNumber"
            required
            placeholder="Contoh: B 1234 ABC"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span>Tipe kendaraan</span>
          <input
            name="vehicleType"
            placeholder="Contoh: MPV"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span>Kapasitas kursi</span>
          <input
            name="seatCapacity"
            type="number"
            min="1"
            required
            defaultValue="4"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Tambah Kendaraan"}
          </button>
        </div>
      </form>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b p-5">
          <h2 className="font-semibold text-slate-900">Daftar Kendaraan</h2>
        </div>

        {loading ? (
          <p className="p-5 text-sm text-slate-500">Memuat kendaraan...</p>
        ) : vehicles.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            Belum ada kendaraan terdaftar.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-4">Kendaraan</th>
                  <th className="p-4">Kode</th>
                  <th className="p-4">Plat</th>
                  <th className="p-4">Kapasitas</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((vehicle) => (
                  <tr key={vehicle.id} className="border-t">
                    <td className="p-4">
                      <p className="font-medium">{vehicle.name}</p>
                      <p className="text-slate-500">
                        {vehicle.vehicleType || "Tipe tidak dicantumkan"}
                      </p>
                    </td>
                    <td className="p-4">{vehicle.vehicleCode}</td>
                    <td className="p-4">{vehicle.plateNumber}</td>
                    <td className="p-4">{vehicle.seatCapacity} kursi</td>
                    <td className="p-4">{vehicle.status}</td>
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
