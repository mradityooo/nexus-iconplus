import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    if (!["GA", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, message: "Anda tidak memiliki akses." },
        { status: 403 }
      );
    }

    const businessTravels =
      await prisma.businessTravelRequest.findMany({
        include: {
          employee: {
            select: {
              id: true,
              employeeCode: true,
              fullName: true,
              department: true,
              position: true,
            },
          },
          approvedBy: {
            select: {
              id: true,
              email: true,
            },
          },
          facilities: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });

    return NextResponse.json({
      success: true,
      data: businessTravels,
    });
  } catch (error) {
    console.error("GET ADMIN BUSINESS TRAVEL ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data perjalanan dinas.",
        debug:
          error instanceof Error
            ? error.message
            : String(error),
      },
      { status: 500 }
    );
  }
}
