import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function authorizeAdmin() {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json(
      { success: false, message: "Silakan login terlebih dahulu." },
      { status: 401 }
    );
  }

  if (!["GA", "ADMIN"].includes(session.user.role ?? "")) {
    return NextResponse.json(
      { success: false, message: "Anda tidak memiliki akses." },
      { status: 403 }
    );
  }

  return null;
}

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const denied = await authorizeAdmin();
    if (denied) return denied;

    const { id } = await params;
    const news = await prisma.news.findUnique({ where: { id } });

    if (!news) {
      return NextResponse.json(
        { success: false, message: "Berita tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: news });
  } catch (error) {
    console.error("GET ADMIN NEWS ITEM ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Gagal mengambil berita." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: RouteContext
) {
  try {
    const denied = await authorizeAdmin();
    if (denied) return denied;

    const { id } = await params;
    const body = await request.json();
    const current = await prisma.news.findUnique({ where: { id } });

    if (!current) {
      return NextResponse.json(
        { success: false, message: "Berita tidak ditemukan." },
        { status: 404 }
      );
    }

    const data: {
      title?: string;
      content?: string;
      summary?: string | null;
      imageUrl?: string | null;
      isPublished?: boolean;
      sortOrder?: number;
      publishedAt?: Date | null;
    } = {};

    if (body.title !== undefined) {
      if (typeof body.title !== "string" || !body.title.trim()) {
        return NextResponse.json(
          { success: false, message: "Judul berita tidak boleh kosong." },
          { status: 400 }
        );
      }
      if (body.title.trim().length > 180) {
        return NextResponse.json(
          { success: false, message: "Judul maksimal 180 karakter." },
          { status: 400 }
        );
      }
      data.title = body.title.trim();
    }

    if (body.content !== undefined) {
      if (typeof body.content !== "string" || !body.content.trim()) {
        return NextResponse.json(
          { success: false, message: "Isi berita tidak boleh kosong." },
          { status: 400 }
        );
      }
      data.content = body.content.trim();
    }

    if (body.summary !== undefined) {
      if (body.summary !== null && typeof body.summary !== "string") {
        return NextResponse.json(
          { success: false, message: "Ringkasan berita tidak valid." },
          { status: 400 }
        );
      }
      data.summary =
        typeof body.summary === "string" ? body.summary.trim() || null : null;
    }

    if (body.imageUrl !== undefined) {
      if (body.imageUrl !== null && typeof body.imageUrl !== "string") {
        return NextResponse.json(
          { success: false, message: "URL gambar tidak valid." },
          { status: 400 }
        );
      }
      data.imageUrl =
        typeof body.imageUrl === "string" ? body.imageUrl.trim() || null : null;
    }

    if (body.sortOrder !== undefined) {
      if (!Number.isInteger(body.sortOrder)) {
        return NextResponse.json(
          { success: false, message: "Urutan berita harus berupa angka bulat." },
          { status: 400 }
        );
      }
      data.sortOrder = body.sortOrder;
    }

    if (body.isPublished !== undefined) {
      if (typeof body.isPublished !== "boolean") {
        return NextResponse.json(
          { success: false, message: "Status publikasi tidak valid." },
          { status: 400 }
        );
      }
      data.isPublished = body.isPublished;
      data.publishedAt = body.isPublished
        ? current.publishedAt ?? new Date()
        : null;
    }

    const news = await prisma.news.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, data: news });
  } catch (error) {
    console.error("PATCH ADMIN NEWS ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Gagal memperbarui berita." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const denied = await authorizeAdmin();
    if (denied) return denied;

    const { id } = await params;
    const current = await prisma.news.findUnique({ where: { id } });

    if (!current) {
      return NextResponse.json(
        { success: false, message: "Berita tidak ditemukan." },
        { status: 404 }
      );
    }

    await prisma.news.delete({ where: { id } });

    return NextResponse.json({ success: true, message: "Berita dihapus." });
  } catch (error) {
    console.error("DELETE ADMIN NEWS ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Gagal menghapus berita." },
      { status: 500 }
    );
  }
}
