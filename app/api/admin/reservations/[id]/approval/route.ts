import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Decision = "APPROVED" | "REJECTED";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    if (!["GA", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json(
        { message: "Anda tidak memiliki akses untuk memproses reservasi." },
        { status: 403 }
      );
    }

    const { id } = await params;
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(id)) {
      return NextResponse.json(
        { message: "ID reservasi tidak valid." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { message: "Format data tidak valid." },
        { status: 400 }
      );
    }

    const decision = (body as { decision?: unknown }).decision;
    const rawNote = (body as { reviewNote?: unknown }).reviewNote;

    if (decision !== "APPROVED" && decision !== "REJECTED") {
      return NextResponse.json(
        { message: "Keputusan harus APPROVED atau REJECTED." },
        { status: 400 }
      );
    }

    if (rawNote !== undefined && rawNote !== null && typeof rawNote !== "string") {
      return NextResponse.json(
        { message: "Catatan review harus berupa teks." },
        { status: 400 }
      );
    }

    const reviewNote =
      typeof rawNote === "string" ? rawNote.trim() : "";

    if (reviewNote.length > 1000) {
      return NextResponse.json(
        { message: "Catatan review maksimal 1000 karakter." },
        { status: 400 }
      );
    }

    if (decision === "REJECTED" && !reviewNote) {
      return NextResponse.json(
        { message: "Alasan penolakan wajib diisi." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(
      async (tx) => {
        const reservation = await tx.vehicleReservation.findUnique({
          where: { id },
          select: {
            id: true,
            employeeId: true,
            vehicleId: true,
            driverId: true,
            startAt: true,
            endAt: true,
            status: true,
            vehicle: { select: { status: true } },
            driver: { select: { status: true } },
          },
        });

        if (!reservation) return { error: "NOT_FOUND" as const };
        if (reservation.status !== "PENDING") {
          return { error: "NOT_PENDING" as const };
        }

        if (decision === "APPROVED") {
          if (reservation.endAt <= new Date()) {
            return { error: "RESERVATION_EXPIRED" as const };
          }

          if (reservation.vehicle.status !== "AVAILABLE") {
            return { error: "VEHICLE_UNAVAILABLE" as const };
          }

          if (reservation.driverId && reservation.driver?.status !== "ACTIVE") {
            return { error: "DRIVER_UNAVAILABLE" as const };
          }

          const overlap = {
            startAt: { lt: reservation.endAt },
            endAt: { gt: reservation.startAt },
          };

          const [vehicleConflict, driverConflict, employeeConflict] =
            await Promise.all([
              tx.vehicleReservation.findFirst({
                where: {
                  id: { not: id },
                  vehicleId: reservation.vehicleId,
                  status: "APPROVED",
                  ...overlap,
                },
                select: { id: true },
              }),
              reservation.driverId
                ? tx.vehicleReservation.findFirst({
                    where: {
                      id: { not: id },
                      driverId: reservation.driverId,
                      status: "APPROVED",
                      ...overlap,
                    },
                    select: { id: true },
                  })
                : Promise.resolve(null),
              tx.vehicleReservation.findFirst({
                where: {
                  id: { not: id },
                  employeeId: reservation.employeeId,
                  status: "APPROVED",
                  ...overlap,
                },
                select: { id: true },
              }),
            ]);

          if (vehicleConflict) return { error: "VEHICLE_CONFLICT" as const };
          if (driverConflict) return { error: "DRIVER_CONFLICT" as const };
          if (employeeConflict) return { error: "EMPLOYEE_CONFLICT" as const };
        }

        const updated = await tx.vehicleReservation.updateMany({
          where: { id, status: "PENDING" },
          data: {
            status: decision,
            approvedById: session.user.id,
            reviewedAt: new Date(),
            reviewNote: reviewNote || null,
          },
        });

        if (updated.count !== 1) return { error: "NOT_PENDING" as const };

        return {
          reservation: await tx.vehicleReservation.findUnique({
            where: { id },
            include: {
              employee: {
                select: { fullName: true, employeeCode: true },
              },
              vehicle: {
                select: { name: true, plateNumber: true },
              },
              driver: {
                select: { fullName: true },
              },
              approvedBy: {
                select: { email: true },
              },
            },
          }),
        };
      },
      { isolationLevel: "Serializable" }
    );

    if ("error" in result && result.error) {
      const errors: Record<string, { message: string; status: number }> = {
        NOT_FOUND: { message: "Reservasi tidak ditemukan.", status: 404 },
        NOT_PENDING: {
          message: "Reservasi ini sudah diproses.",
          status: 409,
        },
        RESERVATION_EXPIRED: {
          message: "Jadwal reservasi sudah lewat; tidak dapat disetujui.",
          status: 409,
        },
        VEHICLE_UNAVAILABLE: {
          message: "Kendaraan tidak lagi tersedia.",
          status: 409,
        },
        DRIVER_UNAVAILABLE: {
          message: "Driver tidak lagi aktif.",
          status: 409,
        },
        VEHICLE_CONFLICT: {
          message: "Jadwal kendaraan bertabrakan dengan reservasi yang sudah disetujui.",
          status: 409,
        },
        DRIVER_CONFLICT: {
          message: "Jadwal driver bertabrakan dengan reservasi yang sudah disetujui.",
          status: 409,
        },
        EMPLOYEE_CONFLICT: {
          message: "Pemohon memiliki reservasi lain yang sudah disetujui pada jadwal tersebut.",
          status: 409,
        },
      };

      const error = errors[result.error];
      return NextResponse.json(
        { message: error.message },
        { status: error.status }
      );
    }

    return NextResponse.json({
      message:
        decision === "APPROVED"
          ? "Reservasi berhasil disetujui."
          : "Reservasi berhasil ditolak.",
      data: result.reservation,
    });
  } catch (error) {
    console.error("PATCH /api/admin/reservations/[id]/approval:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2034"
    ) {
      return NextResponse.json(
        { message: "Jadwal berubah saat diproses. Muat ulang lalu coba kembali." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Gagal memproses keputusan reservasi." },
      { status: 500 }
    );
  }
}
