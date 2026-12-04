
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const requestedType = new URL(request.url).searchParams.get("type");

    if (
      requestedType &&
      requestedType !== "PRE_USE" &&
      requestedType !== "POST_RETURN"
    ) {
      return NextResponse.json(
        { message: "Jenis inspeksi tidak valid." },
        { status: 400 }
      );
    }

    const type = requestedType ?? "PRE_USE";

    const inspectionFilter =
      type === "PRE_USE"
        ? { none: { type: "PRE_USE" as const } }
        : {
            some: { type: "PRE_USE" as const },
            none: { type: "POST_RETURN" as const },
          };

    const reservations = await prisma.vehicleReservation.findMany({
      where: {
        status: "APPROVED",
        returnedAt: null,
        employee: { userId: session.user.id },
        inspections: inspectionFilter,
      },
      include: {
        vehicle: true,
        driver: true,
        employee: true,
        inspections: {
          select: { type: true, inspectedAt: true },
        },
      },
      orderBy: { startAt: "asc" },
    });

    return NextResponse.json({
      success: true,
      data: reservations,
    });
  } catch (error) {
    console.error("GET inspections error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil reservasi untuk inspeksi." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const { reservationId, notes, items, type } = body;

    if (type !== "PRE_USE" && type !== "POST_RETURN") {
      return NextResponse.json(
        { message: "Jenis inspeksi tidak valid." },
        { status: 400 }
      );
    }

    if (
      typeof reservationId !== "string" ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        { message: "Data inspeksi tidak lengkap" },
        { status: 400 }
      );
    }

    const validConditions = [
      "GOOD",
      "NEEDS_ATTENTION",
      "NOT_APPLICABLE",
    ];

    const templateIds = items.map((item) => item.templateId);

    if (
      items.some(
        (item) =>
          typeof item.templateId !== "string" ||
          !validConditions.includes(item.condition)
      ) ||
      new Set(templateIds).size !== items.length
    ) {
      return NextResponse.json(
        { message: "Data checklist tidak valid" },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const reservation = await tx.vehicleReservation.findFirst({
        where: {
          id: reservationId,
          status: "APPROVED",
          employee: {
            userId: session.user.id,
          },
        },
        include: {
          employee: true,
          vehicle: true,
          inspections: {
            select: {type: true},
          }
        },
      });

      if (!reservation) {
        throw new Error("RESERVATION_NOT_FOUND");
      }

      const hasPreUse = reservation.inspections.some(
        (inspection) => inspection.type === "PRE_USE"
      );
      const hasPostReturn = reservation.inspections.some(
        (inspection) => inspection.type === "POST_RETURN"
      );

      if (type === "PRE_USE" && hasPreUse) {
        throw new Error("INSPECTION_ALREADY_EXISTS");
      }

      if (type === "POST_RETURN" && !hasPreUse) {
        throw new Error("PRE_USE_REQUIRED");
      }

      if (type === "POST_RETURN" && hasPostReturn) {
        throw new Error("INSPECTION_ALREADY_EXISTS");
      }

      const templates = await tx.inspectionTemplate.findMany({
        where: {
          isActive: true,
        },
        select: {
          id: true,
        },
      });

      const activeTemplateIds = templates.map((template) => template.id);

      if (
        activeTemplateIds.length !== items.length ||
        !activeTemplateIds.every((id) => templateIds.includes(id))
      ) {
        throw new Error("CHECKLIST_INCOMPLETE");
      }

      const inspection = await tx.inspection.create({
        data: {
          reservationId: reservation.id,
          employeeId: reservation.employeeId,
          vehicleId: reservation.vehicleId,
          status: "SUBMITTED",
          type,
          notes:
            typeof notes === "string" && notes.trim()
              ? notes.trim()
              : null,
          inspectedAt: new Date(),
          items: {
            create: items.map((item) => ({
              templateId: item.templateId,
              condition: item.condition,
            })),
          },
        },
        include: {
          items: {
            include: {
              template: true,
            },
          },
          vehicle: true,
        },
      });

      if (type === "POST_RETURN") {
        await tx.vehicleReservation.update({
          where: { id: reservation.id },
          data: {
            returnedAt: new Date(),
            status: "COMPLETED",
          },
        });
      }

      return inspection;
    });

    return NextResponse.json(
      {
        success: true,
        message:
        type === "PRE_USE"
          ? "Inspeksi sebelum pemakaian berhasil dikirim."
          : "Inspeksi pengembalian berhasil dikirim.",
        data: result,
      },
      { status: 201 }
    );
    
  } catch (error) {
    console.error("POST inspection error:", error);

    if (error instanceof Error) {
      const knownErrors: Record<
        string,
        { message: string; status: number }
      > = {
        RESERVATION_NOT_FOUND: {
          message: "Reservasi tidak ditemukan atau belum disetujui.",
          status: 404,
        },
        CHECKLIST_INCOMPLETE: {
          message: "Semua checklist aktif wajib diisi.",
          status: 400,
        },
        INSPECTION_ALREADY_EXISTS: {
          message: "Jenis inspeksi ini sudah pernah dikirim.",
          status: 409,
        },
        PRE_USE_REQUIRED: {
          message: "Kirim inspeksi sebelum pemakaian terlebih dahulu.",
          status: 400,
        },
      };

      const knownError = knownErrors[error.message];

      if (knownError) {
        return NextResponse.json(
          { message: knownError.message },
          { status: knownError.status }
        );
      }
    }

    return NextResponse.json(
      { message: "Gagal menyimpan hasil inspeksi" },
      { status: 500 }
    );
  }
}
