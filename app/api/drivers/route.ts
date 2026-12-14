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
        { message: "Anda tidak memiliki akses." },
        { status: 403 }
      );
    }

    const drivers = await prisma.driver.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ data: drivers });
  } catch (error) {
    console.error("GET /api/drivers:", error);
    return NextResponse.json(
      { message: "Gagal mengambil data driver." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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
        { message: "Anda tidak memiliki akses." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { message: "Format data tidak valid." },
        { status: 400 }
      );
    }

    const fullName =
      typeof body.fullName === "string" ? body.fullName.trim() : "";
    const phone =
      typeof body.phone === "string" ? body.phone.trim() || null : null;
    const licenseNumber =
      typeof body.licenseNumber === "string"
        ? body.licenseNumber.trim().toUpperCase() || null
        : null;

    if (!fullName) {
      return NextResponse.json(
        { message: "Nama driver wajib diisi." },
        { status: 400 }
      );
    }

    const driver = await prisma.driver.create({
      data: {
        fullName,
        phone,
        licenseNumber,
        status: "ACTIVE",
      },
    });

    return NextResponse.json(
      { message: "Driver berhasil ditambahkan.", data: driver },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/drivers:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { message: "Nomor SIM sudah terdaftar." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Gagal menambahkan driver." },
      { status: 500 }
    );
  }
}
