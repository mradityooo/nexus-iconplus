import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { prisma } from "@/lib/prisma";

const BUCKET = "profile-photos";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
]);

export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, employee: { select: { id: true } } },
    });

    if (!user?.employee) {
      return NextResponse.json(
        { message: "Data karyawan tidak ditemukan." },
        { status: 404 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "Pilih foto terlebih dahulu." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { message: "Gunakan gambar JPG, PNG, atau WebP." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { message: "Ukuran foto harus lebih dari 0 dan maksimal 5 MB." },
        { status: 400 }
      );
    }

    const storage = getSupabaseAdmin().storage.from(BUCKET);
    const objectPath = `users/${user.id}/avatar`;

    const { error: uploadError } = await storage.upload(
      objectPath,
      new Uint8Array(await file.arrayBuffer()),
      {
        contentType: file.type,
        upsert: true,
        cacheControl: "3600",
      }
    );

    if (uploadError) {
      console.error("Upload foto profil:", uploadError);
      return NextResponse.json(
        { message: "Foto gagal disimpan. Periksa konfigurasi bucket." },
        { status: 500 }
      );
    }

    const { data, error: urlError } = await storage.createSignedUrl(
      objectPath,
      60 * 60
    );

    if (urlError || !data?.signedUrl) {
      console.error("Signed URL foto profil:", urlError);
      return NextResponse.json(
        { message: "Foto tersimpan, tetapi gagal membuat URL foto." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: "Foto profil berhasil disimpan.",
      photoUrl: data.signedUrl,
    });
  } catch (error) {
    console.error("POST /api/profile/photo:", error);
    return NextResponse.json(
      { message: "Terjadi kesalahan saat mengunggah foto." },
      { status: 500 }
    );
  }
}
