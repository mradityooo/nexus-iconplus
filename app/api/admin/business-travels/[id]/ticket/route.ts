
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase-admin";

const BUCKET_NAME = "business-travel-tickets";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// POST: Upload tiket PDF oleh Admin/GA/Supervisor
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let uploadedPath: string | null = null;

  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    if (!["ADMIN", "GA", "SUPERVISOR"].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, message: "Anda tidak memiliki akses." },
        { status: 403 }
      );
    }

    const { id } = await params;

    const travel = await prisma.businessTravelRequest.findUnique({
      where: { id },
      select: { id: true, ticketUrl: true },
    });

    if (!travel) {
      return NextResponse.json(
        { success: false, message: "Data perjalanan dinas tidak ditemukan." },
        { status: 404 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: "File tiket belum dipilih." },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { success: false, message: "File harus berformat PDF." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, message: "Ukuran file maksimal 5 MB." },
        { status: 400 }
      );
    }

    const fileBuffer = Buffer.from(await file.arrayBuffer());

    const pdfSignature = fileBuffer.subarray(0, 5).toString();

    if (pdfSignature !== "%PDF-") {
      return NextResponse.json(
        { success: false, message: "File bukan dokumen PDF yang valid." },
        { status: 400 }
      );
    }

    const filePath = `${id}/${crypto.randomUUID()}.pdf`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from(BUCKET_NAME)
      .upload(filePath, fileBuffer, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      console.error("UPLOAD BUSINESS TRAVEL TICKET ERROR:", uploadError);

      return NextResponse.json(
        { success: false, message: "Gagal mengunggah tiket ke penyimpanan." },
        { status: 500 }
      );
    }

    uploadedPath = filePath;

    await prisma.businessTravelRequest.update({
      where: { id },
      data: { ticketUrl: filePath },
    });

    if (travel.ticketUrl) {
      const { error: deleteError } = await supabaseAdmin.storage
        .from(BUCKET_NAME)
        .remove([travel.ticketUrl]);

      if (deleteError) {
        console.error("DELETE OLD BUSINESS TRAVEL TICKET ERROR:", deleteError);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Tiket perjalanan berhasil diunggah.",
    });
  } catch (error) {
    console.error("POST BUSINESS TRAVEL TICKET ERROR:", error);

    if (uploadedPath) {
      const { error: cleanupError } = await supabaseAdmin.storage
        .from(BUCKET_NAME)
        .remove([uploadedPath]);

      if (cleanupError) {
        console.error("CLEANUP UPLOADED TICKET ERROR:", cleanupError);
      }
    }

    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan saat mengunggah tiket." },
      { status: 500 }
    );
  }
}

// GET: Membuka tiket oleh karyawan pemilik pengajuan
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
      where: { id, employeeId: employee.id },
      select: { ticketUrl: true },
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

    const { data, error } = await supabaseAdmin.storage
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
