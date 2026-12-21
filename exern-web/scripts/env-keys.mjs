import fs from "node:fs";

const file = ".env.local";
console.log("exists", fs.existsSync(file));
if (!fs.existsSync(file)) process.exit(0);
const raw = fs.readFileSync(file, "utf8");
console.log("bytes", Buffer.byteLength(raw));
const hostLine = raw.split(/\r?\n/).find((line) => line.startsWith("NEXT_PUBLIC_SUPABASE_URL="));
if (hostLine) {
  try {
    console.log("env host", new URL(hostLine.split("=").slice(1).join("=")).hostname);
  } catch {
    console.log("env host unreadable");
  }
}
const keys = raw
  .split(/\r?\n/)
  .map((line) => line.replace(/^\uFEFF/, "").trim())
  .filter((line) => line && !line.startsWith("#"))
  .map((line) => {
    const index = line.indexOf("=");
    const key = index < 0 ? line : line.slice(0, index);
    const value = index < 0 ? "" : line.slice(index + 1);
    return `${key} len=${value.length} quote=${value.startsWith('"') || value.startsWith("'")}`;
  });
console.log(keys.join("\n"));
