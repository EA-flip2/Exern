"use client";

import { useEffect, useRef, useState } from "react";

export function cropToCircle(file: File, zoom = 1, offset = { x: 0, y: 0 }) {
  return new Promise<Blob>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const size = 512;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Could not crop the photo."));
        return;
      }
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      const scale = Math.max(size / img.width, size / img.height) * zoom;
      const w = img.width * scale;
      const h = img.height * scale;
      const x = (size - w) / 2 + offset.x;
      const y = (size - h) / 2 + offset.y;
      ctx.drawImage(img, x, y, w, h);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(url);
          if (!blob) reject(new Error("Could not crop the photo."));
          else resolve(blob);
        },
        "image/webp",
        0.9,
      );
    };
    img.onerror = () => reject(new Error("That photo could not be read."));
    img.src = url;
  });
}

export function CircleCropper({
  file,
  onCancel,
  onDone,
}: {
  file: File;
  onCancel: () => void;
  onDone: (blob: Blob) => void;
}) {
  const preview = useRef<string>("");
  const [zoom, setZoom] = useState(1);
  const [busy, setBusy] = useState(false);
  const [src, setSrc] = useState("");

  useEffect(() => {
    const url = URL.createObjectURL(file);
    preview.current = url;
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function confirm() {
    setBusy(true);
    try {
      const blob = await cropToCircle(file, zoom);
      onDone(blob);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="builder-crop">
      <div className="builder-crop-circle">
        {src ? <img src={src} alt="" style={{ transform: `scale(${zoom})` }} /> : null}
      </div>
      <label className="field">
        <span>Zoom</span>
        <input type="range" min={1} max={2.4} step={0.02} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
      </label>
      <div className="builder-row-actions">
        <button type="button" className="btn btn-line btn-small" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn-primary btn-small" onClick={() => void confirm()} disabled={busy}>
          {busy ? "Cropping..." : "Use this photo"}
        </button>
      </div>
    </div>
  );
}
