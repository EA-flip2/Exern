import sharp from "sharp";

const MAX_BYTES = 10 * 1024 * 1024;

export type DetectedKind = "jpeg" | "png" | "webp" | "svg" | "ico" | null;

export type PreparedUpload = {
  body: Buffer;
  contentType: string;
  extension: string;
  width?: number;
  height?: number;
  warning?: string;
};

export function detectImageKind(buffer: Buffer): DetectedKind {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpeg";
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "png";
  }
  if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  // ICO: 00 00 01 00
  if (buffer[0] === 0x00 && buffer[1] === 0x00 && buffer[2] === 0x01 && buffer[3] === 0x00) {
    return "ico";
  }
  const head = buffer.subarray(0, Math.min(buffer.length, 256)).toString("utf8").trim();
  if (head.includes("<svg") || head.startsWith("<?xml")) return "svg";
  return null;
}

export function assertFileSize(buffer: Buffer) {
  if (buffer.length > MAX_BYTES) {
    throw new Error("File is larger than 10 MB.");
  }
}

export async function prepareUploadBuffer(
  buffer: Buffer,
  kind: DetectedKind,
  options?: { minWidth?: number; minHeight?: number; allowIco?: boolean },
): Promise<PreparedUpload> {
  assertFileSize(buffer);
  if (!kind) throw new Error("Unsupported file type. Use JPG, PNG, WebP, or SVG.");

  if (kind === "svg") {
    return { body: buffer, contentType: "image/svg+xml", extension: "svg" };
  }

  if (kind === "ico") {
    if (!options?.allowIco) {
      throw new Error("ICO files are only allowed for the favicon.");
    }
    return {
      body: buffer,
      contentType: "image/x-icon",
      extension: "ico",
    };
  }

  // rotate() applies EXIF orientation; omitting withMetadata strips EXIF/GPS.
  // Never upscale: convert at the source pixel size only.
  const image = sharp(buffer, { failOn: "none" }).rotate();
  const meta = await image.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;

  let warning: string | undefined;
  if (
    options?.minWidth &&
    options?.minHeight &&
    (width < options.minWidth || height < options.minHeight)
  ) {
    warning = `This image is ${width}×${height}. Recommended minimum is ${options.minWidth}×${options.minHeight}.`;
  }

  const webp = await image.webp({ quality: 90 }).toBuffer();
  return {
    body: webp,
    contentType: "image/webp",
    extension: "webp",
    width,
    height,
    warning,
  };
}

export type PreparedGalleryUpload = PreparedUpload & {
  thumb: Buffer;
  landscape?: boolean;
};

function scaleToLongSide(width: number, height: number, maxLong: number) {
  const long = Math.max(width, height);
  if (long <= maxLong || width <= 0 || height <= 0) {
    return { width, height };
  }
  const scale = maxLong / long;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export async function prepareGalleryUpload(buffer: Buffer, kind: DetectedKind): Promise<PreparedGalleryUpload> {
  assertFileSize(buffer);
  if (kind !== "jpeg" && kind !== "png" && kind !== "webp") {
    throw new Error("Unsupported file type. Use JPG, PNG or WebP.");
  }

  const image = sharp(buffer, { failOn: "none" }).rotate();
  const meta = await image.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const landscape = width > height;

  const warnings: string[] = [];
  if (width < 1050 || height < 1350) {
    warnings.push(
      `This image is ${width}×${height}. Recommended size is 1050 × 1350 pixels (portrait) for both desktop and mobile.`,
    );
  }
  if (landscape) {
    warnings.push(
      "Landscape photos will be cropped on the cards unless you choose “Show whole image”.",
    );
  }

  const fullSize = scaleToLongSide(width, height, 1600);
  const thumbSize = scaleToLongSide(width, height, 1280);

  const body = await image
    .clone()
    .resize({
      width: fullSize.width,
      height: fullSize.height,
      withoutEnlargement: true,
      fit: "inside",
    })
    .webp({ quality: 90 })
    .toBuffer();

  const thumb = await image
    .clone()
    .resize({
      width: thumbSize.width,
      height: thumbSize.height,
      withoutEnlargement: true,
      fit: "inside",
    })
    .webp({ quality: 90 })
    .toBuffer();

  return {
    body,
    thumb,
    contentType: "image/webp",
    extension: "webp",
    width,
    height,
    landscape,
    warning: warnings.length ? warnings.join(" ") : undefined,
  };
}

export function storageObjectPath(folder: string, extension: string) {
  const safe = folder.replace(/[^a-z0-9/_-]/gi, "").replace(/\/+/g, "/").replace(/^\/|\/$/g, "");
  const stamp = Date.now();
  const rand = Math.random().toString(36).slice(2, 8);
  return `${safe || "uploads"}/${stamp}-${rand}.${extension}`;
}
