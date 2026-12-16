import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

async function authorizeAdmin() {
  const session = await auth();

  if (!session?.user?.id) {
    return {
      error: NextResponse.json(
        { success: false, message: "Silakan login terlebih dahulu." },
        { status: 401 }
      ),
    };
  }

  if (!["GA", "ADMIN"].includes(session.user.role ?? "")) {
    return {
      error: NextResponse.json(
        { success: false, message: "Anda tidak memiliki akses." },
        { status: 403 }
      ),
    };
  }

  return { error: null };
}

export async function GET() {
  try {
    const { error } = await authorizeAdmin();
    if (error) return error;

    const news = await prisma.news.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ success: true, data: news });
  } catch (error) {
    console.error("GET ADMIN NEWS ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Gagal mengambil berita." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { error } = await authorizeAdmin();
    if (error) return error;

    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const content =
      typeof body.content === "string" ? body.content.trim() : "";

    if (!title || !content) {
      return NextResponse.json(
        { success: false, message: "Judul dan isi berita wajib diisi." },
        { status: 400 }
      );
    }

    if (title.length > 180) {
      return NextResponse.json(
        { success: false, message: "Judul maksimal 180 karakter." },
        { status: 400 }
      );
    }

    const summary =
      typeof body.summary === "string" ? body.summary.trim() || null : null;
    const imageUrl =
      typeof body.imageUrl === "string" ? body.imageUrl.trim() || null : null;
    const isPublished = body.isPublished === true;
    const sortOrder = Number.isInteger(body.sortOrder) ? body.sortOrder : 0;

    const news = await prisma.news.create({
      data: {
        title,
        content,
        summary,
        imageUrl,
        isPublished,
        sortOrder,
        publishedAt: isPublished ? new Date() : null,
      },
    });

    return NextResponse.json({ success: true, data: news }, { status: 201 });
  } catch (error) {
    console.error("POST ADMIN NEWS ERROR:", error);
    return NextResponse.json(
      { success: false, message: "Gagal membuat berita." },
      { status: 500 }
    );
  }
}
