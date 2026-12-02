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
        { message: "Anda tidak memiliki akses untuk melihat inspeksi." },
        { status: 403 }
      );
    }

    const inspections = await prisma.inspection.findMany({
      orderBy: [
        { inspectedAt: "desc" },
        { createdAt: "desc" },
      ],
      include: {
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
            vehicleCode: true,
          },
        },
        reservation: {
          select: {
            id: true,
            startAt: true,
            endAt: true,
            destination: true,
            purpose: true,
          },
        },
        items: {
          include: {
            template: {
              select: {
                name: true,
                description: true,
                sortOrder: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json({
      message: "Data inspeksi berhasil diambil.",
      data: inspections,
    });
  } catch (error) {
    console.error("GET /api/admin/inspections:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data inspeksi." },
      { status: 500 }
    );
  }
}
