export function getSupabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
}

export function getSupabaseAnonKey() {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
}

export function getSupabaseServiceRoleKey() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
}

export function supabaseConfigured() {
  return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}

export function mediaPublicUrl(storagePath: string | null | undefined, version?: string | null) {
  if (!storagePath) return "";
  if (storagePath.startsWith("http") || storagePath.startsWith("/")) return storagePath;
  const base = getSupabaseUrl().replace(/\/$/, "");
  const path = base
    ? `${base}/storage/v1/object/public/site-media/${storagePath}`
    : `/${storagePath}`;
  if (!version) return path;
  const stamp = Date.parse(version);
  const v = Number.isFinite(stamp) ? String(stamp) : encodeURIComponent(version);
  return `${path}?v=${v}`;
}
