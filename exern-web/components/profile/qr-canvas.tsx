"use client";

import { useEffect, useRef } from "react";
import QRCode from "qrcode";
import type { CardDesign } from "@/lib/cards/types";

function drawExernMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = "#1CB861";
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(-s * 0.15, -s * 0.7);
  ctx.lineTo(s * 0.55, 0);
  ctx.lineTo(-s * 0.15, s * 0.7);
  ctx.lineTo(-s * 0.45, s * 0.4);
  ctx.lineTo(s * 0.1, 0);
  ctx.lineTo(-s * 0.45, -s * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawStyledQr(
  canvas: HTMLCanvasElement,
  value: string,
  design: CardDesign,
  pixel = 720,
) {
  const qr = QRCode.create(value, { errorCorrectionLevel: design.qr.logo ? "H" : "M" });
  const count = qr.modules.size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = pixel;
  canvas.height = pixel;
  ctx.fillStyle = design.qr.bg;
  ctx.fillRect(0, 0, pixel, pixel);
  const pad = pixel * 0.08;
  const cell = (pixel - pad * 2) / count;
  const finder = 7;

  function isFinder(x: number, y: number) {
    const inA = x < finder && y < finder;
    const inB = x >= count - finder && y < finder;
    const inC = x < finder && y >= count - finder;
    return inA || inB || inC;
  }

  ctx.fillStyle = design.qr.fg;
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (!qr.modules.get(x, y) || isFinder(x, y)) continue;
      const px = pad + x * cell;
      const py = pad + y * cell;
      if (design.qr.dot === "dots") {
        ctx.beginPath();
        ctx.arc(px + cell / 2, py + cell / 2, cell * 0.38, 0, Math.PI * 2);
        ctx.fill();
      } else if (design.qr.dot === "rounded") {
        const r = cell * 0.32;
        ctx.beginPath();
        ctx.roundRect(px + cell * 0.08, py + cell * 0.08, cell * 0.84, cell * 0.84, r);
        ctx.fill();
      } else {
        ctx.fillRect(px, py, cell + 0.4, cell + 0.4);
      }
    }
  }

  function finderAt(ox: number, oy: number) {
    if (!ctx) return;
    const x = pad + ox * cell;
    const y = pad + oy * cell;
    const s = finder * cell;
    const r = design.qr.corner === "rounded" ? s * 0.22 : 0;
    ctx.strokeStyle = design.qr.fg;
    ctx.lineWidth = cell * 0.9;
    ctx.beginPath();
    ctx.roundRect(x + cell * 0.45, y + cell * 0.45, s - cell * 0.9, s - cell * 0.9, r);
    ctx.stroke();
    ctx.fillStyle = design.qr.fg;
    const inner = cell * 3;
    ctx.beginPath();
    ctx.roundRect(x + cell * 2, y + cell * 2, inner, inner, r * 0.5);
    ctx.fill();
  }

  finderAt(0, 0);
  finderAt(count - finder, 0);
  finderAt(0, count - finder);

  if (design.qr.logo) {
    const logo = pixel * design.qr.logoSize;
    const lx = (pixel - logo) / 2;
    const ly = (pixel - logo) / 2;
    ctx.fillStyle = design.qr.bg;
    ctx.beginPath();
    ctx.roundRect(lx, ly, logo, logo, logo * 0.22);
    ctx.fill();
    drawExernMark(ctx, pixel / 2, pixel / 2, logo * 0.7);
  }
}

export function QrCanvas({
  value,
  design,
  className,
}: {
  value: string;
  design: CardDesign;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current || !value) return;
    drawStyledQr(ref.current, value, design, 512);
  }, [value, design]);
  return <canvas ref={ref} className={className} width={512} height={512} />;
}

export function qrPngDataUrl(value: string, design: CardDesign) {
  const canvas = document.createElement("canvas");
  drawStyledQr(canvas, value, design, 1024);
  return canvas.toDataURL("image/png");
}

export function qrSvgMarkup(value: string, design: CardDesign) {
  const qr = QRCode.create(value, { errorCorrectionLevel: design.qr.logo ? "H" : "M" });
  const count = qr.modules.size;
  const size = 720;
  const pad = size * 0.08;
  const cell = (size - pad * 2) / count;
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">`,
    `<rect width="${size}" height="${size}" fill="${design.qr.bg}"/>`,
  ];
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (!qr.modules.get(x, y)) continue;
      const px = pad + x * cell;
      const py = pad + y * cell;
      parts.push(`<rect x="${px.toFixed(2)}" y="${py.toFixed(2)}" width="${cell.toFixed(2)}" height="${cell.toFixed(2)}" fill="${design.qr.fg}"/>`);
    }
  }
  parts.push("</svg>");
  return parts.join("");
}
