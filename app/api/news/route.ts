import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const news = await prisma.news.findMany({
      where: { isPublished: true },
      orderBy: [
        { sortOrder: "asc" },
        { publishedAt: "desc" },
      ],
      select: {
        id: true,
        title: true,
        summary: true,
        content: true,
        imageUrl: true,
        publishedAt: true,
      },
    });

    return NextResponse.json(
      { success: true, data: news },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET NEWS ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil berita." },
      { status: 500 }
    );
  }
}
