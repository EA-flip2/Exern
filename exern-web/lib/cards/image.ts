const TARGET_BYTES = 500 * 1024;

function readAsDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("That file could not be read."));
    reader.readAsDataURL(blob);
  });
}

async function paintToWebp(source: CanvasImageSource, width: number, height: number, quality: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not compress that image.");
  ctx.drawImage(source, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
  if (!blob) throw new Error("Could not compress that image.");
  return blob;
}

export async function fileToCompressedDataUrl(file: File, maxBytes = TARGET_BYTES) {
  if (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
    const url = await readAsDataUrl(file);
    if (url.length > maxBytes * 1.4) {
      throw new Error("Please choose a smaller SVG, under about 500KB.");
    }
    return url;
  }
  const bitmap = await createImageBitmap(file);
  let width = bitmap.width;
  let height = bitmap.height;
  const maxEdge = 960;
  if (width > maxEdge || height > maxEdge) {
    const scale = maxEdge / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }
  let quality = 0.82;
  let blob = await paintToWebp(bitmap, width, height, quality);
  for (let i = 0; i < 5 && blob.size > maxBytes; i++) {
    quality = Math.max(0.45, quality - 0.12);
    width = Math.round(width * 0.85);
    height = Math.round(height * 0.85);
    blob = await paintToWebp(bitmap, Math.max(48, width), Math.max(48, height), quality);
  }
  bitmap.close();
  if (blob.size > maxBytes) {
    throw new Error("Please choose a smaller photo, under about 500KB after compression.");
  }
  return readAsDataUrl(blob);
}

export async function blobToCompressedDataUrl(blob: Blob, maxBytes = TARGET_BYTES) {
  const file = new File([blob], "photo.webp", { type: blob.type || "image/webp" });
  return fileToCompressedDataUrl(file, maxBytes);
}
