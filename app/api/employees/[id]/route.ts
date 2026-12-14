import { hash } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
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

  if (
    !session?.user ||
    !["GA", "ADMIN"].includes(session.user.role)

  ) {
    return null;
  }

  return session;
}

// GET DETAIL KARYAWAN
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await checkAdmin();

    if (!session) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 403 }
      );
    }

    const { id } = await params;

    const employee = await prisma.employee.findUnique({
      where: { id },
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

    if (!employee) {
      return NextResponse.json(
        { message: "Karyawan tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: employee });
  } catch (error) {
    console.error("[GET EMPLOYEE]", error);

    return NextResponse.json(
      { message: "Gagal mengambil detail karyawan." },
      { status: 500 }
    );
  }
}

// UPDATE KARYAWAN
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await checkAdmin();

    if (!session) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    const employeeCode = String(body.employeeCode ?? "")
      .trim()
      .toUpperCase();
    const fullName = String(body.fullName ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const department = String(body.department ?? "").trim();
    const position = String(body.position ?? "").trim();
    const workLocation = String(body.workLocation ?? "").trim();
    const joinDate = body.joinDate ? new Date(body.joinDate) : null;

    if (!employeeCode || !fullName) {
      return NextResponse.json(
        { message: "Employee ID dan nama wajib diisi." },
        { status: 400 }
      );
    }

    if (joinDate && Number.isNaN(joinDate.getTime())) {
      return NextResponse.json(
        { message: "Format tanggal bergabung tidak valid." },
        { status: 400 }
      );
    }

    const currentEmployee = await prisma.employee.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });

    if (!currentEmployee) {
      return NextResponse.json(
        { message: "Karyawan tidak ditemukan." },
        { status: 404 }
      );
    }

    const duplicateCode = await prisma.employee.findUnique({
      where: { employeeCode },
      select: { id: true },
    });

    if (duplicateCode && duplicateCode.id !== id) {
      return NextResponse.json(
        { message: "Employee ID sudah digunakan." },
        { status: 409 }
      );
    }

    let account:
      | { email: string; passwordHash: string; role: (typeof accountRoles)[number] }
      | null = null;
    
    let passwordResetHash: string | null = null;

    // Jika karyawan belum punya akun, data akun wajib dilengkapi.
    if (!currentEmployee.userId) {
      if (!["GA", "ADMIN"].includes(session.user.role)) {
        return NextResponse.json(
          { message: "Hanya GA atau ADMIN yang dapat membuat akun." },
          { status: 403 }
        );
      }

      const email = String(body.email ?? "").trim().toLowerCase();
      const password = String(body.password ?? "");
      const requestedRole = String(body.role ?? "").trim();
      const role = accountRoles.find((item) => item === requestedRole);

      if (!email || !password || !role) {
        return NextResponse.json(
          { message: "Email, password awal, dan role wajib diisi." },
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

      const existingUser = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });

      if (existingUser) {
        return NextResponse.json(
          { message: "Email sudah digunakan." },
          { status: 409 }
        );
      }

      account = {
        email,
        passwordHash: await hash(password, 12),
        role,
      };
    } else {
      const newPassword = String(body.password ?? "");

      // Field kosong berarti password akun yang sudah terhubung tetap dipakai.
      if (newPassword) {
        if (newPassword.length < 12) {
          return NextResponse.json(
            { message: "Password baru minimal 12 karakter." },
            { status: 400 }
          );
        }

        passwordResetHash = await hash(newPassword, 12);
      }
    }

    const updatedEmployee = await prisma.$transaction(async (tx) => {
      let userId = currentEmployee.userId;

      if (account) {
        const user = await tx.user.create({
          data: {
            email: account.email,
            password: account.passwordHash,
            role: account.role,
            status: "ACTIVE",
          },
          select: { id: true },
        });

        userId = user.id;
      }

      if (passwordResetHash && currentEmployee.userId) {
        await tx.user.update({
          where: { id: currentEmployee.userId },
          data: { password: passwordResetHash },
        });
      }

      return tx.employee.update({
        where: { id },
        data: {
          employeeCode,
          fullName,
          phone: phone || null,
          department: department || null,
          position: position || null,
          workLocation: workLocation || null,
          joinDate,
          userId,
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

    return NextResponse.json({
      message:
        account || passwordResetHash
          ? "Data karyawan dan akun berhasil diperbarui."
          : "Data karyawan berhasil diperbarui.",
      data: updatedEmployee,
    });
  } catch (error) {
    console.error("[UPDATE EMPLOYEE]", error);

    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { message: "Employee ID atau email sudah digunakan." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Gagal memperbarui data karyawan." },
      { status: 500 }
    );
  }
}

// DELETE KARYAWAN
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await checkAdmin();

    if (!session) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 403 }
      );
    }

    const { id } = await params;

    const employee = await prisma.employee.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            reservations: true,
          },
        },
      },
    });

    if (!employee) {
      return NextResponse.json(
        { message: "Karyawan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (employee.userId || employee._count.reservations > 0) {
      return NextResponse.json(
        {
          message:
            "Karyawan tidak dapat dihapus karena sudah memiliki akun atau riwayat reservasi.",
        },
        { status: 409 }
      );
    }

    await prisma.employee.delete({
      where: { id },
    });

    return NextResponse.json({
      message: "Karyawan berhasil dihapus.",
    });
  } catch (error) {
    console.error("[DELETE EMPLOYEE]", error);

    return NextResponse.json(
      { message: "Gagal menghapus karyawan." },
      { status: 500 }
    );
  }
}
