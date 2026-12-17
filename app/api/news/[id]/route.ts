import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;

    const news = await prisma.news.findFirst({
      where: {
        id,
        isPublished: true,
      },
      select: {
        id: true,
        title: true,
        summary: true,
        content: true,
        imageUrl: true,
        publishedAt: true,
      },
    });

    if (!news) {
      return NextResponse.json(
        { success: false, message: "Berita tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, data: news },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("GET NEWS DETAIL ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil berita." },
      { status: 500 }
    );
  }
}
