import type { NextConfig } from "next";

const hosts = new Set<string>(["vcxtssekgcpumgxyvhle.supabase.co"]);
if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
  try {
    hosts.add(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname);
  } catch {
    /* ignore bad URL */
  }
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [...hosts].map((hostname) => ({
      protocol: "https" as const,
      hostname,
      pathname: "/storage/v1/object/public/**",
    })),
  },
};

export default nextConfig;
