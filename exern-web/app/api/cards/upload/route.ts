import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { detectImageKind } from "@/lib/cms/upload-media";
import sharp from "sharp";
import { PHOTO_MAX_BYTES } from "@/lib/cards/defaults";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to upload a photo." }, { status: 401 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "The file did not arrive. Try again." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a photo to upload." }, { status: 400 });
  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length > PHOTO_MAX_BYTES) {
    return NextResponse.json({ error: "Please choose a photo smaller than 5MB." }, { status: 400 });
  }
  const kind = detectImageKind(buffer);
  const purpose = String(form.get("purpose") ?? "photo");
  if (purpose === "welcome") {
    if (kind !== "jpeg" && kind !== "png" && kind !== "webp" && kind !== "svg") {
      return NextResponse.json({ error: "Use a JPG, PNG, WebP or SVG file." }, { status: 400 });
    }
  } else if (kind !== "jpeg" && kind !== "png" && kind !== "webp") {
    return NextResponse.json({ error: "Use a JPG, PNG or WebP photo." }, { status: 400 });
  }

  let body = buffer;
  let contentType = file.type || "image/webp";
  let extension = "webp";
  if (kind === "svg") {
    contentType = "image/svg+xml";
    extension = "svg";
  } else {
    const image = sharp(buffer, { failOn: "none" }).rotate();
    const resized = image.resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true });
    body = await resized.webp({ quality: 88 }).toBuffer();
    contentType = "image/webp";
    extension = "webp";
  }

  const folder = purpose === "welcome" ? "welcome" : purpose === "logo" ? "logo" : "photo";
  const path = `${user.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const { error } = await supabase.storage.from("card-media").upload(path, body, {
    contentType,
    upsert: false,
  });
  if (error) return NextResponse.json({ error: "Could not store that file. Try again." }, { status: 500 });
  const { data } = supabase.storage.from("card-media").getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl, path });
}
