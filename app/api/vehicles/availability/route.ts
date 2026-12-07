import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const startAtValue = url.searchParams.get("startAt");
    const endAtValue = url.searchParams.get("endAt");

    const requestedStart = new Date(startAtValue ?? "");
    const requestedEnd = new Date(endAtValue ?? "");

    if (
    !startAtValue ||
    !endAtValue ||
    Number.isNaN(requestedStart.getTime()) ||
    Number.isNaN(requestedEnd.getTime()) ||
    requestedEnd <= requestedStart
    ) {
    return NextResponse.json(
        { message: "Tanggal dan waktu reservasi tidak valid." },
        { status: 400 }
    );
    }

    const [vehicles, reservations] = await Promise.all([
      prisma.vehicle.findMany({
        where: { status: "AVAILABLE" },
        select: {
          id: true,
          name: true,
          plateNumber: true,
          vehicleCode: true,
          vehicleType: true,
        },
        orderBy: { name: "asc" },
      }),

      prisma.vehicleReservation.findMany({
        where: {
          status: { in: ["PENDING", "APPROVED"] },
          returnedAt: null,
          startAt: { lt: requestedEnd },
          endAt: { gt: requestedStart },
        },
        select: {
          vehicleId: true,
          status: true,
          employee: {
            select: { fullName: true },
          },
        },
      }),
    ]);

    const data = vehicles.map((vehicle) => {
      const conflicts = reservations.filter(
        (reservation) => reservation.vehicleId === vehicle.id
      );

      // Jika ada reservasi approved dan pending yang bentrok,
      // tampilkan Booked karena reservasi approved lebih pasti.
      const approved = conflicts.find(
        (reservation) => reservation.status === "APPROVED"
      );
      const pending = conflicts.find(
        (reservation) => reservation.status === "PENDING"
      );

      if (approved) {
        return {
          ...vehicle,
          availabilityStatus: "BOOKED",
          bookedBy: approved.employee.fullName,
        };
      }

      if (pending) {
        return {
          ...vehicle,
          availabilityStatus: "PENDING",
          bookedBy: pending.employee.fullName,
        };
      }

      return {
        ...vehicle,
        availabilityStatus: "AVAILABLE",
        bookedBy: null,
      };
    });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("GET vehicle availability error:", error);
    return NextResponse.json(
      { message: "Gagal memeriksa ketersediaan kendaraan." },
      { status: 500 }
    );
  }
}
