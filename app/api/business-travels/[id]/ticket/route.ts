
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

const BUCKET_NAME = "business-travel-tickets";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const { id } = await params;

    const employee = await prisma.employee.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });

    if (!employee) {
      return NextResponse.json(
        { success: false, message: "Data karyawan tidak ditemukan." },
        { status: 404 }
      );
    }

    const travel = await prisma.businessTravelRequest.findFirst({
      where: {
        id,
        employeeId: employee.id,
      },
      select: {
        ticketUrl: true,
      },
    });

    if (!travel) {
      return NextResponse.json(
        { success: false, message: "Pengajuan perjalanan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (!travel.ticketUrl) {
      return NextResponse.json(
        { success: false, message: "Tiket belum diunggah oleh Admin." },
        { status: 404 }
      );
    }

    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(travel.ticketUrl, 300);

    if (error || !data?.signedUrl) {
      console.error("CREATE TICKET SIGNED URL ERROR:", error);

      return NextResponse.json(
        { success: false, message: "Gagal membuka tiket perjalanan." },
        { status: 500 }
      );
    }

    return NextResponse.redirect(data.signedUrl);
  } catch (error) {
    console.error("GET BUSINESS TRAVEL TICKET ERROR:", error);

    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan saat membuka tiket." },
      { status: 500 }
    );
  }
}
