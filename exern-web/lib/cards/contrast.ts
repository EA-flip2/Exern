function luminance(hex: string) {
  const raw = hex.replace("#", "");
  const n = Number.parseInt(raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw, 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const conv = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * conv(r) + 0.7152 * conv(g) + 0.0722 * conv(b);
}

export function contrastRatio(a: string, b: string) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

export function qrContrastWarning(fg: string, bg: string) {
  const ratio = contrastRatio(fg, bg);
  if (ratio < 3) {
    return "This QR colour pair is too low-contrast to scan reliably. Darken the dots or lighten the background.";
  }
  if (ratio < 4.5) {
    return "This QR may be hard to scan in bright light. A darker foreground on a lighter background works better.";
  }
  return "";
}

export function readableOn(bg: string) {
  return contrastRatio("#FFFFFF", bg) >= contrastRatio("#05091D", bg) ? "#FFFFFF" : "#05091D";
}
