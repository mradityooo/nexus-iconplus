import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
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
        { message: "Anda tidak memiliki akses untuk melihat antrean reservasi." },
        { status: 403 }
      );
    }

    const reservations = await prisma.vehicleReservation.findMany({
      select: {
        id: true,
        startAt: true,
        endAt: true,
        destination: true,
        purpose: true,
        status: true,
        createdAt: true,
        employee: {
          select: {
            fullName: true,
            employeeCode: true,
            department: true,
            position: true,
          },
        },
        vehicle: {
          select: {
            name: true,
            plateNumber: true,
            vehicleType: true,
          },
        },
        driver: {
          select: {
            fullName: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      message: "Antrean reservasi berhasil diambil.",
      data: reservations,
    });
  } catch (error) {
    console.error("GET /api/admin/reservations:", error);

    return NextResponse.json(
      { message: "Gagal mengambil antrean reservasi." },
      { status: 500 }
    );
  }
}
