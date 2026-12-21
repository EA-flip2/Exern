import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SiteShell } from "@/components/site-shell";
import { getCmsBundle, imageFor, srcOf, t } from "@/lib/cms/content";
import { mapLogo, mapSite } from "@/lib/cms/map";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const bundle = await getCmsBundle();
  const favicon = imageFor(bundle, "branding.favicon", "shared");
  const icon = favicon ? srcOf(favicon.storage_path) : "/favicon.ico";
  return {
    title: {
      default: "Exern Group — Powering Smart Digital Experiences",
      template: "%s · Exern Group",
    },
    description:
      "Exern Group in Ghana powers smart digital experiences with NFC business cards, smart tags and tap-to-connect solutions.",
    openGraph: {
      title: "Exern Group — Powering Smart Digital Experiences",
      description:
        "NFC business cards, smart tags and tap-to-connect solutions for the way you work.",
      type: "website",
      locale: "en_GH",
    },
    icons: { icon },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const bundle = await getCmsBundle();
  const logo = mapLogo(bundle);
  const copy = mapSite(bundle);
  return (
    <html lang="en">
      <body className={inter.className}>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <SiteShell
          logoSrc={logo.src}
          logoAlt={logo.alt}
          homeLabel={t(bundle, "nav.home", "Home")}
          profileLabel={t(bundle, "nav.profile", "Profile")}
          whatsapp={copy.whatsapp}
          enquireLabel={copy.enquire}
        >
          {children}
        </SiteShell>
      </body>
    </html>
  );
}
