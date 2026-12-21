export type InstructionListStyle = "numbered" | "bullets";
export type InstructionMediaKind = "image" | "video" | "video_link";

export type PublicInstructionMedia = {
  id: string;
  kind: InstructionMediaKind;
  src: string;
  poster: string;
  alt: string;
  caption: string;
  embedUrl: string;
};

export type PublicInstructionSet = {
  id: string;
  title: string;
  subtitle: string;
  listStyle: InstructionListStyle;
  media: PublicInstructionMedia[];
  steps: { id: string; text: string }[];
};

export function parseVideoLink(raw: string) {
  const value = raw.trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "");

  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    if (!id) return null;
    return {
      provider: "youtube" as const,
      id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&enablejsapi=1`,
    };
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const id = url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).at(-1);
    if (!id) return null;
    return {
      provider: "youtube" as const,
      id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&enablejsapi=1`,
    };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = url.pathname.split("/").filter(Boolean).at(-1);
    if (!id || !/^\d+$/.test(id)) return null;
    return {
      provider: "vimeo" as const,
      id,
      embedUrl: `https://player.vimeo.com/video/${id}`,
    };
  }
  return null;
}

export function detectVideoKind(buffer: Buffer): "mp4" | "webm" | null {
  if (buffer.length < 12) return null;
  if (buffer[4] === 0x66 && buffer[5] === 0x74 && buffer[6] === 0x79 && buffer[7] === 0x70) {
    return "mp4";
  }
  if (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) {
    return "webm";
  }
  return null;
}

export const VIDEO_MAX_BYTES = 50 * 1024 * 1024;
