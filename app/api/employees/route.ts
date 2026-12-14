import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const accountRoles = [
  "EMPLOYEE",
  "GA",
  "BRANCH_HEAD",
  "TREASURER",
] as const;

async function checkAdmin() {
  const session = await auth();

  if (!session?.user || !["GA", "ADMIN"].includes(session.user.role)) {
    return null;
  }

  return session;
}

export async function GET() {
  try {
    const session = await checkAdmin();

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
    }

    const employees = await prisma.employee.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            email: true,
            status: true,
            role: true,
          },
        },
      },
    });

    return NextResponse.json({ data: employees });
  } catch (error) {
    console.error("[GET EMPLOYEES]", error);
    return NextResponse.json(
      { message: "Gagal mengambil data karyawan." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await checkAdmin();

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();

    const employeeCode = String(body.employeeCode ?? "")
      .trim()
      .toUpperCase();
    const fullName = String(body.fullName ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const department = String(body.department ?? "").trim();
    const position = String(body.position ?? "").trim();
    const workLocation = String(body.workLocation ?? "").trim();
    const email = String(body.email ?? "")
      .trim()
      .toLowerCase();
    const password = String(body.password ?? "");
    const requestedRole = String(body.role ?? "").trim();

    const role = accountRoles.find((item) => item === requestedRole);

    if (!employeeCode || !fullName || !email || !password || !role) {
      return NextResponse.json(
        { message: "Data karyawan, email, password, dan role wajib diisi." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { message: "Format email tidak valid." },
        { status: 400 }
      );
    }

    if (password.length < 12) {
      return NextResponse.json(
        { message: "Password awal minimal 12 karakter." },
        { status: 400 }
      );
    }

    const joinDate = body.joinDate ? new Date(body.joinDate) : null;

    if (joinDate && Number.isNaN(joinDate.getTime())) {
      return NextResponse.json(
        { message: "Format tanggal bergabung tidak valid." },
        { status: 400 }
      );
    }

    const passwordHash = await hash(password, 12);

    const employee = await prisma.$transaction(async (tx) => {
      const existingEmployee = await tx.employee.findUnique({
        where: { employeeCode },
        select: { id: true },
      });

      if (existingEmployee) {
        throw new Error("EMPLOYEE_CODE_EXISTS");
      }

      const existingUser = await tx.user.findUnique({
        where: { email },
        select: { id: true },
      });

      if (existingUser) {
        throw new Error("EMAIL_EXISTS");
      }

      const user = await tx.user.create({
        data: {
          email,
          password: passwordHash,
          role,
          status: "ACTIVE",
        },
        select: { id: true },
      });

      return tx.employee.create({
        data: {
          employeeCode,
          fullName,
          phone: phone || null,
          department: department || null,
          position: position || null,
          workLocation: workLocation || null,
          joinDate,
          userId: user.id,
        },
        include: {
          user: {
            select: {
              email: true,
              status: true,
              role: true,
            },
          },
        },
      });
    });

    return NextResponse.json(
      {
        message: "Karyawan dan akun berhasil dibuat.",
        data: employee,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[CREATE EMPLOYEE AND ACCOUNT]", error);

    if (error instanceof Error) {
      if (error.message === "EMPLOYEE_CODE_EXISTS") {
        return NextResponse.json(
          { message: "Employee ID sudah terdaftar." },
          { status: 409 }
        );
      }

      if (error.message === "EMAIL_EXISTS") {
        return NextResponse.json(
          { message: "Email sudah digunakan." },
          { status: 409 }
        );
      }

      // Menangani duplikasi yang terjadi bersamaan (unique constraint Prisma).
      if ("code" in error && error.code === "P2002") {
        return NextResponse.json(
          { message: "Employee ID atau email sudah digunakan." },
          { status: 409 }
        );
      }
    }

    return NextResponse.json(
      { message: "Gagal membuat karyawan dan akun." },
      { status: 500 }
    );
  }
}
